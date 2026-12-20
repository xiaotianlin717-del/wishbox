import { jsonData, jsonError, requireUser } from "@/lib/server/api";
import { markNotificationRead } from "@/lib/server/notifications";

export async function PATCH(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    return jsonData(markNotificationRead(user.id, id));
  } catch (error) {
    return jsonError(error);
  }
}
