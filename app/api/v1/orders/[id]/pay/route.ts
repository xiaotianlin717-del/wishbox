import { jsonData, jsonError, rateLimit, requireUser } from "@/lib/server/api";
import { payOrderMock } from "@/lib/server/commerce";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    rateLimit(req, "order-pay", 20, 60_000, user.id);
    const { id } = await ctx.params;
    return jsonData(payOrderMock(user.id, id));
  } catch (error) {
    return jsonError(error);
  }
}
