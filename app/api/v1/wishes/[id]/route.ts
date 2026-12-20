import { jsonData, jsonError, readJson, requireUser } from "@/lib/server/api";
import { deleteWish, getWishDetail, updateWish } from "@/lib/server/wishes";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    return jsonData(getWishDetail(user.id, id));
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    const body = await readJson(req);
    return jsonData(updateWish(user.id, id, body));
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    return jsonData(deleteWish(user.id, id));
  } catch (error) {
    return jsonError(error);
  }
}
