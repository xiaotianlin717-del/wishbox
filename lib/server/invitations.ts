import {
  audit,
  getDb,
  isoPlusDays,
  newId,
  nowIso,
  withTx,
  type Invitation,
  type MemberRole,
} from "./db.ts";
import { fail } from "./errors.ts";
import { getBox, getMembership, requireRole, assertCapacity, activeMemberCount, memberIds } from "./permissions.ts";
import { notify, recordActivity } from "./notify.ts";
import { intInRange, oneOf } from "./validate.ts";
import { randomToken, sha256, tokenPreview } from "./security.ts";

export interface InvitationView {
  id: string;
  tokenPreview: string;
  role: MemberRole;
  expiresAt: string;
  maxUses: number;
  uses: number;
  revokedAt: string | null;
  createdAt: string;
  status: "active" | "revoked" | "expired" | "exhausted";
}

export interface InvitationCreated extends InvitationView {
  token: string;
}

export interface InvitationPreview {
  boxId: string;
  boxName: string;
  boxTheme: string;
  boxType: string;
  ownerNickname: string;
  memberCount: number;
  memberLimit: number;
  expiresAt: string;
  remainingUses: number;
}

function invitationStatus(invitation: Invitation): InvitationView["status"] {
  if (invitation.revokedAt) return "revoked";
  if (new Date(invitation.expiresAt).getTime() <= Date.now()) return "expired";
  if (invitation.uses >= invitation.maxUses) return "exhausted";
  return "active";
}

function toView(invitation: Invitation): InvitationView {
  return {
    id: invitation.id,
    tokenPreview: invitation.tokenPreview,
    role: invitation.role,
    expiresAt: invitation.expiresAt,
    maxUses: invitation.maxUses,
    uses: invitation.uses,
    revokedAt: invitation.revokedAt,
    createdAt: invitation.createdAt,
    status: invitationStatus(invitation),
  };
}

export function createInvitation(
  userId: string,
  boxId: string,
  input: { expiresInDays?: unknown; maxUses?: unknown; role?: unknown },
): InvitationCreated {
  const expiresInDays = intInRange(input.expiresInDays, "有效期天数", 1, 30, 7);
  const maxUses = intInRange(input.maxUses, "使用次数", 1, 20, 1);
  const role = oneOf(input.role, ["member", "admin"] as const, "邀请角色", "member");

  return withTx((db) => {
    requireRole(db, boxId, userId, ["owner", "admin"]);
    const box = getBox(db, boxId);
    if (box.status !== "active") fail("CONFLICT", "归档的愿望盒无法创建邀请。");

    const token = randomToken(32);
    const invitation: Invitation = {
      id: newId(),
      boxId,
      createdBy: userId,
      tokenHash: sha256(token),
      tokenPreview: tokenPreview(token),
      role,
      expiresAt: isoPlusDays(expiresInDays),
      maxUses,
      uses: 0,
      revokedAt: null,
      createdAt: nowIso(),
    };
    db.invitations.push(invitation);
    audit(db, userId, "invitation.create", invitation.id, { boxId, role, maxUses });
    return { ...toView(invitation), token };
  });
}

export function listInvitations(userId: string, boxId: string): InvitationView[] {
  const db = getDb();
  requireRole(db, boxId, userId, ["owner", "admin"]);
  return db.invitations
    .filter((invitation) => invitation.boxId === boxId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(toView);
}

export function revokeInvitation(userId: string, boxId: string, invitationId: string): { ok: true } {
  return withTx((db) => {
    requireRole(db, boxId, userId, ["owner", "admin"]);
    const invitation = db.invitations.find((item) => item.id === invitationId && item.boxId === boxId);
    if (!invitation) fail("RESOURCE_NOT_FOUND", "邀请不存在。");
    if (!invitation.revokedAt) invitation.revokedAt = nowIso();
    audit(db, userId, "invitation.revoke", invitation.id, { boxId });
    return { ok: true as const };
  });
}

function findValidInvitation(db: ReturnType<typeof getDb>, token: string): Invitation {
  const hash = sha256(token);
  const invitation = db.invitations.find((item) => item.tokenHash === hash);
  if (!invitation) fail("INVITATION_INVALID", "邀请链接无效。");
  if (invitation.revokedAt) fail("INVITATION_REVOKED", "邀请已被撤销。");
  if (new Date(invitation.expiresAt).getTime() <= Date.now()) fail("INVITATION_EXPIRED", "邀请已过期。");
  if (invitation.uses >= invitation.maxUses) fail("INVITATION_EXPIRED", "邀请的使用次数已用完。");
  return invitation;
}

export function previewInvitation(token: string): InvitationPreview {
  const db = getDb();
  const invitation = findValidInvitation(db, token);
  const box = getBox(db, invitation.boxId);
  if (box.status !== "active") fail("CONFLICT", "该愿望盒已归档。");
  const owner = db.users.find((user) => user.id === box.ownerId);
  return {
    boxId: box.id,
    boxName: box.name,
    boxTheme: box.theme,
    boxType: box.type,
    ownerNickname: owner?.nickname ?? "管理员",
    memberCount: activeMemberCount(db, box.id),
    memberLimit: box.memberLimit,
    expiresAt: invitation.expiresAt,
    remainingUses: invitation.maxUses - invitation.uses,
  };
}

export function acceptInvitation(userId: string, token: string): { boxId: string; alreadyMember: boolean } {
  return withTx((db) => {
    const invitation = findValidInvitation(db, token);
    const box = getBox(db, invitation.boxId);
    if (box.status !== "active") fail("CONFLICT", "该愿望盒已归档，无法加入。");

    const existing = getMembership(db, box.id, userId);
    if (existing) {
      return { boxId: box.id, alreadyMember: true };
    }

    assertCapacity(db, box);
    const now = nowIso();
    db.members.push({ id: newId(), boxId: box.id, userId, role: invitation.role, joinedAt: now });
    invitation.uses += 1;

    const user = db.users.find((item) => item.id === userId);
    notify(db, {
      userId: box.ownerId,
      boxId: box.id,
      type: "member.joined",
      title: "有新成员加入了愿望盒",
      body: `${user?.nickname ?? "一位新成员"} 加入了「${box.name}」。`,
      link: `/boxes/${box.id}/members`,
    });
    recordActivity(db, {
      boxId: box.id,
      type: "member.joined",
      actorId: userId,
      meta: { nickname: user?.nickname ?? "" },
    });
    audit(db, userId, "invitation.accept", invitation.id, { boxId: box.id });
    // 成员加入通知其余成员
    for (const memberId of memberIds(db, box.id)) {
      if (memberId !== userId && memberId !== box.ownerId) {
        notify(db, {
          userId: memberId,
          boxId: box.id,
          type: "member.joined",
          title: "有新成员加入了愿望盒",
          body: `${user?.nickname ?? "一位新成员"} 加入了「${box.name}」。`,
          link: `/boxes/${box.id}`,
        });
      }
    }
    return { boxId: box.id, alreadyMember: false };
  });
}
