import Link from "next/link";
import { requirePageUser } from "@/lib/server/session";
import { getCompletion } from "@/lib/server/completions";
import { ConfirmPanel } from "@/components/box/confirm-panel";
import { Avatar } from "@/components/ui/avatar";
import { formatDate, formatDateTime } from "@/lib/format";

export const metadata = { title: "完成确认｜WishBox" };

export default async function CompletionPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePageUser();
  const { id } = await params;
  const completion = getCompletion(user.id, id);

  const isSubmitter = completion.submittedBy === user.id;
  const alreadyConfirmed = completion.confirmedByIds.includes(user.id);
  const isRequired = completion.requiredMemberIds.includes(user.id);
  const canConfirm = completion.status === "pending" && isRequired && !alreadyConfirmed;

  return (
    <>
      <Link className="back-link" href={`/boxes/${completion.boxId}/wishes/${completion.wishId}`}>← 返回愿望详情</Link>
      <div className="page-head">
        <div>
          <h1>完成确认</h1>
          <p>{completion.boxName} · {completion.wishTitle}</p>
        </div>
        <span className={`badge ${completion.status === "confirmed" ? "badge-sage" : completion.status === "pending" ? "badge-amber" : "badge-muted"}`}>
          {completion.status === "confirmed" ? "已确认完成" : completion.status === "pending" ? "等待确认" : "已撤回"}
        </span>
      </div>

      <div className="two-col">
        <section className="stack">
          <div className="card card-pad">
            <h2 className="card-title">完成记录</h2>
            <div className="list-row-sub" style={{ marginBottom: 12 }}>
              <span>提交者：{completion.submitterNickname}</span>
              <span>· 完成日期：{formatDate(completion.completedAt)}</span>
              <span>· 提交于 {formatDateTime(completion.createdAt)}</span>
            </div>
            <p style={{ margin: 0, color: "var(--body)", fontSize: 14, lineHeight: 1.9, whiteSpace: "pre-wrap" }}>{completion.description}</p>
            {completion.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="progress-photo" src={completion.photo} alt="完成照片" style={{ marginTop: 16 }} />
            ) : (
              <p className="muted small" style={{ marginTop: 14 }}>这次完成没有附带照片。</p>
            )}
          </div>

          <div className="card card-pad">
            <h2 className="card-title">确认进度</h2>
            <div className="list-stack">
              {completion.members.map((member) => (
                <div className="member-row" key={member.userId}>
                  <Avatar name={member.nickname} size="sm" />
                  <div className="member-info">
                    <strong>{member.nickname}{member.userId === completion.submittedBy ? "（提交者）" : ""}</strong>
                    <span>{member.required ? "需要确认" : "无需确认"}</span>
                  </div>
                  <span className={`badge ${member.confirmed ? "badge-sage" : "badge-amber"}`}>
                    {member.confirmed ? "已确认" : "等待确认"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <aside className="stack">
          <div className="card card-pad">
            <h2 className="card-title">你的操作</h2>
            <ConfirmPanel
              completionId={completion.id}
              status={completion.status}
              canConfirm={canConfirm}
              isSubmitter={isSubmitter}
              memoryCardId={completion.memoryCardId}
            />
          </div>
          <div className="card card-pad">
            <h2 className="card-title">确认规则说明</h2>
            <p className="muted small" style={{ lineHeight: 1.9, margin: 0 }}>
              需要确认的成员集合在提交完成申请时已形成快照。若确认期间有成员退出愿望盒，其确认要求会被自动忽略；提交者可以撤回申请，撤回后愿望回到进行中状态。
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
