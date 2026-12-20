import { jsonData, jsonError, requireUser } from "@/lib/server/api";
import { getBoxDetail } from "@/lib/server/boxes";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    const detail = getBoxDetail(user.id, id);
    return jsonData({ members: detail.members, role: detail.role, memberLimit: detail.box.memberLimit });
  } catch (error) {
    return jsonError(error);
  }
}
