import Link from "next/link";
import { requirePageUser } from "@/lib/server/session";
import { listNotifications } from "@/lib/server/notifications";
import { ActionButton } from "@/components/app/action-button";
import { formatDateTime } from "@/lib/format";

export const metadata = { title: "通知中心｜WishBox" };

export default async function NotificationsPage() {
  const user = await requirePageUser();
  const notifications = listNotifications(user.id);
  const unread = notifications.filter((item) => !item.read).length;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>通知中心</h1>
          <p>邀请、抽取、完成确认与纪念卡片相关的提醒都会出现在这里。{unread > 0 ? `有 ${unread} 条未读通知。` : "全部通知都已读。"}</p>
        </div>
        <div className="page-actions">
          {unread > 0 && (
            <ActionButton endpoint="/api/v1/me/notifications" label="全部标为已读" className="btn btn-outline btn-sm" />
          )}
        </div>
      </div>

      {notifications.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon" aria-hidden="true">✉</span>
          <h3>暂时没有通知</h3>
          <p>当你加入愿望盒、抽到愿望、收到完成确认或生成纪念卡片时，会在这里提醒你。</p>
        </div>
      ) : (
        <div className="list-stack">
          {notifications.map((item) => (
            <div className="list-row" key={item.id} style={{ background: item.read ? undefined : "#fff8f1" }}>
              <div className="list-row-main">
                <span className="list-row-title">
                  {!item.read && <span className="notice-dot" style={{ marginRight: 6 }}>新</span>}
                  {item.title}
                </span>
                <span className="list-row-sub">
                  <span>{item.body}</span>
                </span>
                <span className="tiny muted">{formatDateTime(item.createdAt)}</span>
              </div>
              <div className="list-row-actions">
                {item.link && <Link className="btn btn-outline btn-sm" href={item.link}>查看</Link>}
                {!item.read && (
                  <ActionButton endpoint={`/api/v1/me/notifications/${item.id}`} method="PATCH" label="标为已读" className="btn btn-ghost btn-sm" />
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
