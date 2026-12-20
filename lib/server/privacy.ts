import type { Wish, WishStatus, Visibility } from "./db.ts";

export interface WishView {
  id: string;
  boxId: string;
  createdBy: string | null;
  title: string;
  description: string;
  category: string;
  cover: string;
  priority: number;
  visibility: Visibility;
  status: WishStatus;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
  hidden: boolean;
}

/**
 * 惊喜模式隐私规则（服务端权威）：
 * 当愿望为 surprise 且仍处于 pending，且查看者不是创建者时，
 * 隐藏标题、描述、分类、封面、创建者等一切可推断内容的信息。
 * 抽取成功后（selected 及之后）按业务规则对成员开放。
 */
export function isWishRevealedTo(wish: Wish, viewerId: string): boolean {
  if (wish.visibility !== "surprise") return true;
  if (wish.createdBy === viewerId) return true;
  return wish.status !== "pending";
}

export function serializeWish(wish: Wish, viewerId: string): WishView {
  const hidden = !isWishRevealedTo(wish, viewerId);
  if (!hidden) {
    return { ...wish, hidden: false };
  }
  return {
    id: wish.id,
    boxId: wish.boxId,
    createdBy: null,
    title: "一份还没被抽到的惊喜",
    description: "",
    category: "",
    cover: "",
    priority: wish.priority,
    visibility: wish.visibility,
    status: wish.status,
    createdAt: wish.createdAt,
    updatedAt: wish.updatedAt,
    archivedAt: wish.archivedAt,
    hidden: true,
  };
}

export function serializeWishes(wishes: Wish[], viewerId: string): WishView[] {
  return wishes.map((wish) => serializeWish(wish, viewerId));
}
