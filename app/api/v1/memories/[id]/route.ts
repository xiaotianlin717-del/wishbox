import { jsonData, jsonError, readJson, requireUser } from "@/lib/server/api";
import { getMemoryCard, updateMemoryCardTheme } from "@/lib/server/memories";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    return jsonData(getMemoryCard(user.id, id));
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    const body = await readJson(req);
    return jsonData(updateMemoryCardTheme(user.id, id, body.theme));
  } catch (error) {
    return jsonError(error);
  }
}
