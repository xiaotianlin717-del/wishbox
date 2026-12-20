import { jsonData, jsonError, readJson, requireUser } from "@/lib/server/api";
import { removeMember, updateMemberRole } from "@/lib/server/boxes";

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string; userId: string }> }) {
  try {
    const user = await requireUser();
    const { id, userId } = await ctx.params;
    const body = await readJson(req);
    return jsonData(updateMemberRole(user.id, id, userId, body.role));
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string; userId: string }> }) {
  try {
    const user = await requireUser();
    const { id, userId } = await ctx.params;
    return jsonData(removeMember(user.id, id, userId));
  } catch (error) {
    return jsonError(error);
  }
}
