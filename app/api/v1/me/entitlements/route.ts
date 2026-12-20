import { jsonData, jsonError, requireUser } from "@/lib/server/api";
import { listEntitlements } from "@/lib/server/commerce";

export async function GET() {
  try {
    const user = await requireUser();
    return jsonData(listEntitlements(user.id));
  } catch (error) {
    return jsonError(error);
  }
}
