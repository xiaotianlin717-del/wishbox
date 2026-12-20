import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/server/session";
import { getBoxDetail } from "@/lib/server/boxes";
import { getWishDetail } from "@/lib/server/wishes";
import { CompletionForm } from "@/components/box/completion-form";
import { wishStatusLabel } from "@/lib/format";

export const metadata = { title: "提交完成｜WishBox" };

export default async function CompleteWishPage({
  params,
}: {
  params: Promise<{ id: string; wishId: string }>;
}) {
  const user = await requirePageUser();
  const { id, wishId } = await params;
  const wish = getWishDetail(user.id, wishId);
  if (wish.boxId !== id) notFound();
  const detail = getBoxDetail(user.id, id);

  const ruleHint =
    detail.box.completionMode === "creator"
      ? "确认规则：由该愿望的创建者确认（若创建者已离开，则由其他成员确认）。"
      : detail.box.completionMode === "count"
        ? `确认规则：提交者视为已确认，还需 ${Math.max(0, (detail.box.completionCount ?? 1) - 1)} 位成员确认。`
        : "确认规则：需要所有其他成员确认，提交者提交即视为已确认。";

  return (
    <>
      <Link className="back-link" href={`/boxes/${id}/wishes/${wishId}`}>← 返回愿望详情</Link>
      <div className="page-head">
        <div>
          <h1>完成这个愿望</h1>
          <p>记录下这次共同完成的瞬间，确认通过后会变成一张纪念卡片。</p>
        </div>
      </div>

      {wish.status !== "in_progress" ? (
        <div className="alert alert-warn">
          当前愿望状态为「{wishStatusLabel(wish.status)}」，只有进行中的愿望可以提交完成记录。
          <div style={{ marginTop: 10 }}>
            <Link className="btn btn-outline btn-sm" href={`/boxes/${id}/wishes/${wishId}`}>返回愿望详情</Link>
          </div>
        </div>
      ) : (
        <div style={{ maxWidth: 720 }}>
          <CompletionForm wishId={wish.id} wishTitle={wish.title} ruleHint={ruleHint} />
        </div>
      )}
    </>
  );
}
