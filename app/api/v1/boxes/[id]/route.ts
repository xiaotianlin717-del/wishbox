import { jsonData, jsonError, readJson, requireUser } from "@/lib/server/api";
import { archiveBox, getBoxDetail, updateBox } from "@/lib/server/boxes";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    return jsonData(getBoxDetail(user.id, id));
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    const body = await readJson(req);
    return jsonData(updateBox(user.id, id, body));
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    return jsonData(archiveBox(user.id, id));
  } catch (error) {
    return jsonError(error);
  }
}
