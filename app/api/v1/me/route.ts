import { jsonData, jsonError, readJson, requireUser } from "@/lib/server/api";
import { getMe, getPreferences, updateProfile } from "@/lib/server/auth";
import { unreadNotificationCount } from "@/lib/server/notifications";
import { listEntitlements } from "@/lib/server/commerce";

export async function GET() {
  try {
    const user = await requireUser();
    return jsonData({
      user,
      preferences: getPreferences(user.id),
      unreadNotifications: unreadNotificationCount(user.id),
      entitlements: listEntitlements(user.id),
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireUser();
    const body = await readJson(req);
    const updated = updateProfile(user.id, { nickname: body.nickname });
    return jsonData({ user: updated, me: getMe(user.id) });
  } catch (error) {
    return jsonError(error);
  }
}
