import { jsonData, jsonError, rateLimit, readJson, requireUser } from "@/lib/server/api";
import { getLatestCompletionForWish, submitCompletion } from "@/lib/server/completions";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    return jsonData(getLatestCompletionForWish(user.id, id));
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    rateLimit(req, "completion-submit", 20, 60_000, user.id);
    const { id } = await ctx.params;
    const body = await readJson(req);
    return jsonData(
      submitCompletion(user.id, id, {
        description: body.description,
        photo: body.photo,
        completedAt: body.completedAt,
      }),
      201,
    );
  } catch (error) {
    return jsonError(error);
  }
}
