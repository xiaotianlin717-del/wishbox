import Link from "next/link";
import { requirePageUser } from "@/lib/server/session";
import { getDashboard } from "@/lib/server/dashboard";
import { Avatar } from "@/components/ui/avatar";
import {
  activityIcon,
  activityText,
  boxEmblemClass,
  boxTypeEmblem,
  boxTypeLabel,
  formatDate,
  formatDateTime,
  wishStatusLabel,
  wishStatusTone,
} from "@/lib/format";

export const metadata = { title: "控制台｜WishBox" };

export default async function DashboardPage() {
  const user = await requirePageUser();
  const data = getDashboard(user.id);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>你好，{user.nickname}</h1>
          <p>把想一起做的事放进盒子，让每一次抽取都成为新的期待。</p>
        </div>
        <div className="page-actions">
          <Link className="btn btn-primary" href="/boxes/new">＋ 创建愿望盒</Link>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card"><div className="stat-value">{data.boxes.length}</div><div className="stat-label">我的愿望盒</div></div>
        <div className="stat-card"><div className="stat-value">{data.activeWishes.length}</div><div className="stat-label">正在完成的愿望</div></div>
        <div className="stat-card"><div className="stat-value">{data.boxes.reduce((sum, box) => sum + box.wishCounts.completed, 0)}</div><div className="stat-label">已完成的愿望</div></div>
        <div className="stat-card"><div className="stat-value">{data.boxes.reduce((sum, box) => sum + box.memoryCount, 0)}</div><div className="stat-label">纪念卡片</div></div>
      </div>

      <section className="section-gap">
        <div className="page-head" style={{ marginBottom: 14 }}>
          <div><h2 className="card-title" style={{ margin: 0 }}>我的愿望盒</h2></div>
        </div>
        {data.boxes.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon" aria-hidden="true">♡</span>
            <h3>还没有愿望盒</h3>
            <p>创建一个专属的小盒子，放进你们的第一个共同愿望，再邀请重要的人一起加入。</p>
            <Link className="btn btn-primary" href="/boxes/new">创建第一个愿望盒</Link>
          </div>
        ) : (
          <div className="box-grid">
            {data.boxes.map((box) => (
              <Link key={box.id} href={`/boxes/${box.id}`} className="box-card">
                <div className="box-card-top">
                  <span className={`box-emblem ${boxEmblemClass(box.type)}`} aria-hidden="true">{boxTypeEmblem(box.type)}</span>
                  <span className="badge badge-muted">{boxTypeLabel(box.type)}</span>
                </div>
                <h3>{box.name}</h3>
                <p>{box.description || "把你们想一起做的事放进来吧。"}</p>
                <div className="box-card-stats">
                  <span><b>{box.wishCounts.pending}</b>待抽取</span>
                  <span><b>{box.wishCounts.active}</b>进行中</span>
                  <span><b>{box.wishCounts.completed}</b>已完成</span>
                  <span><b>{box.memberCount}</b>成员</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <div className="two-col section-gap">
        <section className="stack">
          <div className="card card-pad">
            <h2 className="card-title">正在完成的愿望</h2>
            {data.activeWishes.length === 0 ? (
              <p className="muted small">暂时没有进行中的愿望。去盒子里抽取一张吧 ✦</p>
            ) : (
              <div className="list-stack">
                {data.activeWishes.map((wish) => (
                  <div className="list-row" key={wish.id}>
                    <div className="list-row-main">
                      <span className="list-row-title">{wish.title}</span>
                      <span className="list-row-sub">
                        <span>{wish.boxName}</span>
                        <span className={`badge ${wishStatusTone(wish.status)}`}>{wishStatusLabel(wish.status)}</span>
                      </span>
                    </div>
                    <div className="list-row-actions">
                      <Link className="btn btn-outline btn-sm" href={`/boxes/${wish.boxId}/wishes/${wish.id}`}>查看</Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card card-pad">
            <h2 className="card-title">最近完成的愿望</h2>
            {data.recentCompleted.length === 0 ? (
              <p className="muted small">完成的愿望会出现在这里，并变成值得收藏的回忆。</p>
            ) : (
              <div className="list-stack">
                {data.recentCompleted.map((wish) => (
                  <div className="list-row" key={wish.id}>
                    <div className="list-row-main">
                      <span className="list-row-title">{wish.title}</span>
                      <span className="list-row-sub">
                        <span>{wish.boxName}</span>
                        <span>{formatDate(wish.updatedAt)}</span>
                      </span>
                    </div>
                    <span className="badge badge-sage">已完成</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="stack">
          <div className="card card-pad">
            <h2 className="card-title">最近生成的纪念卡片</h2>
            {data.recentMemories.length === 0 ? (
              <p className="muted small">完成愿望后，会自动生成一张可以收藏和分享的纪念卡片。</p>
            ) : (
              <div className="list-stack">
                {data.recentMemories.map((memory) => (
                  <Link key={memory.id} href={`/memories/${memory.id}`} className="list-row">
                    <Avatar name={memory.title} color="#d9a08f" size="sm" />
                    <div className="list-row-main">
                      <span className="list-row-title">{memory.title}</span>
                      <span className="list-row-sub"><span>{memory.boxName}</span><span>{formatDate(memory.date)}</span></span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="card card-pad">
            <h2 className="card-title">最近互动</h2>
            {data.recentActivity.length === 0 ? (
              <p className="muted small">还没有互动记录。</p>
            ) : (
              <div className="timeline">
                {data.recentActivity.map((item) => (
                  <div className="timeline-item" key={item.id}>
                    <span className="timeline-dot" aria-hidden="true">{activityIcon(item.type)}</span>
                    <div className="timeline-body">
                      <strong>{item.actorNickname}</strong>
                      <p>{activityText(item.type, item.wishTitle)} · {item.boxName}</p>
                      <span className="timeline-time">{formatDateTime(item.createdAt)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
