import { jsonData, jsonError, requireUser } from "@/lib/server/api";
import { getBoxStatistics } from "@/lib/server/stats";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    return jsonData(getBoxStatistics(user.id, id));
  } catch (error) {
    return jsonError(error);
  }
}
