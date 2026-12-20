import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/server/session";
import { getBoxDetail } from "@/lib/server/boxes";
import { getWishDetail } from "@/lib/server/wishes";
import { listComments } from "@/lib/server/comments";
import { getLatestCompletionForWish } from "@/lib/server/completions";
import { listCategories } from "@/lib/server/categories";
import { ActionButton } from "@/components/app/action-button";
import { CommentThread } from "@/components/box/comment-thread";
import { WishEditForm } from "@/components/box/wish-edit-form";
import { formatDate, visibilityLabel, wishStatusLabel, wishStatusTone } from "@/lib/format";

export const metadata = { title: "愿望详情｜WishBox" };

export default async function WishDetailPage({
  params,
}: {
  params: Promise<{ id: string; wishId: string }>;
}) {
  const user = await requirePageUser();
  const { id, wishId } = await params;
  const wish = getWishDetail(user.id, wishId);
  if (wish.boxId !== id) notFound();
  const detail = getBoxDetail(user.id, id);
  const categories = listCategories(user.id, id);
  const commentList = listComments(user.id, wishId);
  const latestCompletion = getLatestCompletionForWish(user.id, wishId);

  const canEdit =
    !wish.hidden &&
    (wish.createdBy === user.id || detail.role !== "member") &&
    !["completed", "archived"].includes(wish.status);
  const canDelete =
    !wish.hidden && (wish.createdBy === user.id || detail.role !== "member") && ["pending", "skipped"].includes(wish.status);

  return (
    <>
      <Link className="back-link" href={`/boxes/${id}`}>← 返回愿望盒</Link>

      <div className="two-col">
        <section className="stack">
          <div className="card card-pad">
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "flex-start" }}>
              <div>
                <h1 style={{ margin: "0 0 8px", fontFamily: "var(--serif)", fontSize: 27, fontWeight: 500 }}>{wish.title}</h1>
                <div className="list-row-sub">
                  <span>由 {wish.creatorNickname} 添加</span>
                  {!wish.hidden && wish.category && <span>· {wish.category}</span>}
                  <span>· {formatDate(wish.createdAt)}</span>
                  <span className={`badge ${wishStatusTone(wish.status)}`}>{wishStatusLabel(wish.status)}</span>
                  <span className="badge badge-muted">{visibilityLabel(wish.visibility)}</span>
                </div>
              </div>
              {!wish.hidden && (
                <ActionButton
                  endpoint={`/api/v1/wishes/${wish.id}/favorite`}
                  label={wish.favorited ? `♥ 已收藏 ${wish.favoriteCount}` : `♡ 收藏 ${wish.favoriteCount}`}
                  ariaPressed={wish.favorited}
                  className="btn btn-outline btn-sm"
                />
              )}
            </div>

            {!wish.hidden && wish.description && (
              <p style={{ marginTop: 16, color: "var(--body)", fontSize: 13, lineHeight: 1.9, whiteSpace: "pre-wrap" }}>{wish.description}</p>
            )}
            {!wish.hidden && <p className="tiny muted" style={{ marginTop: 12 }}>优先级：{"♥".repeat(wish.priority)}{"♡".repeat(5 - wish.priority)}（优先级仅用于展示，不影响抽取概率）</p>}

            {wish.hidden && (
              <div className="alert alert-info" style={{ marginTop: 16 }}>
                这是一份惊喜愿望，在抽取前内容会保持隐藏。去抽取页试试手气，抽到后就能看到它的内容啦。
              </div>
            )}

            <hr className="divider" />

            <div className="page-actions">
              {wish.status === "selected" && (
                <>
                  <ActionButton endpoint={`/api/v1/wishes/${wish.id}/start`} label="▷ 开始完成" className="btn btn-primary btn-sm" />
                  <ActionButton endpoint={`/api/v1/wishes/${wish.id}/skip`} label="暂时跳过" className="btn btn-outline btn-sm" confirmText="确定要跳过这个愿望吗？抽取历史会保留。" />
                </>
              )}
              {wish.status === "in_progress" && (
                <>
                  <Link className="btn btn-primary btn-sm" href={`/boxes/${id}/wishes/${wish.id}/complete`}>✓ 完成并提交</Link>
                  <ActionButton endpoint={`/api/v1/wishes/${wish.id}/skip`} label="暂时跳过" className="btn btn-outline btn-sm" confirmText="确定要跳过这个愿望吗？抽取历史会保留。" />
                </>
              )}
              {wish.status === "awaiting_confirmation" && latestCompletion && (
                <Link className="btn btn-primary btn-sm" href={`/completions/${latestCompletion.id}`}>查看完成申请并确认</Link>
              )}
              {(wish.status === "completed" || wish.status === "archived") && latestCompletion?.memoryCardId && (
                <Link className="btn btn-primary btn-sm" href={`/memories/${latestCompletion.memoryCardId}`}>❀ 查看纪念卡片</Link>
              )}
              {wish.status === "completed" && (
                <ActionButton endpoint={`/api/v1/wishes/${wish.id}/archive`} label="归档" className="btn btn-outline btn-sm" confirmText="归档后愿望会移入历史记录。" />
              )}
              {canDelete && (
                <ActionButton endpoint={`/api/v1/wishes/${wish.id}`} method="DELETE" label="删除愿望" className="btn btn-danger btn-sm" confirmText="删除后无法恢复，确定删除吗？" redirectTo={`/boxes/${id}`} />
              )}
            </div>
          </div>

          {latestCompletion && !wish.hidden && (
            <div className="card card-pad">
              <h2 className="card-title">最近一次完成记录</h2>
              <div className="list-row-sub" style={{ marginBottom: 8 }}>
                <span>提交者：{latestCompletion.submitterNickname}</span>
                <span>· 完成日期：{formatDate(latestCompletion.completedAt)}</span>
                <span className={`badge ${latestCompletion.status === "confirmed" ? "badge-sage" : latestCompletion.status === "pending" ? "badge-amber" : "badge-muted"}`}>
                  {latestCompletion.status === "confirmed" ? "已确认" : latestCompletion.status === "pending" ? "待确认" : "已撤回"}
                </span>
              </div>
              <p className="small" style={{ color: "var(--body)", lineHeight: 1.8 }}>{latestCompletion.description}</p>
              {latestCompletion.photo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="progress-photo" src={latestCompletion.photo} alt="完成照片" />
              )}
              <div className="page-actions" style={{ marginTop: 12 }}>
                <Link className="btn btn-outline btn-sm" href={`/completions/${latestCompletion.id}`}>查看确认详情</Link>
              </div>
            </div>
          )}

          {!wish.hidden && <CommentThread wishId={wish.id} initialComments={commentList} />}
        </section>

        <aside className="stack">
          {canEdit && (
            <WishEditForm
              wishId={wish.id}
              initial={{
                title: wish.title,
                description: wish.description,
                category: wish.category || (categories[0]?.name ?? "生活"),
                priority: wish.priority,
                visibility: wish.visibility,
              }}
              categories={categories.map((cat) => ({ name: cat.name, icon: cat.icon }))}
            />
          )}
          <div className="card card-pad">
            <h2 className="card-title">小提醒</h2>
            <p className="muted small" style={{ lineHeight: 1.9, margin: 0 }}>
              {wish.status === "pending" && "这个愿望还在等待被抽取，会在下一次随机抽取中拥有相等的机会。"}
              {wish.status === "selected" && "它被抽到了！如果现在方便，就点「开始完成」；不方便也可以跳过。"}
              {wish.status === "in_progress" && "正在完成中。完成后上传照片和一句话，提交给成员确认即可生成纪念卡片。"}
              {wish.status === "awaiting_confirmation" && "已提交完成申请，等待成员确认后就会自动生成纪念卡片。"}
              {wish.status === "completed" && "愿望已经完成并生成了纪念卡片，可以随时回去看看。"}
              {wish.status === "skipped" && "这个愿望已被跳过，抽取历史会保留。"}
              {wish.status === "archived" && "这个愿望已归档，作为共同历史的一部分被珍藏。"}
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
