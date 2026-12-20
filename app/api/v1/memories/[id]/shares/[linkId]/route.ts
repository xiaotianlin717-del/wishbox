import { jsonData, jsonError, requireUser } from "@/lib/server/api";
import { revokeShareLink } from "@/lib/server/memories";

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string; linkId: string }> }) {
  try {
    const user = await requireUser();
    const { id, linkId } = await ctx.params;
    return jsonData(revokeShareLink(user.id, id, linkId));
  } catch (error) {
    return jsonError(error);
  }
}
