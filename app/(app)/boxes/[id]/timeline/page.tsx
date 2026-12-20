import Link from "next/link";
import { requirePageUser } from "@/lib/server/session";
import { getBoxDetail } from "@/lib/server/boxes";
import { getTimeline } from "@/lib/server/timeline";
import { listCategories } from "@/lib/server/categories";
import { activityIcon, activityText, formatDateTime } from "@/lib/format";

export const metadata = { title: "时间轴｜WishBox" };

export default async function TimelinePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ month?: string; category?: string; member?: string }>;
}) {
  const user = await requirePageUser();
  const { id } = await params;
  const sp = await searchParams;
  const detail = getBoxDetail(user.id, id);
  const all = getTimeline(user.id, id);
  const items = getTimeline(user.id, id, { month: sp.month, category: sp.category, memberId: sp.member });
  const categories = listCategories(user.id, id);
  const months = Array.from(new Set(all.map((item) => item.createdAt.slice(0, 7)))).sort().reverse();

  return (
    <>
      <div className="page-head">
        <div>
          <h1>共同时间轴</h1>
          <p>把愿望盒里的重要事件按时间串联起来，也可以按月份、成员或分类回顾。</p>
        </div>
      </div>

      <form className="filter-bar" method="GET" action={`/boxes/${id}/timeline`}>
        <select name="month" className="select" defaultValue={sp.month ?? "all"} aria-label="月份筛选">
          <option value="all">全部月份</option>
          {months.map((month) => <option key={month} value={month}>{month}</option>)}
        </select>
        <select name="member" className="select" defaultValue={sp.member ?? "all"} aria-label="成员筛选">
          <option value="all">全部成员</option>
          {detail.members.map((member) => <option key={member.userId} value={member.userId}>{member.nickname}</option>)}
        </select>
        <select name="category" className="select" defaultValue={sp.category ?? "all"} aria-label="分类筛选">
          <option value="all">全部分类</option>
          {categories.map((cat) => <option key={cat.id} value={cat.name}>{cat.name}</option>)}
        </select>
        <button type="submit" className="btn btn-outline btn-sm">筛选</button>
        {(sp.month && sp.month !== "all") || (sp.member && sp.member !== "all") || (sp.category && sp.category !== "all") ? (
          <Link className="btn btn-ghost btn-sm" href={`/boxes/${id}/timeline`}>重置</Link>
        ) : null}
      </form>

      {sp.category && sp.category !== "all" && (
        <div className="alert alert-info" style={{ marginBottom: 16 }}>
          按分类筛选时，处于惊喜模式且尚未被抽取的愿望不会显示具体分类，因此不会出现在筛选结果里，避免通过时间轴推断惊喜内容。
        </div>
      )}

      {items.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon" aria-hidden="true">◷</span>
          <h3>还没有符合条件的时间轴事件</h3>
          <p>尝试调整筛选条件，或回到愿望盒继续放入新的愿望。</p>
        </div>
      ) : (
        <div className="card card-pad">
          <div className="timeline">
            {items.map((item) => (
              <div className="timeline-item" key={item.id}>
                <span className="timeline-dot" aria-hidden="true">{activityIcon(item.type)}</span>
                <div className="timeline-body">
                  <strong>{item.actorNickname}</strong>
                  <p>
                    {activityText(item.type, item.wishTitle, typeof item.meta.note === "string" ? item.meta.note : undefined)}
                    {item.wishId && (
                      <>
                        {" · "}
                        <Link href={`/boxes/${id}/wishes/${item.wishId}`} style={{ textDecoration: "underline" }}>查看愿望</Link>
                      </>
                    )}
                  </p>
                  <span className="timeline-time">{formatDateTime(item.createdAt)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
