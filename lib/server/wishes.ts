import {
  audit,
  getDb,
  newId,
  nowIso,
  withTx,
  type Db,
  type Wish,
  type WishStatus,
} from "./db.ts";
import { fail } from "./errors.ts";
import { getBox, requireMember } from "./permissions.ts";
import { serializeWish, type WishView } from "./privacy.ts";
import { notifyMany, recordActivity } from "./notify.ts";
import { oneOf, text } from "./validate.ts";

export const WISH_TRANSITIONS: Record<WishStatus, readonly WishStatus[]> = {
  pending: ["selected"],
  selected: ["in_progress", "skipped"],
  in_progress: ["awaiting_confirmation", "skipped"],
  awaiting_confirmation: ["completed", "in_progress"],
  completed: ["archived"],
  skipped: [],
  archived: [],
};

export function canTransition(from: WishStatus, to: WishStatus): boolean {
  return WISH_TRANSITIONS[from].includes(to);
}

function findWish(db: Db, wishId: string): Wish {
  const wish = db.wishes.find((item) => item.id === wishId);
  if (!wish) fail("RESOURCE_NOT_FOUND", "愿望不存在。");
  return wish;
}

export function getWishRecord(db: Db, wishId: string): Wish {
  return findWish(db, wishId);
}

export function categoryNames(db: Db, boxId: string): string[] {
  return db.categories
    .filter((cat) => cat.boxId === null || cat.boxId === boxId)
    .map((cat) => cat.name);
}

export interface WishDetail extends WishView {
  creatorNickname: string;
  favoriteCount: number;
  favorited: boolean;
  commentCount: number;
  latestCompletionId: string | null;
}

function toDetail(db: Db, wish: Wish, viewerId: string): WishDetail {
  const view = serializeWish(wish, viewerId);
  const creator = db.users.find((user) => user.id === wish.createdBy);
  const favorites = db.favorites.filter((fav) => fav.wishId === wish.id);
  const completion = db.completions
    .filter((item) => item.wishId === wish.id && item.status !== "withdrawn")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  return {
    ...view,
    creatorNickname: view.hidden ? "神秘成员" : creator?.nickname ?? "已离开的成员",
    favoriteCount: favorites.length,
    favorited: favorites.some((fav) => fav.userId === viewerId),
    commentCount: db.comments.filter((comment) => comment.wishId === wish.id).length,
    latestCompletionId: view.hidden ? null : completion?.id ?? null,
  };
}

export function listWishes(
  userId: string,
  boxId: string,
  filters: { status?: string; category?: string; q?: string; sort?: string } = {},
): WishDetail[] {
  const db = getDb();
  requireMember(db, boxId, userId);
  let views = db.wishes
    .filter((wish) => wish.boxId === boxId)
    .map((wish) => toDetail(db, wish, userId));

  if (filters.status && filters.status !== "all") {
    views = views.filter((wish) => wish.status === filters.status);
  }
  if (filters.category && filters.category !== "all") {
    views = views.filter((wish) => wish.category === filters.category);
  }
  if (filters.q && filters.q.trim()) {
    const keyword = filters.q.trim().toLowerCase();
    views = views.filter((wish) => !wish.hidden && wish.title.toLowerCase().includes(keyword));
  }
  if (filters.sort === "oldest") {
    views.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  } else if (filters.sort === "priority") {
    views.sort((a, b) => b.priority - a.priority || b.createdAt.localeCompare(a.createdAt));
  } else {
    views.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  return views;
}

export function getWishDetail(userId: string, wishId: string): WishDetail {
  const db = getDb();
  const wish = findWish(db, wishId);
  requireMember(db, wish.boxId, userId);
  return toDetail(db, wish, userId);
}

export function createWish(userId: string, boxId: string, input: Record<string, unknown>): WishDetail {
  const title = text(input.title, "愿望标题", 60, { min: 1 });
  const description = text(input.description, "愿望描述", 300, { optional: true });
  const cover = text(input.cover, "愿望封面", 300, { optional: true });
  const priorityRaw = input.priority === undefined ? 2 : Number(input.priority);
  if (!Number.isInteger(priorityRaw) || priorityRaw < 1 || priorityRaw > 5) {
    fail("VALIDATION_ERROR", "优先级需为 1 到 5 的整数。");
  }

  return withTx((db) => {
    requireMember(db, boxId, userId);
    const box = getBox(db, boxId);
    if (box.status !== "active") fail("CONFLICT", "归档的愿望盒不能添加愿望。");

    const categories = categoryNames(db, boxId);
    const category = text(input.category, "分类", 20, { optional: true }) || "生活";
    if (!categories.includes(category)) fail("VALIDATION_ERROR", "愿望分类不存在。");
    const visibility = oneOf(input.visibility, ["public", "surprise"] as const, "隐私模式", box.defaultVisibility);

    const now = nowIso();
    const wish: Wish = {
      id: newId(),
      boxId,
      createdBy: userId,
      title,
      description,
      category,
      cover,
      priority: priorityRaw,
      visibility,
      status: "pending",
      createdAt: now,
      updatedAt: now,
      archivedAt: null,
    };
    db.wishes.push(wish);

    const user = db.users.find((item) => item.id === userId);
    const others = db.members.filter((member) => member.boxId === boxId && member.userId !== userId).map((m) => m.userId);
    notifyMany(db, others, {
      boxId,
      type: "wish.created",
      // 惊喜模式通知不暴露内容
      title: visibility === "surprise" ? "盒子里多了一份神秘惊喜" : "愿望盒里有了新愿望",
      body: visibility === "surprise" ? `${user?.nickname ?? "成员"} 偷偷放进了一份待抽取的惊喜。` : `${user?.nickname ?? "成员"} 添加了愿望「${title}」。`,
      link: `/boxes/${boxId}`,
    });
    recordActivity(db, { boxId, type: "wish.created", actorId: userId, wishId: wish.id, meta: { visibility } });
    return toDetail(db, wish, userId);
  });
}

export function updateWish(
  userId: string,
  wishId: string,
  input: {
    title?: unknown;
    description?: unknown;
    category?: unknown;
    cover?: unknown;
    priority?: unknown;
    visibility?: unknown;
  },
): WishDetail {
  return withTx((db) => {
    const wish = findWish(db, wishId);
    const member = requireMember(db, wish.boxId, userId);
    if (wish.createdBy !== userId && member.role === "member") {
      fail("FORBIDDEN", "只能编辑自己创建的愿望。");
    }
    if (wish.status === "archived" || wish.status === "completed") {
      fail("INVALID_STATE_TRANSITION", "已完成的愿望不可再编辑。");
    }
    if (input.title !== undefined) wish.title = text(input.title, "愿望标题", 60, { min: 1 });
    if (input.description !== undefined) wish.description = text(input.description, "愿望描述", 300, { optional: true });
    if (input.cover !== undefined) wish.cover = text(input.cover, "愿望封面", 300, { optional: true });
    if (input.priority !== undefined) {
      const priority = Number(input.priority);
      if (!Number.isInteger(priority) || priority < 1 || priority > 5) fail("VALIDATION_ERROR", "优先级需为 1 到 5 的整数。");
      wish.priority = priority;
    }
    if (input.category !== undefined) {
      const category = text(input.category, "分类", 20, { optional: true }) || "生活";
      if (!categoryNames(db, wish.boxId).includes(category)) fail("VALIDATION_ERROR", "愿望分类不存在。");
      wish.category = category;
    }
    if (input.visibility !== undefined) {
      wish.visibility = oneOf(input.visibility, ["public", "surprise"] as const, "隐私模式");
    }
    wish.updatedAt = nowIso();
    recordActivity(db, { boxId: wish.boxId, type: "wish.updated", actorId: userId, wishId: wish.id });
    return toDetail(db, wish, userId);
  });
}

export function deleteWish(userId: string, wishId: string): { ok: true } {
  return withTx((db) => {
    const wish = findWish(db, wishId);
    const member = requireMember(db, wish.boxId, userId);
    if (wish.createdBy !== userId && member.role === "member") fail("FORBIDDEN", "只能删除自己创建的愿望。");
    if (wish.status !== "pending" && wish.status !== "skipped") {
      fail("INVALID_STATE_TRANSITION", "只有未抽取或被跳过的愿望可以删除，历史愿望请使用归档。");
    }
    db.wishes = db.wishes.filter((item) => item.id !== wish.id);
    db.favorites = db.favorites.filter((fav) => fav.wishId !== wish.id);
    db.comments = db.comments.filter((comment) => comment.wishId !== wish.id);
    recordActivity(db, { boxId: wish.boxId, type: "wish.deleted", actorId: userId, wishId: wish.id });
    return { ok: true as const };
  });
}

export function archiveWish(userId: string, wishId: string): { ok: true } {
  return withTx((db) => {
    const wish = findWish(db, wishId);
    requireMember(db, wish.boxId, userId);
    if (wish.status !== "completed") fail("INVALID_STATE_TRANSITION", "只有已完成的愿望可以归档。");
    wish.status = "archived";
    wish.archivedAt = nowIso();
    wish.updatedAt = nowIso();
    recordActivity(db, { boxId: wish.boxId, type: "wish.archived", actorId: userId, wishId: wish.id });
    return { ok: true as const };
  });
}

function transition(userId: string, wishId: string, to: WishStatus, allowedFrom: WishStatus[], activityType: string) {
  return withTx((db) => {
    const wish = findWish(db, wishId);
    requireMember(db, wish.boxId, userId);
    if (!allowedFrom.includes(wish.status)) {
      fail("INVALID_STATE_TRANSITION", `当前状态（${wish.status}）无法执行该操作。`);
    }
    if (!canTransition(wish.status, to)) fail("INVALID_STATE_TRANSITION", "非法的状态转换。");
    wish.status = to;
    wish.updatedAt = nowIso();
    const others = db.members.filter((member) => member.boxId === wish.boxId && member.userId !== userId).map((m) => m.userId);
    const user = db.users.find((item) => item.id === userId);
    if (activityType === "wish.started") {
      notifyMany(db, others, {
        boxId: wish.boxId,
        type: "wish.started",
        title: "有人开始完成愿望啦",
        body: `${user?.nickname ?? "成员"} 开始完成「${wish.title}」。`,
        link: `/boxes/${wish.boxId}/wishes/${wish.id}`,
      });
    }
    recordActivity(db, { boxId: wish.boxId, type: activityType, actorId: userId, wishId: wish.id });
    return toDetail(db, wish, userId);
  });
}

export function startWish(userId: string, wishId: string): WishDetail {
  return transition(userId, wishId, "in_progress", ["selected"], "wish.started");
}

export function skipWish(userId: string, wishId: string): WishDetail {
  return transition(userId, wishId, "skipped", ["selected", "in_progress"], "wish.skipped");
}

export function toggleFavorite(userId: string, wishId: string): { favorited: boolean } {
  return withTx((db) => {
    const wish = findWish(db, wishId);
    requireMember(db, wish.boxId, userId);
    const view = serializeWish(wish, userId);
    if (view.hidden) fail("FORBIDDEN", "惊喜愿望在抽取前不可收藏。");
    const existingIndex = db.favorites.findIndex((fav) => fav.wishId === wishId && fav.userId === userId);
    if (existingIndex >= 0) {
      db.favorites.splice(existingIndex, 1);
      return { favorited: false };
    }
    db.favorites.push({ id: newId(), wishId, userId, createdAt: nowIso() });
    return { favorited: true };
  });
}

export function listFavorites(userId: string, boxId: string): WishDetail[] {
  const db = getDb();
  requireMember(db, boxId, userId);
  const favWishIds = new Set(db.favorites.filter((fav) => fav.userId === userId).map((fav) => fav.wishId));
  return db.wishes
    .filter((wish) => wish.boxId === boxId && favWishIds.has(wish.id))
    .map((wish) => toDetail(db, wish, userId));
}

export function auditWishAction(db: Db, userId: string, action: string, wishId: string): void {
  audit(db, userId, action, wishId);
}
