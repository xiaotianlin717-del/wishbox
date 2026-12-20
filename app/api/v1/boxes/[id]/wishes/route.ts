import { jsonData, jsonError, rateLimit, readJson, requireUser } from "@/lib/server/api";
import { createWish, listWishes } from "@/lib/server/wishes";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    const url = new URL(req.url);
    return jsonData(
      listWishes(user.id, id, {
        status: url.searchParams.get("status") ?? undefined,
        category: url.searchParams.get("category") ?? undefined,
        q: url.searchParams.get("q") ?? undefined,
        sort: url.searchParams.get("sort") ?? undefined,
      }),
    );
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    rateLimit(req, "wish-create", 60, 60_000, user.id);
    const { id } = await ctx.params;
    const body = await readJson(req);
    return jsonData(createWish(user.id, id, body), 201);
  } catch (error) {
    return jsonError(error);
  }
}
