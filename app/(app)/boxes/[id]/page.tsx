import Link from "next/link";
import { requirePageUser } from "@/lib/server/session";
import { getBoxDetail } from "@/lib/server/boxes";
import { listWishes } from "@/lib/server/wishes";
import { listCategories } from "@/lib/server/categories";
import { WishCreateForm } from "@/components/box/wish-create-form";
import { ActionButton } from "@/components/app/action-button";
import { wishStatusLabel, wishStatusTone, visibilityLabel } from "@/lib/format";

export const metadata = { title: "愿望盒｜WishBox" };

const STATUS_FILTERS = [
  ["all", "全部状态"],
  ["pending", "待抽取"],
  ["selected", "已抽取"],
  ["in_progress", "进行中"],
  ["awaiting_confirmation", "待确认"],
  ["completed", "已完成"],
  ["skipped", "已跳过"],
  ["archived", "已归档"],
] as const;

export default async function BoxHomePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ status?: string; category?: string; q?: string; sort?: string }>;
}) {
  const user = await requirePageUser();
  const { id } = await params;
  const sp = await searchParams;

  const detail = getBoxDetail(user.id, id);
  const categories = listCategories(user.id, id);
  const wishes = listWishes(user.id, id, {
    status: sp.status,
    category: sp.category,
    q: sp.q,
    sort: sp.sort,
  });
  const allWishes = listWishes(user.id, id);
  const activeWish = allWishes.find((wish) =>
    ["selected", "in_progress", "awaiting_confirmation"].includes(wish.status),
  );
  const pendingCount = allWishes.filter((wish) => wish.status === "pending").length;

  return (
    <div className="two-col">
      <section className="stack">
        <div className="card card-pad">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <div>
              <h2 className="card-title" style={{ marginBottom: 4 }}>愿望盒里的愿望</h2>
              <p className="muted small" style={{ margin: 0 }}>
                共 {allWishes.length} 个愿望 · {pendingCount} 个等待抽取
                {detail.box.defaultVisibility === "surprise" && " · 惊喜模式下抽取前仅能看到数量"}
              </p>
            </div>
            <Link className="btn btn-primary btn-sm" href={`/boxes/${id}/draw`}>✦ 去抽取</Link>
          </div>
          {activeWish && (
            <div className="alert alert-warn" style={{ marginTop: 14 }}>
              当前有一个活跃愿望：
              <Link href={`/boxes/${id}/wishes/${activeWish.id}`} style={{ textDecoration: "underline" }}>{activeWish.title}</Link>
              （{wishStatusLabel(activeWish.status)}）。完成或跳过它之后才能再次抽取。
            </div>
          )}
        </div>

        <form className="filter-bar" method="GET" action={`/boxes/${id}`}>
          <label className="visually-hidden" htmlFor="filter-q">搜索愿望</label>
          <input id="filter-q" name="q" className="input" defaultValue={sp.q ?? ""} placeholder="搜索愿望标题…" maxLength={60} />
          <label className="visually-hidden" htmlFor="filter-status">状态筛选</label>
          <select id="filter-status" name="status" className="select" defaultValue={sp.status ?? "all"}>
            {STATUS_FILTERS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <label className="visually-hidden" htmlFor="filter-category">分类筛选</label>
          <select id="filter-category" name="category" className="select" defaultValue={sp.category ?? "all"}>
            <option value="all">全部分类</option>
            {categories.map((cat) => <option key={cat.id} value={cat.name}>{cat.name}</option>)}
          </select>
          <label className="visually-hidden" htmlFor="filter-sort">排序</label>
          <select id="filter-sort" name="sort" className="select" defaultValue={sp.sort ?? "newest"}>
            <option value="newest">最新优先</option>
            <option value="oldest">最早优先</option>
            <option value="priority">按优先级</option>
          </select>
          <button type="submit" className="btn btn-outline btn-sm">筛选</button>
          {(sp.q || (sp.status && sp.status !== "all") || (sp.category && sp.category !== "all")) && (
            <Link className="btn btn-ghost btn-sm" href={`/boxes/${id}`}>重置</Link>
          )}
        </form>

        {wishes.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon" aria-hidden="true">✉</span>
            <h3>{allWishes.length === 0 ? "盒子里还没有愿望" : "没有符合条件的愿望"}</h3>
            <p>{allWishes.length === 0 ? "在右边写下第一件想一起做的事吧，等双方都放进愿望后就可以抽取了。" : "试着调整筛选条件，或重置后重新查看。"}</p>
          </div>
        ) : (
          <div className="list-stack">
            {wishes.map((wish) => (
              <div key={wish.id} className={`list-row ${wish.hidden ? "hidden-wish" : ""}`}>
                <div className="list-row-main">
                  <span className="list-row-title">{wish.title}</span>
                  <span className="list-row-sub">
                    {!wish.hidden && <span>{wish.creatorNickname}</span>}
                    {!wish.hidden && wish.category && <span>{wish.category}</span>}
                    <span className={`badge ${wishStatusTone(wish.status)}`}>{wishStatusLabel(wish.status)}</span>
                    <span className="badge badge-muted">{visibilityLabel(wish.visibility)}</span>
                    {wish.hidden && <span className="badge badge-amber">惊喜已隐藏</span>}
                    {!wish.hidden && <span className="tiny muted">♡ {wish.favoriteCount}</span>}
                  </span>
                </div>
                <div className="list-row-actions">
                  {!wish.hidden && (
                    <ActionButton
                      endpoint={`/api/v1/wishes/${wish.id}/favorite`}
                      label={wish.favorited ? "♥ 已收藏" : "♡ 收藏"}
                      ariaPressed={wish.favorited}
                      className="btn btn-outline btn-sm"
                    />
                  )}
                  <Link className="btn btn-ghost btn-sm" href={`/boxes/${id}/wishes/${wish.id}`}>
                    {wish.hidden ? "查看" : "详情"}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <aside className="stack">
        {detail.box.status === "archived" ? (
          <div className="alert alert-warn">这个愿望盒已归档，可以查看历史但无法继续添加或抽取愿望。</div>
        ) : (
          <WishCreateForm
            boxId={id}
            categories={categories.map((cat) => ({ name: cat.name, icon: cat.icon }))}
            defaultVisibility={detail.box.defaultVisibility}
          />
        )}
        <div className="card card-pad">
          <h2 className="card-title">小提示</h2>
          <p className="muted small" style={{ lineHeight: 1.9, margin: 0 }}>
            · 抽取是等概率的，每一张待抽取愿望机会相同。<br />
            · 惊喜模式的愿望在抽取前会自动隐藏内容，避免提前剧透。<br />
            · 抽到的愿望只是生活建议，可以自由跳过或稍后再做。
          </p>
        </div>
      </aside>
    </div>
  );
}
