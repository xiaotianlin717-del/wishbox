import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/server/session";
import { listEntitlements } from "@/lib/server/commerce";
import { getDb } from "@/lib/server/db";
import { BuyButton } from "@/components/shop/buy-button";
import { formatMoney } from "@/lib/format";

export const metadata = { title: "商品详情｜WishBox" };

export default async function ProductPage({ params }: { params: Promise<{ productId: string }> }) {
  const user = await requirePageUser();
  const { productId } = await params;
  const product = getDb().products.find((item) => item.id === productId);
  if (!product) notFound();
  const owned = listEntitlements(user.id).some((item) => item.productId === product.id);

  return (
    <>
      <Link className="back-link" href="/shop">← 返回主题商店</Link>
      <div className="page-head">
        <div>
          <h1>{product.name}</h1>
          <p>{product.description}</p>
        </div>
      </div>
      <div className="two-col">
        <div className="card card-pad">
          <h2 className="card-title">包含内容</h2>
          <ul className="product-features" style={{ fontSize: 13, gap: 10 }}>
            {product.features.map((feature) => <li key={feature}>{feature}</li>)}
          </ul>
          <hr className="divider" />
          <p className="muted small" style={{ lineHeight: 1.9 }}>
            购买后权益会立即绑定到你的账号，可用于对应的纪念卡片主题与导出功能。数字商品一经支付即授予权益；本演示环境不涉及真实退款流程。
          </p>
        </div>
        <div className="card card-pad">
          <div className="product-price" style={{ marginBottom: 12 }}>{formatMoney(product.priceCents)} <small>一次性购买</small></div>
          {owned ? (
            <>
              <div className="alert alert-success" style={{ marginBottom: 12 }}>你已经拥有这个商品权益。</div>
              <Link className="btn btn-outline btn-block" href="/settings">查看已购权益</Link>
            </>
          ) : (
            <BuyButton productId={product.id} priceLabel={formatMoney(product.priceCents)} />
          )}
          <p className="tiny muted" style={{ marginTop: 12, lineHeight: 1.7 }}>
            演示环境使用模拟支付，不会产生真实扣款。生产环境将关闭模拟支付并要求接入合规支付渠道。
          </p>
        </div>
      </div>
    </>
  );
}
