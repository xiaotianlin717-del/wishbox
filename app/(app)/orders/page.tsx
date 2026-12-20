import Link from "next/link";
import { requirePageUser } from "@/lib/server/session";
import { listOrders } from "@/lib/server/commerce";
import { ActionButton } from "@/components/app/action-button";
import { formatDateTime, formatMoney, orderStatusLabel } from "@/lib/format";

export const metadata = { title: "我的订单｜WishBox" };

export default async function OrdersPage() {
  const user = await requirePageUser();
  const orders = listOrders(user.id);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>我的订单</h1>
          <p>这里记录了你在主题商店购买的主题与纪念权益。</p>
        </div>
        <div className="page-actions">
          <Link className="btn btn-outline btn-sm" href="/shop">继续逛逛商店</Link>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon" aria-hidden="true">▤</span>
          <h3>还没有订单</h3>
          <p>去主题商店看看，为纪念卡片挑选一个喜欢的主题吧。</p>
          <Link className="btn btn-primary" href="/shop">去主题商店</Link>
        </div>
      ) : (
        <div className="list-stack">
          {orders.map((order) => (
            <div className="list-row" key={order.id}>
              <div className="list-row-main">
                <span className="list-row-title">{order.productName}</span>
                <span className="list-row-sub">
                  <span className={`badge ${order.status === "paid" ? "badge-sage" : order.status === "pending" ? "badge-amber" : "badge-muted"}`}>
                    {orderStatusLabel(order.status)}
                  </span>
                  <span>{formatMoney(order.amountCents)}</span>
                  <span>下单于 {formatDateTime(order.createdAt)}</span>
                  {order.paidAt && <span>· 支付于 {formatDateTime(order.paidAt)}</span>}
                </span>
              </div>
              <div className="list-row-actions">
                {order.status === "pending" && (
                  <ActionButton
                    endpoint={`/api/v1/orders/${order.id}/pay`}
                    label="模拟支付"
                    className="btn btn-primary btn-sm"
                  />
                )}
                {order.status === "paid" && <span className="tiny muted">权益已发放 ✓</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="alert alert-info section-gap">
        订单金额以服务端商品价格为准，创建订单支持幂等键；支付成功后自动发放权益且不会重复发放。生产环境已禁用模拟支付，需接入真实支付渠道。
      </div>
    </>
  );
}
