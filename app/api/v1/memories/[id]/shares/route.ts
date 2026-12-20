import { jsonData, jsonError, readJson, requireUser } from "@/lib/server/api";
import { createShareLink, listShareLinks } from "@/lib/server/memories";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    return jsonData(listShareLinks(user.id, id));
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    const body = await readJson(req);
    return jsonData(createShareLink(user.id, id, body.expiresInDays), 201);
  } catch (error) {
    return jsonError(error);
  }
}
