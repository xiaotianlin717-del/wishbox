import { jsonData, jsonError, readJson, requireUser } from "@/lib/server/api";
import { transferOwnership } from "@/lib/server/boxes";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    const body = await readJson(req);
    return jsonData(transferOwnership(user.id, id, String(body.targetUserId ?? "")));
  } catch (error) {
    return jsonError(error);
  }
}
