import { audit, getDb, newId, nowIso, withTx, type Order, type Product } from "./db.ts";
import { fail } from "./errors.ts";

export interface PaymentProvider {
  readonly name: string;
  /** 在服务端创建支付单，返回渠道订单号。 */
  createPayment(order: Order): { providerRef: string };
  /** 验证渠道回调签名/合法性。生产接入真实渠道时必须实现验签。 */
  verifyCallback(payload: Record<string, unknown>): boolean;
  /** 发起退款。 */
  refund(order: Order): { ok: boolean };
}

const mockProvider: PaymentProvider = {
  name: "mock",
  createPayment(order) {
    return { providerRef: `mock_${order.id}` };
  },
  verifyCallback(payload) {
    return payload.provider === "mock";
  },
  refund() {
    return { ok: true };
  },
};

export function getPaymentProvider(): PaymentProvider {
  return mockProvider;
}

/** 生产环境默认关闭模拟支付；仅当显式允许时才开启。 */
export function mockPaymentEnabled(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.ALLOW_MOCK_PAYMENT === "true";
}

export interface OrderView {
  id: string;
  productId: string;
  productName: string;
  amountCents: number;
  status: Order["status"];
  provider: string;
  createdAt: string;
  paidAt: string | null;
}

export interface EntitlementView {
  productId: string;
  productName: string;
  grantedAt: string;
}

export function listProducts(): Product[] {
  return getDb().products;
}

export function getProduct(productId: string): Product {
  const product = getDb().products.find((item) => item.id === productId);
  if (!product) fail("RESOURCE_NOT_FOUND", "商品不存在。");
  return product;
}

function toOrderView(db: ReturnType<typeof getDb>, order: Order): OrderView {
  const product = db.products.find((item) => item.id === order.productId);
  return {
    id: order.id,
    productId: order.productId,
    productName: product?.name ?? "已下架商品",
    amountCents: order.amountCents,
    status: order.status,
    provider: order.provider,
    createdAt: order.createdAt,
    paidAt: order.paidAt,
  };
}

export function listEntitlements(userId: string): EntitlementView[] {
  const db = getDb();
  return db.entitlements
    .filter((item) => item.userId === userId)
    .map((item) => ({
      productId: item.productId,
      productName: db.products.find((p) => p.id === item.productId)?.name ?? item.productId,
      grantedAt: item.grantedAt,
    }));
}

export function createOrder(userId: string, input: { productId: unknown; idempotencyKey?: unknown }): OrderView {
  if (typeof input.productId !== "string" || !input.productId) fail("VALIDATION_ERROR", "商品参数不正确。");
  const productId = input.productId;
  const idempotencyKey = typeof input.idempotencyKey === "string" ? input.idempotencyKey : null;

  return withTx((db) => {
    const product = db.products.find((item) => item.id === productId);
    if (!product) fail("RESOURCE_NOT_FOUND", "商品不存在。");

    if (idempotencyKey) {
      const existing = db.orders.find(
        (order) => order.userId === userId && order.idempotencyKey === idempotencyKey,
      );
      if (existing) {
        if (existing.productId !== productId) fail("IDEMPOTENCY_CONFLICT", "幂等键已用于其他商品。");
        return toOrderView(db, existing);
      }
    }

    const owned = db.entitlements.some((item) => item.userId === userId && item.productId === productId);
    if (owned) fail("CONFLICT", "你已经拥有该商品权益。");

    const now = nowIso();
    const order: Order = {
      id: newId(),
      userId,
      productId,
      amountCents: product.priceCents,
      status: "pending",
      provider: "mock",
      idempotencyKey: idempotencyKey ?? `auto-${newId()}`,
      createdAt: now,
      paidAt: null,
    };
    db.orders.push(order);
    db.paymentEvents.push({
      id: newId(),
      orderId: order.id,
      type: "order.created",
      payload: { productId, amountCents: order.amountCents },
      createdAt: now,
    });
    audit(db, userId, "order.create", order.id, { productId, amountCents: order.amountCents });
    return toOrderView(db, order);
  });
}

export function payOrderMock(userId: string, orderId: string): OrderView {
  if (!mockPaymentEnabled()) {
    fail("MOCK_PAYMENT_DISABLED", "生产环境已关闭模拟支付，请接入合规支付渠道。");
  }
  return withTx((db) => {
    const order = db.orders.find((item) => item.id === orderId && item.userId === userId);
    if (!order) fail("RESOURCE_NOT_FOUND", "订单不存在。");
    if (order.status === "paid") return toOrderView(db, order);
    if (order.status !== "pending") fail("INVALID_STATE_TRANSITION", "该订单当前状态无法支付。");

    const provider = getPaymentProvider();
    const payment = provider.createPayment(order);
    const now = nowIso();
    order.status = "paid";
    order.paidAt = now;
    db.paymentEvents.push({
      id: newId(),
      orderId: order.id,
      type: "payment.succeeded",
      payload: { providerRef: payment.providerRef, amountCents: order.amountCents },
      createdAt: now,
    });
    const already = db.entitlements.some((item) => item.userId === userId && item.productId === order.productId);
    if (!already) {
      db.entitlements.push({
        id: newId(),
        userId,
        productId: order.productId,
        orderId: order.id,
        grantedAt: now,
      });
    }
    audit(db, userId, "order.paid", order.id, { productId: order.productId, amountCents: order.amountCents });
    return toOrderView(db, order);
  });
}

export function listOrders(userId: string): OrderView[] {
  const db = getDb();
  return db.orders
    .filter((order) => order.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((order) => toOrderView(db, order));
}

export function getOrder(userId: string, orderId: string): OrderView {
  const db = getDb();
  const order = db.orders.find((item) => item.id === orderId && item.userId === userId);
  if (!order) fail("RESOURCE_NOT_FOUND", "订单不存在。");
  return toOrderView(db, order);
}
