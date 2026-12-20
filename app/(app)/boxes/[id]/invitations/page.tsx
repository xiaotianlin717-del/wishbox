import { requirePageUser } from "@/lib/server/session";
import { getBoxDetail } from "@/lib/server/boxes";
import { listInvitations } from "@/lib/server/invitations";
import { InvitationManager } from "@/components/box/invitation-manager";

export const metadata = { title: "邀请管理｜WishBox" };

export default async function InvitationsPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePageUser();
  const { id } = await params;
  const detail = getBoxDetail(user.id, id);

  if (detail.role === "member") {
    return (
      <>
        <div className="page-head">
          <div>
            <h1>邀请管理</h1>
            <p>只有所有者和管理员可以查看与管理邀请。</p>
          </div>
        </div>
        <div className="alert alert-warn">你的角色是普通成员，暂时无法创建或撤销邀请。可以联系愿望盒的所有者或管理员发送邀请。</div>
      </>
    );
  }

  const invitations = listInvitations(user.id, id);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>邀请管理</h1>
          <p>生成邀请链接或二维码，邀请重要的人加入「{detail.box.name}」。</p>
        </div>
      </div>
      <InvitationManager
        boxId={id}
        initialInvitations={invitations}
        memberLimit={detail.box.memberLimit}
        memberCount={detail.members.length}
      />
    </>
  );
}
