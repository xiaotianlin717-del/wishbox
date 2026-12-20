import { jsonData, jsonError, rateLimit } from "@/lib/server/api";
import { getSharedCard } from "@/lib/server/memories";

export async function GET(req: Request, ctx: { params: Promise<{ token: string }> }) {
  try {
    rateLimit(req, "share-view", 60, 60_000);
    const { token } = await ctx.params;
    return jsonData(getSharedCard(token));
  } catch (error) {
    return jsonError(error);
  }
}
