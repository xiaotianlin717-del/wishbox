import { audit, getDb, newId, nowIso, withTx, type Comment, type Db } from "./db.ts";
import { fail } from "./errors.ts";
import { requireMember } from "./permissions.ts";
import { isWishRevealedTo } from "./privacy.ts";
import { notifyMany, recordActivity } from "./notify.ts";
import { text } from "./validate.ts";

export interface CommentView {
  id: string;
  wishId: string;
  userId: string;
  nickname: string;
  avatarColor: string;
  body: string;
  isAuthor: boolean;
  createdAt: string;
  updatedAt: string;
}

function toView(db: Db, comment: Comment, viewerId: string): CommentView {
  const user = db.users.find((item) => item.id === comment.userId);
  return {
    id: comment.id,
    wishId: comment.wishId,
    userId: comment.userId,
    nickname: user?.nickname ?? "已离开的成员",
    avatarColor: user?.avatarColor ?? "#c97878",
    body: comment.body,
    isAuthor: comment.userId === viewerId,
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt,
  };
}

export function listComments(userId: string, wishId: string): CommentView[] {
  const db = getDb();
  const wish = db.wishes.find((item) => item.id === wishId);
  if (!wish) fail("RESOURCE_NOT_FOUND", "愿望不存在。");
  requireMember(db, wish.boxId, userId);
  if (!isWishRevealedTo(wish, userId)) return [];
  return db.comments
    .filter((comment) => comment.wishId === wishId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((comment) => toView(db, comment, userId));
}

export function createComment(userId: string, wishId: string, bodyInput: unknown): CommentView {
  const body = text(bodyInput, "留言内容", 300, { min: 1 });
  return withTx((db) => {
    const wish = db.wishes.find((item) => item.id === wishId);
    if (!wish) fail("RESOURCE_NOT_FOUND", "愿望不存在。");
    requireMember(db, wish.boxId, userId);
    if (!isWishRevealedTo(wish, userId)) fail("FORBIDDEN", "惊喜愿望在抽取前不能留言。");
    const now = nowIso();
    const comment: Comment = { id: newId(), wishId, userId, body, createdAt: now, updatedAt: now };
    db.comments.push(comment);
    const author = db.users.find((item) => item.id === userId);
    const others = db.members.filter((m) => m.boxId === wish.boxId && m.userId !== userId).map((m) => m.userId);
    notifyMany(db, others, {
      boxId: wish.boxId,
      type: "comment.created",
      title: "愿望下有了新留言",
      body: `${author?.nickname ?? "成员"} 在「${wish.title}」下留了言。`,
      link: `/boxes/${wish.boxId}/wishes/${wish.id}`,
    });
    recordActivity(db, { boxId: wish.boxId, type: "comment.created", actorId: userId, wishId });
    return toView(db, comment, userId);
  });
}

export function updateComment(userId: string, commentId: string, bodyInput: unknown): CommentView {
  const body = text(bodyInput, "留言内容", 300, { min: 1 });
  return withTx((db) => {
    const comment = db.comments.find((item) => item.id === commentId);
    if (!comment) fail("RESOURCE_NOT_FOUND", "留言不存在。");
    if (comment.userId !== userId) fail("FORBIDDEN", "只能编辑自己的留言。");
    comment.body = body;
    comment.updatedAt = nowIso();
    return toView(db, comment, userId);
  });
}

export function deleteComment(userId: string, commentId: string): { ok: true } {
  return withTx((db) => {
    const comment = db.comments.find((item) => item.id === commentId);
    if (!comment) fail("RESOURCE_NOT_FOUND", "留言不存在。");
    const wish = db.wishes.find((item) => item.id === comment.wishId);
    if (!wish) fail("RESOURCE_NOT_FOUND", "愿望不存在。");
    const member = requireMember(db, wish.boxId, userId);
    if (comment.userId !== userId && member.role === "member") {
      fail("FORBIDDEN", "只能删除自己的留言。");
    }
    db.comments = db.comments.filter((item) => item.id !== commentId);
    audit(db, userId, "comment.delete", commentId);
    return { ok: true as const };
  });
}
