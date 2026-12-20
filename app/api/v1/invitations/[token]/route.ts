import { jsonData, jsonError, rateLimit } from "@/lib/server/api";
import { previewInvitation } from "@/lib/server/invitations";

export async function GET(req: Request, ctx: { params: Promise<{ token: string }> }) {
  try {
    rateLimit(req, "invite-preview", 30, 60_000);
    const { token } = await ctx.params;
    return jsonData(previewInvitation(token));
  } catch (error) {
    return jsonError(error);
  }
}
