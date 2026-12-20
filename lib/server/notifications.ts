import { getDb, nowIso, withTx, type Notification } from "./db.ts";
import { fail } from "./errors.ts";

export interface NotificationView {
  id: string;
  boxId: string | null;
  type: string;
  title: string;
  body: string;
  link: string | null;
  read: boolean;
  createdAt: string;
}

function toView(item: Notification): NotificationView {
  return {
    id: item.id,
    boxId: item.boxId,
    type: item.type,
    title: item.title,
    body: item.body,
    link: item.link,
    read: item.readAt !== null,
    createdAt: item.createdAt,
  };
}

export function listNotifications(userId: string, options?: { unreadOnly?: boolean; limit?: number }): NotificationView[] {
  const db = getDb();
  const limit = Math.min(Math.max(options?.limit ?? 50, 1), 100);
  return db.notifications
    .filter((item) => item.userId === userId && (!options?.unreadOnly || item.readAt === null))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit)
    .map(toView);
}

export function unreadNotificationCount(userId: string): number {
  const db = getDb();
  return db.notifications.filter((item) => item.userId === userId && item.readAt === null).length;
}

export function markNotificationRead(userId: string, notificationId: string): NotificationView {
  return withTx((db) => {
    const item = db.notifications.find((n) => n.id === notificationId && n.userId === userId);
    if (!item) fail("RESOURCE_NOT_FOUND", "通知不存在。");
    if (!item.readAt) item.readAt = nowIso();
    return toView(item);
  });
}

export function markAllNotificationsRead(userId: string): { ok: true } {
  withTx((db) => {
    const now = nowIso();
    for (const item of db.notifications) {
      if (item.userId === userId && item.readAt === null) item.readAt = now;
    }
  });
  return { ok: true };
}
