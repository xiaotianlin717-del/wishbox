import { jsonData, jsonError } from "@/lib/server/api";
import { listProducts } from "@/lib/server/commerce";

export async function GET() {
  try {
    return jsonData(listProducts());
  } catch (error) {
    return jsonError(error);
  }
}
