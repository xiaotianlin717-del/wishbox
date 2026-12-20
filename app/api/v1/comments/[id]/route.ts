import { jsonData, jsonError, readJson, requireUser } from "@/lib/server/api";
import { deleteComment, updateComment } from "@/lib/server/comments";

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    const body = await readJson(req);
    return jsonData(updateComment(user.id, id, body.body));
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    return jsonData(deleteComment(user.id, id));
  } catch (error) {
    return jsonError(error);
  }
}
