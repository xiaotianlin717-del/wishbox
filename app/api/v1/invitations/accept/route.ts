import { jsonData, jsonError, rateLimit, readJson, requireUser } from "@/lib/server/api";
import { acceptInvitation } from "@/lib/server/invitations";

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    rateLimit(req, "invite-accept", 20, 60_000, user.id);
    const body = await readJson(req);
    return jsonData(acceptInvitation(user.id, String(body.token ?? "")), 201);
  } catch (error) {
    return jsonError(error);
  }
}
