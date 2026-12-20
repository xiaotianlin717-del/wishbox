import { jsonData, jsonError, rateLimit, requireUser } from "@/lib/server/api";
import { confirmCompletion } from "@/lib/server/completions";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    rateLimit(req, "completion-confirm", 40, 60_000, user.id);
    const { id } = await ctx.params;
    return jsonData(confirmCompletion(user.id, id));
  } catch (error) {
    return jsonError(error);
  }
}
