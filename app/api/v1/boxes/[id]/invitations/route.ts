import { jsonData, jsonError, rateLimit, readJson, requireUser } from "@/lib/server/api";
import { createInvitation, listInvitations } from "@/lib/server/invitations";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    return jsonData(listInvitations(user.id, id));
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    rateLimit(req, "invite-create", 15, 60_000, user.id);
    const { id } = await ctx.params;
    const body = await readJson(req);
    return jsonData(createInvitation(user.id, id, body), 201);
  } catch (error) {
    return jsonError(error);
  }
}
