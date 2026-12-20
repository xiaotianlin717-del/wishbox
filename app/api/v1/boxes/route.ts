import { jsonData, jsonError, rateLimit, readJson, requireUser } from "@/lib/server/api";
import { createBox, listBoxes } from "@/lib/server/boxes";

export async function GET() {
  try {
    const user = await requireUser();
    return jsonData(listBoxes(user.id));
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    rateLimit(req, "box-create", 20, 60_000, user.id);
    const body = await readJson(req);
    const box = createBox(user.id, body);
    return jsonData(box, 201);
  } catch (error) {
    return jsonError(error);
  }
}
