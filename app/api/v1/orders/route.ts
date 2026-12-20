import { jsonData, jsonError, rateLimit, readJson, requireUser } from "@/lib/server/api";
import { createOrder, listOrders } from "@/lib/server/commerce";

export async function GET() {
  try {
    const user = await requireUser();
    return jsonData(listOrders(user.id));
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    rateLimit(req, "order-create", 20, 60_000, user.id);
    const body = await readJson(req);
    const headerKey = req.headers.get("idempotency-key");
    const order = createOrder(user.id, {
      productId: body.productId,
      idempotencyKey: headerKey ?? body.idempotencyKey,
    });
    return jsonData(order, 201);
  } catch (error) {
    return jsonError(error);
  }
}
