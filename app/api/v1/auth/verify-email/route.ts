import { jsonData, jsonError, readJson } from "@/lib/server/api";
import { verifyEmail } from "@/lib/server/auth";

export async function POST(req: Request) {
  try {
    const body = await readJson(req);
    verifyEmail(String(body.token ?? ""));
    return jsonData({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
