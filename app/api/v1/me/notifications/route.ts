import { jsonData, jsonError, requireUser } from "@/lib/server/api";
import { listNotifications, markAllNotificationsRead, unreadNotificationCount } from "@/lib/server/notifications";

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const url = new URL(req.url);
    const unreadOnly = url.searchParams.get("unread") === "1";
    return jsonData({
      notifications: listNotifications(user.id, { unreadOnly }),
      unreadCount: unreadNotificationCount(user.id),
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST() {
  try {
    const user = await requireUser();
    return jsonData(markAllNotificationsRead(user.id));
  } catch (error) {
    return jsonError(error);
  }
}
