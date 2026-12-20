import type { Db, Member, MemberRole, WishBox } from "./db.ts";
import { fail } from "./errors.ts";

export function getBox(db: Db, boxId: string): WishBox {
  const box = db.wishBoxes.find((item) => item.id === boxId);
  if (!box) fail("RESOURCE_NOT_FOUND", "愿望盒不存在。");
  return box;
}

export function getMembership(db: Db, boxId: string, userId: string): Member | undefined {
  return db.members.find((member) => member.boxId === boxId && member.userId === userId);
}

export function requireMember(db: Db, boxId: string, userId: string): Member {
  getBox(db, boxId);
  const member = getMembership(db, boxId, userId);
  if (!member) fail("FORBIDDEN", "你不是这个愿望盒的成员。");
  return member;
}

export function requireRole(db: Db, boxId: string, userId: string, roles: MemberRole[]): Member {
  const member = requireMember(db, boxId, userId);
  if (!roles.includes(member.role)) fail("FORBIDDEN", "当前角色没有执行该操作的权限。");
  return member;
}

export function memberIds(db: Db, boxId: string): string[] {
  return db.members.filter((member) => member.boxId === boxId).map((member) => member.userId);
}

export function activeMemberCount(db: Db, boxId: string): number {
  return db.members.filter((member) => member.boxId === boxId).length;
}

export function assertCapacity(db: Db, box: WishBox): void {
  const count = activeMemberCount(db, box.id);
  if (count >= box.memberLimit) fail("BOX_FULL", "这个愿望盒的成员名额已满。");
}
