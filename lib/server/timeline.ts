import { getDb } from "./db.ts";
import { requireMember } from "./permissions.ts";
import { isWishRevealedTo, serializeWish } from "./privacy.ts";

export interface TimelineItem {
  id: string;
  type: string;
  actorId: string;
  actorNickname: string;
  actorColor: string;
  wishId: string | null;
  wishTitle: string | null;
  wishCategory: string | null;
  createdAt: string;
  meta: Record<string, unknown>;
}

export interface TimelineFilters {
  year?: string;
  month?: string;
  category?: string;
  memberId?: string;
}

export function getTimeline(userId: string, boxId: string, filters: TimelineFilters = {}): TimelineItem[] {
  const db = getDb();
  requireMember(db, boxId, userId);

  let items: TimelineItem[] = db.activities
    .filter((activity) => activity.boxId === boxId)
    .map((activity) => {
      const actor = db.users.find((item) => item.id === activity.actorId);
      const wish = activity.wishId ? db.wishes.find((item) => item.id === activity.wishId) : undefined;
      let wishTitle: string | null = null;
      let wishCategory: string | null = null;
      if (wish) {
        if (isWishRevealedTo(wish, userId)) {
          wishTitle = wish.title;
          wishCategory = wish.category;
        } else {
          wishTitle = serializeWish(wish, userId).title;
          wishCategory = null;
        }
      }
      return {
        id: activity.id,
        type: activity.type,
        actorId: activity.actorId,
        actorNickname: actor?.nickname ?? "已离开的成员",
        actorColor: actor?.avatarColor ?? "#c97878",
        wishId: activity.wishId,
        wishTitle,
        wishCategory,
        createdAt: activity.createdAt,
        meta: activity.meta,
      };
    });

  if (filters.memberId && filters.memberId !== "all") {
    items = items.filter((item) => item.actorId === filters.memberId);
  }
  if (filters.month && filters.month !== "all") {
    items = items.filter((item) => item.createdAt.slice(0, 7) === filters.month);
  } else if (filters.year && filters.year !== "all") {
    items = items.filter((item) => item.createdAt.slice(0, 4) === filters.year);
  }
  if (filters.category && filters.category !== "all") {
    items = items.filter((item) => item.wishCategory === filters.category);
  }

  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
