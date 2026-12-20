import { jsonData, jsonError, requireUser } from "@/lib/server/api";
import { leaveBox } from "@/lib/server/boxes";

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    return jsonData(leaveBox(user.id, id));
  } catch (error) {
    return jsonError(error);
  }
}
