import Link from "next/link";
import { requirePageUser } from "@/lib/server/session";
import { listEntitlements, listProducts } from "@/lib/server/commerce";
import { BuyButton } from "@/components/shop/buy-button";
import { formatMoney } from "@/lib/format";

export const metadata = { title: "主题商店｜WishBox" };

export default async function ShopPage() {
  const user = await requirePageUser();
  const products = listProducts();
  const owned = new Set(listEntitlements(user.id).map((item) => item.productId));

  return (
    <>
      <div className="page-head">
        <div>
          <h1>主题商店</h1>
          <p>用一点小装饰，让纪念卡片和抽取体验更有质感。当前为演示版本，支付使用受控的模拟支付。</p>
        </div>
        <div className="page-actions">
          <Link className="btn btn-outline btn-sm" href="/orders">我的订单</Link>
        </div>
      </div>

      <div className="shop-grid">
        {products.map((product) => {
          const isOwned = owned.has(product.id);
          return (
            <div className="product-card" key={product.id}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <h3>{product.name}</h3>
                {isOwned && <span className="badge badge-sage">已拥有</span>}
              </div>
              <div className="product-price">{formatMoney(product.priceCents)} <small>一次性购买</small></div>
              <p className="muted small" style={{ lineHeight: 1.8, margin: 0 }}>{product.description}</p>
              <ul className="product-features">
                {product.features.map((feature) => <li key={feature}>{feature}</li>)}
              </ul>
              <div style={{ marginTop: "auto" }}>
                {isOwned ? (
                  <Link className="btn btn-outline btn-block" href={`/shop/${product.id}`}>查看详情</Link>
                ) : (
                  <BuyButton productId={product.id} priceLabel={formatMoney(product.priceCents)} />
                )}
              </div>
              <Link className="tiny muted" href={`/shop/${product.id}`} style={{ textAlign: "center" }}>查看商品详情</Link>
            </div>
          );
        })}
      </div>

      <div className="alert alert-info section-gap">
        <strong>关于支付：</strong>
        生产环境默认关闭模拟支付（除非显式设置 <code>ALLOW_MOCK_PAYMENT=true</code>）。接入真实支付渠道时，应在服务端创建订单、以服务端价格为准、验证回调签名并保证幂等。当前不涉及真实扣款。
      </div>
    </>
  );
}
