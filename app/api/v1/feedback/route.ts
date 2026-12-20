import { jsonData, jsonError, rateLimit, readJson } from "@/lib/server/api";
import { createFeedback } from "@/lib/server/feedback";
import { getSessionUser } from "@/lib/server/session";

export async function POST(req: Request) {
  try {
    rateLimit(req, "feedback", 10, 60_000);
    const user = await getSessionUser();
    const body = await readJson(req);
    return jsonData(createFeedback(user?.id ?? null, { body: body.body, contact: body.contact }), 201);
  } catch (error) {
    return jsonError(error);
  }
}
