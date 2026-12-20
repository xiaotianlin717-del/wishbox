import { jsonData, jsonError, readJson, requireUser } from "@/lib/server/api";
import { getPreferences, updatePreferences } from "@/lib/server/auth";

export async function GET() {
  try {
    const user = await requireUser();
    return jsonData(getPreferences(user.id));
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireUser();
    const body = await readJson(req);
    return jsonData(updatePreferences(user.id, body));
  } catch (error) {
    return jsonError(error);
  }
}
