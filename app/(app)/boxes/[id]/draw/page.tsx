import Link from "next/link";
import { requirePageUser } from "@/lib/server/session";
import { getBoxDetail } from "@/lib/server/boxes";
import { listWishes } from "@/lib/server/wishes";
import { listDraws } from "@/lib/server/draws";
import { DrawPanel } from "@/components/box/draw-panel";
import { formatDateTime, wishStatusLabel } from "@/lib/format";

export const metadata = { title: "抽取愿望｜WishBox" };

export default async function DrawPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePageUser();
  const { id } = await params;
  const detail = getBoxDetail(user.id, id);
  const allWishes = listWishes(user.id, id);
  const active = allWishes.find((wish) => ["selected", "in_progress", "awaiting_confirmation"].includes(wish.status)) ?? null;
  const history = listDraws(user.id, id);
  const pendingCount = allWishes.filter((wish) => wish.status === "pending").length;

  return (
    <div className="two-col">
      <section>
        <DrawPanel
          boxId={id}
          pendingCount={pendingCount}
          boxType={detail.box.type}
          hasAnyDraw={history.length > 0}
          archived={detail.box.status === "archived"}
          activeWish={
            active
              ? {
                  id: active.id,
                  title: active.title,
                  description: active.description,
                  category: active.category,
                  visibility: active.visibility,
                  status: active.status,
                }
              : null
          }
        />
        <div className="alert alert-info section-gap">
          抽取是等概率的，且由服务端完成：一次抽取只会锁定一个活跃愿望，重复提交同一请求不会消耗额外机会。抽到的愿望只是一个灵感，你可以随时跳过或稍后再做。
        </div>
      </section>

      <aside className="stack">
        <div className="card card-pad">
          <h2 className="card-title">抽取历史</h2>
          {history.length === 0 ? (
            <p className="muted small">还没有抽取记录。第一次抽取会从这里开始记录。</p>
          ) : (
            <div className="list-stack">
              {history.slice(0, 12).map((item) => (
                <div className="list-row" key={item.id} style={{ padding: "10px 12px" }}>
                  <div className="list-row-main">
                    <span className="list-row-title">第 {item.round} 次 · {item.wishTitle}</span>
                    <span className="list-row-sub">
                      <span>{item.drawnByNickname} 抽取</span>
                      <span>{formatDateTime(item.createdAt)}</span>
                      <span className="badge badge-muted">{wishStatusLabel(item.wishStatus)}</span>
                    </span>
                  </div>
                  <Link className="btn btn-ghost btn-sm" href={`/boxes/${id}/wishes/${item.wishId}`}>查看</Link>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="card card-pad">
          <h2 className="card-title">需要双方都放进愿望</h2>
          <p className="muted small" style={{ lineHeight: 1.9, margin: 0 }}>
            情侣愿望盒在第一次抽取前，需要双方都至少放入一个愿望；如果看不到对方的愿望，可能它正处于惊喜模式，抽取后就会揭晓。
          </p>
          <div className="page-actions" style={{ marginTop: 12 }}>
            <Link className="btn btn-outline btn-sm" href={`/boxes/${id}`}>去添加愿望</Link>
          </div>
        </div>
      </aside>
    </div>
  );
}
