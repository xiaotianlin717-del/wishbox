import { jsonData, jsonError, requireUser } from "@/lib/server/api";
import { revokeInvitation } from "@/lib/server/invitations";

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string; invitationId: string }> }) {
  try {
    const user = await requireUser();
    const { id, invitationId } = await ctx.params;
    return jsonData(revokeInvitation(user.id, id, invitationId));
  } catch (error) {
    return jsonError(error);
  }
}
