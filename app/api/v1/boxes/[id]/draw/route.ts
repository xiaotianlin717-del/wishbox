import { jsonData, jsonError, rateLimit, readJson, requireUser } from "@/lib/server/api";
import { drawWish } from "@/lib/server/draws";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    rateLimit(req, "draw", 20, 60_000, user.id);
    const { id } = await ctx.params;
    const body = await readJson(req);
    const headerKey = req.headers.get("idempotency-key");
    const bodyKey = typeof body.idempotencyKey === "string" ? body.idempotencyKey : null;
    return jsonData(drawWish(user.id, id, headerKey ?? bodyKey), 201);
  } catch (error) {
    return jsonError(error);
  }
}
