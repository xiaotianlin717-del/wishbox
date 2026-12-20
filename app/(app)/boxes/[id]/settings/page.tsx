import Link from "next/link";
import { requirePageUser } from "@/lib/server/session";
import { getBoxDetail } from "@/lib/server/boxes";
import { BoxSettingsForm } from "@/components/box/box-settings-form";
import { ActionButton } from "@/components/app/action-button";

export const metadata = { title: "愿望盒设置｜WishBox" };

export default async function BoxSettingsPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePageUser();
  const { id } = await params;
  const detail = getBoxDetail(user.id, id);

  if (detail.role === "member") {
    return (
      <>
        <div className="page-head">
          <div>
            <h1>愿望盒设置</h1>
            <p>只有所有者和管理员可以修改愿望盒设置。</p>
          </div>
        </div>
        <div className="alert alert-warn">你的角色是普通成员，暂时无法修改设置。</div>
      </>
    );
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>愿望盒设置</h1>
          <p>调整名称、主题、默认隐私模式和完成确认规则。</p>
        </div>
      </div>

      <div className="two-col">
        <BoxSettingsForm
          box={{
            id: detail.box.id,
            name: detail.box.name,
            description: detail.box.description,
            type: detail.box.type,
            theme: detail.box.theme,
            memberLimit: detail.box.memberLimit,
            defaultVisibility: detail.box.defaultVisibility,
            completionMode: detail.box.completionMode,
            completionCount: detail.box.completionCount,
          }}
        />

        <aside className="stack">
          <div className="card card-pad">
            <h2 className="card-title">归档与成员</h2>
            <p className="muted small" style={{ lineHeight: 1.9 }}>
              归档后的愿望盒仍然可以查看历史愿望、时间轴和纪念卡片，但不能再添加或抽取愿望。
            </p>
            <div className="page-actions" style={{ marginTop: 10 }}>
              {detail.isOwner && (
                <ActionButton
                  endpoint={`/api/v1/boxes/${id}`}
                  method="DELETE"
                  label={detail.box.status === "archived" ? "恢复愿望盒" : "归档愿望盒"}
                  className={detail.box.status === "archived" ? "btn btn-outline btn-sm" : "btn btn-danger btn-sm"}
                  confirmText={detail.box.status === "archived" ? "确定恢复这个愿望盒吗？" : "确定归档这个愿望盒吗？归档后无法继续抽取。"}
                />
              )}
              <Link className="btn btn-outline btn-sm" href={`/boxes/${id}/members`}>成员与所有权</Link>
              <Link className="btn btn-outline btn-sm" href={`/boxes/${id}/invitations`}>邀请管理</Link>
            </div>
          </div>
          <div className="card card-pad">
            <h2 className="card-title">默认隐私模式说明</h2>
            <p className="muted small" style={{ lineHeight: 1.9, margin: 0 }}>
              · 公开模式：所有成员都能看到愿望的标题和描述。<br />
              · 惊喜模式：愿望在抽取前只显示数量，标题、描述、分类、封面与创建者对其他人隐藏；被抽中后自动公开。<br />
              · 修改默认模式只影响之后新建的愿望，不会改变已有愿望的可见性。
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
