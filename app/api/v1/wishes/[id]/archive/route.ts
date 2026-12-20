import { jsonData, jsonError, requireUser } from "@/lib/server/api";
import { archiveWish } from "@/lib/server/wishes";

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    return jsonData(archiveWish(user.id, id));
  } catch (error) {
    return jsonError(error);
  }
}
