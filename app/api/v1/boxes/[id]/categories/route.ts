import { jsonData, jsonError, readJson, requireUser } from "@/lib/server/api";
import { createCategory, listCategories } from "@/lib/server/categories";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    return jsonData(listCategories(user.id, id));
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    const body = await readJson(req);
    return jsonData(createCategory(user.id, id, { name: body.name, icon: body.icon }), 201);
  } catch (error) {
    return jsonError(error);
  }
}
