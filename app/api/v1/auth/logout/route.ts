import { jsonData, jsonError } from "@/lib/server/api";
import { logout } from "@/lib/server/auth";
import { clearSessionCookie, getSessionToken } from "@/lib/server/session";

export async function POST() {
  try {
    const token = await getSessionToken();
    logout(token);
    await clearSessionCookie();
    return jsonData({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
