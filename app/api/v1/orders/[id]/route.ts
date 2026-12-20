import { jsonData, jsonError, requireUser } from "@/lib/server/api";
import { getOrder } from "@/lib/server/commerce";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    return jsonData(getOrder(user.id, id));
  } catch (error) {
    return jsonError(error);
  }
}
