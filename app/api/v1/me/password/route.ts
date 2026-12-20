import { jsonData, jsonError, readJson, requireUser } from "@/lib/server/api";
import { changePassword } from "@/lib/server/auth";
import { clearSessionCookie } from "@/lib/server/session";

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await readJson(req);
    changePassword(user.id, body.currentPassword, body.newPassword);
    await clearSessionCookie();
    return jsonData({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
