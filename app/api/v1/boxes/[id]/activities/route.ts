import { jsonData, jsonError, requireUser } from "@/lib/server/api";
import { getTimeline } from "@/lib/server/timeline";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    const url = new URL(req.url);
    return jsonData(
      getTimeline(user.id, id, {
        year: url.searchParams.get("year") ?? undefined,
        month: url.searchParams.get("month") ?? undefined,
        category: url.searchParams.get("category") ?? undefined,
        memberId: url.searchParams.get("member") ?? undefined,
      }),
    );
  } catch (error) {
    return jsonError(error);
  }
}
