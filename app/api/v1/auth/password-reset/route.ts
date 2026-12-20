import { jsonData, jsonError, rateLimit, readJson } from "@/lib/server/api";
import { confirmPasswordReset, requestPasswordReset } from "@/lib/server/auth";

export async function POST(req: Request) {
  try {
    rateLimit(req, "password-reset", 5, 60_000);
    const body = await readJson(req);
    const result = requestPasswordReset(body.email);
    return jsonData({
      ok: true,
      resetToken: process.env.NODE_ENV !== "production" ? result.resetToken : undefined,
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PUT(req: Request) {
  try {
    rateLimit(req, "password-reset-confirm", 10, 60_000);
    const body = await readJson(req);
    confirmPasswordReset(String(body.token ?? ""), body.password);
    return jsonData({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
