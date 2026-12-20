import { getDb } from "./db.ts";
import { listBoxes, type BoxSummary } from "./boxes.ts";
import { serializeWish, type WishView } from "./privacy.ts";
import { unreadNotificationCount } from "./notifications.ts";
import { isWishRevealedTo } from "./privacy.ts";

export interface ActiveWishItem extends WishView {
  boxName: string;
}

export interface CompletedWishItem extends WishView {
  boxName: string;
}

export interface RecentMemoryItem {
  id: string;
  title: string;
  theme: string;
  date: string;
  boxName: string;
}

export interface RecentActivityItem {
  id: string;
  type: string;
  boxId: string;
  boxName: string;
  actorNickname: string;
  actorColor: string;
  wishTitle: string | null;
  createdAt: string;
}

export interface DashboardData {
  boxes: BoxSummary[];
  activeWishes: ActiveWishItem[];
  recentCompleted: CompletedWishItem[];
  recentMemories: RecentMemoryItem[];
  recentActivity: RecentActivityItem[];
  unread: number;
}

export function getDashboard(userId: string): DashboardData {
  const db = getDb();
  const boxes = listBoxes(userId);
  const memberBoxIds = new Set(boxes.map((box) => box.id));
  const boxName = (id: string) => db.wishBoxes.find((box) => box.id === id)?.name ?? "愿望盒";

  const activeWishes = db.wishes
    .filter(
      (wish) =>
        memberBoxIds.has(wish.boxId) &&
        ["selected", "in_progress", "awaiting_confirmation"].includes(wish.status),
    )
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map((wish) => ({ ...serializeWish(wish, userId), boxName: boxName(wish.boxId) }));

  const recentCompleted = db.wishes
    .filter((wish) => memberBoxIds.has(wish.boxId) && (wish.status === "completed" || wish.status === "archived"))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 6)
    .map((wish) => ({ ...serializeWish(wish, userId), boxName: boxName(wish.boxId) }));

  const recentMemories = db.memoryCards
    .filter((card) => memberBoxIds.has(card.boxId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 4)
    .map((card) => ({
      id: card.id,
      title: card.title,
      theme: card.theme,
      date: card.date,
      boxName: boxName(card.boxId),
    }));

  const recentActivity = db.activities
    .filter((activity) => memberBoxIds.has(activity.boxId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 8)
    .map((activity) => {
      const actor = db.users.find((user) => user.id === activity.actorId);
      const wish = activity.wishId ? db.wishes.find((item) => item.id === activity.wishId) : undefined;
      let wishTitle: string | null = null;
      if (wish) {
        wishTitle = isWishRevealedTo(wish, userId) ? wish.title : serializeWish(wish, userId).title;
      }
      return {
        id: activity.id,
        type: activity.type,
        boxId: activity.boxId,
        boxName: boxName(activity.boxId),
        actorNickname: actor?.nickname ?? "已离开的成员",
        actorColor: actor?.avatarColor ?? "#c97878",
        wishTitle,
        createdAt: activity.createdAt,
      };
    });

  return {
    boxes,
    activeWishes,
    recentCompleted,
    recentMemories,
    recentActivity,
    unread: unreadNotificationCount(userId),
  };
}
