import { jsonData, jsonError, rateLimit, readJson } from "@/lib/server/api";
import { login } from "@/lib/server/auth";
import { setSessionCookie } from "@/lib/server/session";

export async function POST(req: Request) {
  try {
    rateLimit(req, "login", 12, 60_000);
    const body = await readJson(req);
    const result = login({ email: body.email, password: body.password });
    await setSessionCookie(result.token);
    return jsonData({ user: result.user });
  } catch (error) {
    return jsonError(error);
  }
}
