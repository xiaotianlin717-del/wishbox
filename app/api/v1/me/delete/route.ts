import { jsonData, jsonError, requireUser } from "@/lib/server/api";
import { requestAccountDeletion } from "@/lib/server/auth";

export async function POST() {
  try {
    const user = await requireUser();
    return jsonData(requestAccountDeletion(user.id), 201);
  } catch (error) {
    return jsonError(error);
  }
}
