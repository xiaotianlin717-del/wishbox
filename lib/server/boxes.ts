import {
  audit,
  getDb,
  newId,
  nowIso,
  withTx,
  type BoxType,
  type CompletionMode,
  type Db,
  type MemberRole,
  type Visibility,
  type WishBox,
} from "./db.ts";
import { fail } from "./errors.ts";
import { getMembership, getBox, requireMember, requireRole, activeMemberCount } from "./permissions.ts";
import { notify, recordActivity } from "./notify.ts";
import { intInRange, oneOf, text } from "./validate.ts";
import { pickAvatarColor } from "./security.ts";

const BOX_TYPES: readonly BoxType[] = ["couple", "friends", "family"];
const VISIBILITIES: readonly Visibility[] = ["public", "surprise"];
const COMPLETION_MODES: readonly CompletionMode[] = ["all", "creator", "count"];
const THEMES = ["cream", "sakura", "forest", "starry", "minimal", "polaroid", "seaside"] as const;

export interface BoxSummary {
  id: string;
  name: string;
  description: string;
  cover: string;
  type: BoxType;
  theme: string;
  memberLimit: number;
  memberCount: number;
  role: MemberRole;
  status: "active" | "archived";
  wishCounts: { pending: number; active: number; completed: number };
  memoryCount: number;
  createdAt: string;
}

export interface MemberView {
  id: string;
  userId: string;
  nickname: string;
  email: string;
  avatarColor: string;
  role: MemberRole;
  joinedAt: string;
  contribution: { wishes: number; completed: number };
}

export interface BoxDetail {
  box: WishBox;
  role: MemberRole;
  members: MemberView[];
  wishCounts: { pending: number; active: number; completed: number };
  memoryCount: number;
  isOwner: boolean;
}

function wishCountsFor(db: Db, boxId: string) {
  const wishes = db.wishes.filter((wish) => wish.boxId === boxId);
  const pending = wishes.filter((wish) => wish.status === "pending").length;
  const active = wishes.filter((wish) =>
    ["selected", "in_progress", "awaiting_confirmation"].includes(wish.status),
  ).length;
  const completed = wishes.filter((wish) => wish.status === "completed").length;
  return { pending, active, completed };
}

function boxView(db: Db, box: WishBox, role: MemberRole): BoxSummary {
  return {
    id: box.id,
    name: box.name,
    description: box.description,
    cover: box.cover,
    type: box.type,
    theme: box.theme,
    memberLimit: box.memberLimit,
    memberCount: activeMemberCount(db, box.id),
    role,
    status: box.status,
    wishCounts: wishCountsFor(db, box.id),
    memoryCount: db.memoryCards.filter((card) => card.boxId === box.id).length,
    createdAt: box.createdAt,
  };
}

export function createBox(userId: string, input: Record<string, unknown>): BoxSummary {
  const name = text(input.name, "愿望盒名称", 40, { min: 1 });
  const description = text(input.description, "简介", 200, { optional: true });
  const cover = text(input.cover, "封面", 300, { optional: true });
  const type = oneOf(input.type, BOX_TYPES, "类型", "couple");
  const theme = oneOf(input.theme, THEMES, "主题", "cream");
  const defaultVisibility = oneOf(input.defaultVisibility, VISIBILITIES, "隐私模式", "public");
  const completionMode = oneOf(input.completionMode, COMPLETION_MODES, "确认规则", "all");
  const memberLimit = type === "couple" ? 2 : intInRange(input.memberLimit, "成员上限", 2, 20, type === "family" ? 6 : 4);
  const completionCount =
    completionMode === "count" ? intInRange(input.completionCount, "确认人数", 1, memberLimit, 1) : null;

  return withTx((db) => {
    const now = nowIso();
    const box: WishBox = {
      id: newId(),
      name,
      description,
      cover,
      type,
      theme,
      memberLimit,
      defaultVisibility,
      completionMode,
      completionCount,
      ownerId: userId,
      status: "active",
      createdAt: now,
      updatedAt: now,
    };
    db.wishBoxes.push(box);
    db.members.push({ id: newId(), boxId: box.id, userId, role: "owner", joinedAt: now });
    recordActivity(db, { boxId: box.id, type: "box.created", actorId: userId });
    audit(db, userId, "box.create", box.id, { name, type });
    return boxView(db, box, "owner");
  });
}

export function listBoxes(userId: string): BoxSummary[] {
  const db = getDb();
  const memberships = db.members.filter((member) => member.userId === userId);
  return memberships
    .map((member) => {
      const box = db.wishBoxes.find((item) => item.id === member.boxId);
      return box ? boxView(db, box, member.role) : null;
    })
    .filter((item): item is BoxSummary => item !== null)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function listMembers(db: Db, boxId: string): MemberView[] {
  const members = db.members.filter((member) => member.boxId === boxId);
  return members.map((member) => {
    const user = db.users.find((item) => item.id === member.userId);
    const createdWishes = db.wishes.filter((wish) => wish.boxId === boxId && wish.createdBy === member.userId);
    return {
      id: member.id,
      userId: member.userId,
      nickname: user?.nickname ?? "已离开的成员",
      email: user?.email ?? "",
      avatarColor: user?.avatarColor ?? pickAvatarColor(member.userId),
      role: member.role,
      joinedAt: member.joinedAt,
      contribution: {
        wishes: createdWishes.length,
        completed: createdWishes.filter((wish) => wish.status === "completed").length,
      },
    };
  });
}

export function getBoxDetail(userId: string, boxId: string): BoxDetail {
  const db = getDb();
  const member = requireMember(db, boxId, userId);
  const box = getBox(db, boxId);
  return {
    box,
    role: member.role,
    members: listMembers(db, boxId),
    wishCounts: wishCountsFor(db, boxId),
    memoryCount: db.memoryCards.filter((card) => card.boxId === boxId).length,
    isOwner: member.role === "owner",
  };
}

export function updateBox(
  userId: string,
  boxId: string,
  input: {
    name?: unknown;
    description?: unknown;
    cover?: unknown;
    theme?: unknown;
    defaultVisibility?: unknown;
    completionMode?: unknown;
    completionCount?: unknown;
    memberLimit?: unknown;
  },
): BoxSummary {
  return withTx((db) => {
    const member = requireRole(db, boxId, userId, ["owner", "admin"]);
    const box = getBox(db, boxId);
    if (input.name !== undefined) box.name = text(input.name, "愿望盒名称", 40, { min: 1 });
    if (input.description !== undefined) box.description = text(input.description, "简介", 200, { optional: true });
    if (input.cover !== undefined) box.cover = text(input.cover, "封面", 300, { optional: true });
    if (input.theme !== undefined) box.theme = oneOf(input.theme, THEMES, "主题");
    if (input.defaultVisibility !== undefined) {
      box.defaultVisibility = oneOf(input.defaultVisibility, VISIBILITIES, "隐私模式");
    }
    if (input.completionMode !== undefined) {
      box.completionMode = oneOf(input.completionMode, COMPLETION_MODES, "确认规则");
    }
    if (input.memberLimit !== undefined) {
      const nextLimit = box.type === "couple" ? 2 : intInRange(input.memberLimit, "成员上限", 2, 20);
      if (nextLimit < activeMemberCount(db, boxId)) fail("CONFLICT", "成员上限不能小于当前成员数。");
      box.memberLimit = nextLimit;
    }
    if (box.completionMode === "count") {
      box.completionCount = intInRange(input.completionCount, "确认人数", 1, box.memberLimit, box.completionCount ?? 1);
    } else {
      box.completionCount = null;
    }
    box.updatedAt = nowIso();
    recordActivity(db, { boxId, type: "box.updated", actorId: userId });
    audit(db, userId, "box.update", boxId);
    return boxView(db, box, member.role);
  });
}

export function archiveBox(userId: string, boxId: string): { ok: true } {
  return withTx((db) => {
    requireRole(db, boxId, userId, ["owner"]);
    const box = getBox(db, boxId);
    box.status = box.status === "archived" ? "active" : "archived";
    box.updatedAt = nowIso();
    audit(db, userId, "box.archive", boxId, { status: box.status });
    return { ok: true as const };
  });
}

export function updateMemberRole(userId: string, boxId: string, targetUserId: string, roleInput: unknown): { ok: true } {
  const role = oneOf(roleInput, ["admin", "member"] as const, "角色");
  return withTx((db) => {
    requireRole(db, boxId, userId, ["owner"]);
    const target = getMembership(db, boxId, targetUserId);
    if (!target) fail("RESOURCE_NOT_FOUND", "成员不存在。");
    if (target.role === "owner") fail("FORBIDDEN", "不能修改所有者角色，请先转移所有权。");
    target.role = role;
    audit(db, userId, "member.role_update", boxId, { targetUserId, role });
    recordActivity(db, { boxId, type: "member.role_updated", actorId: userId, meta: { targetUserId, role } });
    return { ok: true as const };
  });
}

export function removeMember(userId: string, boxId: string, targetUserId: string): { ok: true } {
  return withTx((db) => {
    const actor = requireRole(db, boxId, userId, ["owner", "admin"]);
    const target = getMembership(db, boxId, targetUserId);
    if (!target) fail("RESOURCE_NOT_FOUND", "成员不存在。");
    if (target.role === "owner") fail("FORBIDDEN", "不能移除所有者。");
    if (actor.role === "admin" && target.role === "admin" && userId !== targetUserId) {
      fail("FORBIDDEN", "管理员不能移除其他管理员。");
    }
    db.members = db.members.filter((member) => member.id !== target.id);
    // 历史记录保留：愿望、完成记录、纪念卡仍归属愿望盒，仅解除成员关系。
    db.invitations = db.invitations.map((inv) =>
      inv.boxId === boxId && inv.createdBy === targetUserId && !inv.revokedAt
        ? { ...inv, revokedAt: nowIso() }
        : inv,
    );
    notify(db, {
      userId: targetUserId,
      boxId,
      type: "member.removed",
      title: "你已被移出愿望盒",
      body: "你在该愿望盒中的成员身份已被移除，历史愿望与纪念仍保留在盒子里。",
      link: null,
    });
    recordActivity(db, { boxId, type: "member.removed", actorId: userId, meta: { targetUserId } });
    audit(db, userId, "member.remove", boxId, { targetUserId });
    return { ok: true as const };
  });
}

export function leaveBox(userId: string, boxId: string): { ok: true } {
  return withTx((db) => {
    const member = requireMember(db, boxId, userId);
    const box = getBox(db, boxId);
    const others = db.members.filter((item) => item.boxId === boxId && item.userId !== userId);
    if (member.role === "owner" && others.length > 0) {
      fail("CONFLICT", "作为所有者，请先转移所有权后再退出。");
    }
    db.members = db.members.filter((item) => item.id !== member.id);
    if (others.length === 0) {
      box.status = "archived";
      box.updatedAt = nowIso();
    }
    recordActivity(db, { boxId, type: "member.left", actorId: userId });
    audit(db, userId, "member.leave", boxId);
    return { ok: true as const };
  });
}

export function transferOwnership(userId: string, boxId: string, targetUserId: string): { ok: true } {
  return withTx((db) => {
    requireRole(db, boxId, userId, ["owner"]);
    const target = getMembership(db, boxId, targetUserId);
    if (!target) fail("RESOURCE_NOT_FOUND", "目标成员不在愿望盒中。");
    if (target.userId === userId) fail("VALIDATION_ERROR", "不能把所有权转移给自己。");
    const owner = getMembership(db, boxId, userId);
    if (!owner) fail("FORBIDDEN", "你没有权限。");
    owner.role = "admin";
    target.role = "owner";
    const box = getBox(db, boxId);
    box.ownerId = targetUserId;
    box.updatedAt = nowIso();
    notify(db, {
      userId: targetUserId,
      boxId,
      type: "box.ownership",
      title: "你成为了愿望盒所有者",
      body: `你已接手愿望盒「${box.name}」的管理。`,
      link: `/boxes/${boxId}`,
    });
    recordActivity(db, { boxId, type: "member.ownership_transferred", actorId: userId, meta: { targetUserId } });
    audit(db, userId, "box.transfer", boxId, { targetUserId });
    return { ok: true as const };
  });
}

export function canViewBonus(userId: string): boolean {
  const db = getDb();
  return db.entitlements.some((item) => item.userId === userId);
}

export function isBoxArchived(box: WishBox): boolean {
  return box.status === "archived";
}
