import Link from "next/link";
import { requirePageUser } from "@/lib/server/session";
import { getBoxDetail } from "@/lib/server/boxes";
import { ActionButton } from "@/components/app/action-button";
import { Avatar } from "@/components/ui/avatar";
import { formatDate, roleLabel } from "@/lib/format";

export const metadata = { title: "成员管理｜WishBox" };

export default async function MembersPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePageUser();
  const { id } = await params;
  const detail = getBoxDetail(user.id, id);
  const isOwner = detail.role === "owner";
  const isAdmin = detail.role === "admin";

  return (
    <>
      <div className="page-head">
        <div>
          <h1>成员管理</h1>
          <p>当前 {detail.members.length} / {detail.box.memberLimit} 位成员。所有者可以调整角色、移除成员或转移所有权。</p>
        </div>
        <div className="page-actions">
          <Link className="btn btn-outline btn-sm" href={`/boxes/${id}/invitations`}>邀请新成员</Link>
        </div>
      </div>

      <div className="stack">
        {detail.members.map((member) => {
          const showEmail = member.userId === user.id || detail.role !== "member";
          const isSelf = member.userId === user.id;
          return (
            <div className="member-row" key={member.id}>
              <Avatar name={member.nickname} color={member.avatarColor} />
              <div className="member-info">
                <strong>
                  {member.nickname}
                  {isSelf && <span className="muted tiny">（我）</span>}
                </strong>
                <span>
                  {roleLabel(member.role)} · 加入于 {formatDate(member.joinedAt)} · 放入 {member.contribution.wishes} 个愿望 / 完成 {member.contribution.completed} 个
                  {showEmail && member.email ? ` · ${member.email}` : ""}
                </span>
              </div>
              <div className="member-actions">
                <span className={`badge ${member.role === "owner" ? "badge-rose" : member.role === "admin" ? "badge-amber" : "badge-muted"}`}>
                  {roleLabel(member.role)}
                </span>
                {isOwner && member.role !== "owner" && (
                  <>
                    <ActionButton
                      endpoint={`/api/v1/boxes/${id}/members/${member.userId}`}
                      method="PATCH"
                      body={{ role: member.role === "admin" ? "member" : "admin" }}
                      label={member.role === "admin" ? "取消管理员" : "设为管理员"}
                    />
                    <ActionButton
                      endpoint={`/api/v1/boxes/${id}/transfer`}
                      body={{ targetUserId: member.userId }}
                      label="转移所有权"
                      confirmText={`确定把「${detail.box.name}」的所有权转移给 ${member.nickname} 吗？`}
                    />
                    <ActionButton
                      endpoint={`/api/v1/boxes/${id}/members/${member.userId}`}
                      method="DELETE"
                      label="移除"
                      className="btn btn-danger btn-sm"
                      confirmText={`确定把 ${member.nickname} 移出愿望盒吗？`}
                    />
                  </>
                )}
                {isAdmin && !isSelf && member.role === "member" && (
                  <ActionButton
                    endpoint={`/api/v1/boxes/${id}/members/${member.userId}`}
                    method="DELETE"
                    label="移除"
                    className="btn btn-danger btn-sm"
                    confirmText={`确定把 ${member.nickname} 移出愿望盒吗？`}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="card card-pad section-gap">
        <h2 className="card-title">退出或转移</h2>
        <p className="muted small" style={{ lineHeight: 1.9 }}>
          · 所有者需要先把所有权转移给其他成员，才能退出愿望盒。<br />
          · 当最后一位成员退出时，愿望盒会自动归档。<br />
          · 成员退出或被移除后，其历史上放入的愿望、完成记录与纪念卡片仍会保留在盒子里。
        </p>
        <div className="page-actions" style={{ marginTop: 10 }}>
          <ActionButton
            endpoint={`/api/v1/boxes/${id}/leave`}
            label="退出愿望盒"
            className="btn btn-danger btn-sm"
            confirmText="确定要退出这个愿望盒吗？"
            redirectTo="/dashboard"
          />
        </div>
      </div>
    </>
  );
}
