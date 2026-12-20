import Link from "next/link";
import { requirePageUser } from "@/lib/server/session";
import { getPreferences } from "@/lib/server/auth";
import { listEntitlements } from "@/lib/server/commerce";
import { ProfileForm, PasswordForm, PreferencesForm } from "@/components/app/settings-forms";
import { ActionButton } from "@/components/app/action-button";

export const metadata = { title: "账号设置｜WishBox" };

export default async function SettingsPage() {
  const user = await requirePageUser();
  const preferences = getPreferences(user.id);
  const entitlements = listEntitlements(user.id);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>账号设置</h1>
          <p>管理你的资料、密码、通知偏好与数据。</p>
        </div>
      </div>

      <div className="two-col">
        <section className="stack">
          <ProfileForm initialNickname={user.nickname} email={user.email} emailVerified={user.emailVerified} />
          <PasswordForm />
        </section>

        <aside className="stack">
          <PreferencesForm initial={preferences} />

          <div className="card card-pad">
            <h2 className="card-title">已购权益</h2>
            {entitlements.length === 0 ? (
              <p className="muted small">还没有购买任何主题或纪念权益。<Link href="/shop" className="auth-link"> 去主题商店看看</Link></p>
            ) : (
              <div className="list-stack">
                {entitlements.map((item) => (
                  <div className="list-row" key={item.productId} style={{ padding: "10px 12px" }}>
                    <div className="list-row-main">
                      <span className="list-row-title">{item.productName}</span>
                      <span className="list-row-sub"><span>获得于 {new Date(item.grantedAt).toLocaleDateString("zh-CN")}</span></span>
                    </div>
                    <span className="badge badge-sage">已拥有</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card card-pad">
            <h2 className="card-title">我的数据</h2>
            <p className="muted small" style={{ lineHeight: 1.9 }}>
              导出的 JSON 文件包含你的资料、偏好、所在愿望盒、创建的愿望、留言、完成记录、纪念卡片、通知与订单。
            </p>
            <div className="page-actions" style={{ marginTop: 10 }}>
              <a className="btn btn-outline btn-sm" href="/api/v1/me/export">导出我的数据（JSON）</a>
              <ActionButton
                endpoint="/api/v1/me/delete"
                label="提交删除账号申请"
                className="btn btn-danger btn-sm"
                confirmText="删除账号与数据不可恢复。确定要提交删除申请吗？"
              />
            </div>
            <p className="tiny muted" style={{ marginTop: 10, lineHeight: 1.7 }}>
              本地原型中删除申请会被记录并等待人工核验处理；生产环境需接入异步删除与备份恢复流程。
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
