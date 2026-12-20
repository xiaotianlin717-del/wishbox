import { jsonData, jsonError, rateLimit, readJson, requireUser } from "@/lib/server/api";
import { createComment, listComments } from "@/lib/server/comments";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    return jsonData(listComments(user.id, id));
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    rateLimit(req, "comment-create", 30, 60_000, user.id);
    const { id } = await ctx.params;
    const body = await readJson(req);
    return jsonData(createComment(user.id, id, body.body), 201);
  } catch (error) {
    return jsonError(error);
  }
}
