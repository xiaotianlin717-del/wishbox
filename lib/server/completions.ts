import {
  audit,
  getDb,
  newId,
  nowIso,
  withTx,
  type Completion,
  type Db,
  type Wish,
  type WishBox,
} from "./db.ts";
import { fail } from "./errors.ts";
import { getBox, getMembership, requireMember } from "./permissions.ts";
import { createMemoryCardRecord } from "./memories.ts";
import { notifyMany, recordActivity } from "./notify.ts";
import { text } from "./validate.ts";

export interface CompletionMemberStatus {
  userId: string;
  nickname: string;
  required: boolean;
  confirmed: boolean;
}

export interface CompletionView {
  id: string;
  wishId: string;
  boxId: string;
  wishTitle: string;
  boxName: string;
  boxTheme: string;
  submittedBy: string;
  submitterNickname: string;
  description: string;
  photo: string;
  completedAt: string;
  requiredMemberIds: string[];
  members: CompletionMemberStatus[];
  confirmedByIds: string[];
  status: Completion["status"];
  createdAt: string;
  updatedAt: string;
  memoryCardId: string | null;
}

const MAX_PHOTO_CHARS = 2_500_000;

function validatePhoto(value: unknown): string {
  if (value === undefined || value === null || value === "") return "";
  if (typeof value !== "string") fail("VALIDATION_ERROR", "图片格式不正确。");
  if (value.length > MAX_PHOTO_CHARS) fail("VALIDATION_ERROR", "图片过大，请控制在约 2MB 以内。");
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value)) {
    fail("VALIDATION_ERROR", "仅支持 JPEG、PNG 或 WebP 图片。");
  }
  return value;
}

function validateDate(value: unknown): string {
  if (value === undefined || value === null || value === "") return new Date().toISOString().slice(0, 10);
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    fail("VALIDATION_ERROR", "完成日期格式应为 YYYY-MM-DD。");
  }
  return value;
}

function toView(db: Db, completion: Completion): CompletionView {
  const wish = db.wishes.find((item) => item.id === completion.wishId);
  const box = db.wishBoxes.find((item) => item.id === completion.boxId);
  const submitter = db.users.find((item) => item.id === completion.submittedBy);
  const confirmedByIds = db.confirmations
    .filter((item) => item.completionId === completion.id)
    .map((item) => item.userId);
  const memberIds = db.members.filter((item) => item.boxId === completion.boxId).map((item) => item.userId);
  const related = new Set<string>([completion.submittedBy, ...completion.requiredMemberIds, ...confirmedByIds]);
  const members: CompletionMemberStatus[] = Array.from(related)
    .filter((id) => memberIds.includes(id) || confirmedByIds.includes(id))
    .map((userId) => {
      const user = db.users.find((item) => item.id === userId);
      return {
        userId,
        nickname: user?.nickname ?? "已离开的成员",
        required: completion.requiredMemberIds.includes(userId),
        confirmed: confirmedByIds.includes(userId),
      };
    });
  const card = db.memoryCards.find((item) => item.completionId === completion.id);
  return {
    id: completion.id,
    wishId: completion.wishId,
    boxId: completion.boxId,
    wishTitle: wish?.title ?? "已归档的愿望",
    boxName: box?.name ?? "愿望盒",
    boxTheme: box?.theme ?? "cream",
    submittedBy: completion.submittedBy,
    submitterNickname: submitter?.nickname ?? "成员",
    description: completion.description,
    photo: completion.photo,
    completedAt: completion.completedAt,
    requiredMemberIds: completion.requiredMemberIds,
    members,
    confirmedByIds,
    status: completion.status,
    createdAt: completion.createdAt,
    updatedAt: completion.updatedAt,
    memoryCardId: card?.id ?? null,
  };
}

function stillMember(db: Db, boxId: string, userId: string): boolean {
  return Boolean(getMembership(db, boxId, userId));
}

/**
 * 计算需要确认的成员集合（快照）。提交者提交即视为已确认，因此不重复列入。
 * 若确认期间有成员退出，则在结算时自动忽略其要求。
 */
function computeRequiredMembers(db: Db, box: WishBox, wish: Wish, submitterId: string): string[] {
  const members = db.members.filter((member) => member.boxId === box.id).map((member) => member.userId);
  if (box.completionMode === "creator") {
    if (wish.createdBy !== submitterId && members.includes(wish.createdBy)) return [wish.createdBy];
    return members.filter((id) => id !== submitterId);
  }
  if (box.completionMode === "count") {
    const needed = Math.max(0, (box.completionCount ?? 1) - 1);
    return members.filter((id) => id !== submitterId).slice(0, needed);
  }
  return members.filter((id) => id !== submitterId);
}

function finalizeCompletion(db: Db, completion: Completion, actorId: string): void {
  const wish = db.wishes.find((item) => item.id === completion.wishId);
  const box = db.wishBoxes.find((item) => item.id === completion.boxId);
  if (!wish || !box) fail("RESOURCE_NOT_FOUND", "愿望或愿望盒不存在。");

  const now = nowIso();
  completion.status = "confirmed";
  completion.updatedAt = now;
  wish.status = "completed";
  wish.updatedAt = now;

  const participants = db.members.filter((member) => member.boxId === box.id).map((member) => member.userId);
  const confirmedIds = db.confirmations.filter((item) => item.completionId === completion.id).map((item) => item.userId);
  const card = createMemoryCardRecord(db, {
    boxId: box.id,
    wishId: wish.id,
    completionId: completion.id,
    theme: box.theme,
    title: wish.title,
    description: completion.description,
    date: completion.completedAt,
    participantIds: Array.from(new Set([completion.submittedBy, ...confirmedIds, ...participants])),
    photo: completion.photo,
  });

  recordActivity(db, { boxId: box.id, type: "wish.completed", actorId, wishId: wish.id });
  recordActivity(db, { boxId: box.id, type: "memory.created", actorId, wishId: wish.id, meta: { cardId: card.id } });
  notifyMany(db, participants, {
    boxId: box.id,
    type: "memory.created",
    title: "一份纪念卡片生成啦",
    body: `「${wish.title}」已经完成并收藏成纪念卡片。`,
    link: `/memories/${card.id}`,
  });
  audit(db, actorId, "completion.confirmed", completion.id, { wishId: wish.id, cardId: card.id });
}

function maybeFinalize(db: Db, completion: Completion, actorId: string): void {
  if (completion.status !== "pending") return;
  const required = completion.requiredMemberIds.filter((id) => stillMember(db, completion.boxId, id));
  const confirmed = new Set(
    db.confirmations.filter((item) => item.completionId === completion.id).map((item) => item.userId),
  );
  const ready = required.every((id) => confirmed.has(id));
  if (ready) finalizeCompletion(db, completion, actorId);
}

export function submitCompletion(
  userId: string,
  wishId: string,
  input: { description: unknown; photo?: unknown; completedAt?: unknown },
): CompletionView {
  const description = text(input.description, "完成描述", 500, { min: 1 });
  const photo = validatePhoto(input.photo);
  const completedAt = validateDate(input.completedAt);

  return withTx((db) => {
    const wish = db.wishes.find((item) => item.id === wishId);
    if (!wish) fail("RESOURCE_NOT_FOUND", "愿望不存在。");
    requireMember(db, wish.boxId, userId);
    const box = getBox(db, wish.boxId);
    if (box.status !== "active") fail("CONFLICT", "归档的愿望盒无法提交完成。");
    if (wish.status !== "in_progress") {
      fail("INVALID_STATE_TRANSITION", "请先开始完成这个愿望，再提交完成申请。");
    }
    const pending = db.completions.find((item) => item.wishId === wishId && item.status === "pending");
    if (pending) fail("CONFLICT", "这个愿望已有一份等待确认的完成申请。");

    const requiredMemberIds = computeRequiredMembers(db, box, wish, userId);
    const now = nowIso();
    const completion: Completion = {
      id: newId(),
      wishId,
      boxId: box.id,
      submittedBy: userId,
      description,
      photo,
      completedAt,
      requiredMemberIds,
      status: "pending",
      createdAt: now,
      updatedAt: now,
    };
    db.completions.push(completion);
    db.confirmations.push({ id: newId(), completionId: completion.id, userId, createdAt: now });
    wish.status = "awaiting_confirmation";
    wish.updatedAt = now;

    recordActivity(db, { boxId: box.id, type: "completion.requested", actorId: userId, wishId });
    const submitter = db.users.find((item) => item.id === userId);
    notifyMany(db, requiredMemberIds, {
      boxId: box.id,
      type: "completion.requested",
      title: "有一份完成申请等待确认",
      body: `${submitter?.nickname ?? "成员"} 提交了「${wish.title}」的完成记录。`,
      link: `/completions/${completion.id}`,
    });

    maybeFinalize(db, completion, userId);
    return toView(db, completion);
  });
}

export function confirmCompletion(userId: string, completionId: string): CompletionView {
  return withTx((db) => {
    const completion = db.completions.find((item) => item.id === completionId);
    if (!completion) fail("RESOURCE_NOT_FOUND", "完成申请不存在。");
    requireMember(db, completion.boxId, userId);

    const already = db.confirmations.find(
      (item) => item.completionId === completionId && item.userId === userId,
    );
    if (completion.status !== "pending") {
      if (completion.status === "confirmed") return toView(db, completion);
      fail("INVALID_STATE_TRANSITION", "完成申请已撤回，无法确认。");
    }

    const isRequired = completion.requiredMemberIds.includes(userId) || completion.submittedBy === userId;
    if (!isRequired && !already) {
      fail("FORBIDDEN", "你不需要确认这份完成申请。");
    }
    if (!already) {
      db.confirmations.push({ id: newId(), completionId, userId, createdAt: nowIso() });
    }

    maybeFinalize(db, completion, userId);
    if (completion.status === "pending") {
      recordActivity(db, { boxId: completion.boxId, type: "completion.confirmed", actorId: userId, wishId: completion.wishId });
    }
    return toView(db, completion);
  });
}

export function withdrawCompletion(userId: string, completionId: string): CompletionView {
  return withTx((db) => {
    const completion = db.completions.find((item) => item.id === completionId);
    if (!completion) fail("RESOURCE_NOT_FOUND", "完成申请不存在。");
    if (completion.submittedBy !== userId) fail("FORBIDDEN", "只有提交者可以撤回完成申请。");
    if (completion.status !== "pending") fail("INVALID_STATE_TRANSITION", "只有等待确认的申请可以撤回。");
    completion.status = "withdrawn";
    completion.updatedAt = nowIso();
    const wish = db.wishes.find((item) => item.id === completion.wishId);
    if (wish && wish.status === "awaiting_confirmation") {
      wish.status = "in_progress";
      wish.updatedAt = nowIso();
    }
    recordActivity(db, { boxId: completion.boxId, type: "completion.withdrawn", actorId: userId, wishId: completion.wishId });
    return toView(db, completion);
  });
}

export function getCompletion(userId: string, completionId: string): CompletionView {
  const db = getDb();
  const completion = db.completions.find((item) => item.id === completionId);
  if (!completion) fail("RESOURCE_NOT_FOUND", "完成申请不存在。");
  requireMember(db, completion.boxId, userId);
  return toView(db, completion);
}

export function getLatestCompletionForWish(userId: string, wishId: string): CompletionView | null {
  const db = getDb();
  const wish = db.wishes.find((item) => item.id === wishId);
  if (!wish) fail("RESOURCE_NOT_FOUND", "愿望不存在。");
  requireMember(db, wish.boxId, userId);
  const completion = db.completions
    .filter((item) => item.wishId === wishId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  return completion ? toView(db, completion) : null;
}

export function listCompletionsForBox(userId: string, boxId: string): CompletionView[] {
  const db = getDb();
  requireMember(db, boxId, userId);
  return db.completions
    .filter((item) => item.boxId === boxId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((item) => toView(db, item));
}
