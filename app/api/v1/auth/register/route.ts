import { jsonData, jsonError, rateLimit, readJson } from "@/lib/server/api";
import { register } from "@/lib/server/auth";
import { setSessionCookie } from "@/lib/server/session";

export async function POST(req: Request) {
  try {
    rateLimit(req, "register", 10, 60_000);
    const body = await readJson(req);
    const result = register({ email: body.email, password: body.password, nickname: body.nickname });
    await setSessionCookie(result.token);
    return jsonData(
      {
        user: result.user,
        verificationToken: process.env.NODE_ENV !== "production" ? result.verificationToken : undefined,
      },
      201,
    );
  } catch (error) {
    return jsonError(error);
  }
}
