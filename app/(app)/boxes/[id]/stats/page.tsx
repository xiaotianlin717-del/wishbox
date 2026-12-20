import { requirePageUser } from "@/lib/server/session";
import { getBoxStatistics } from "@/lib/server/stats";
import { Avatar } from "@/components/ui/avatar";

export const metadata = { title: "数据统计｜WishBox" };

export default async function StatsPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePageUser();
  const { id } = await params;
  const stats = getBoxStatistics(user.id, id);

  const maxTrend = Math.max(1, ...stats.completionTrend.map((item) => item.count));
  const maxCategory = Math.max(1, ...stats.categoryDistribution.map((item) => item.count));
  const maxContribution = Math.max(
    1,
    ...stats.memberContribution.map((item) => Math.max(item.created, item.completed)),
  );

  return (
    <>
      <div className="page-head">
        <div>
          <h1>愿望盒统计</h1>
          <p>回顾一起走过的记录。惊喜愿望在抽取前不会进入你的分类统计，避免被推断。</p>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card"><div className="stat-value">{stats.totalWishes}</div><div className="stat-label">愿望总数</div></div>
        <div className="stat-card"><div className="stat-value">{stats.completed}</div><div className="stat-label">已完成愿望</div></div>
        <div className="stat-card"><div className="stat-value">{stats.pending}</div><div className="stat-label">待抽取</div></div>
        <div className="stat-card"><div className="stat-value">{stats.inProgress}</div><div className="stat-label">进行中 / 待确认</div></div>
        <div className="stat-card"><div className="stat-value">{stats.memoryCount}</div><div className="stat-label">纪念卡片</div></div>
        <div className="stat-card"><div className="stat-value">{stats.sharedDays}</div><div className="stat-label">共同完成的天数</div></div>
      </div>

      {stats.surprisePending > 0 && (
        <div className="alert alert-info section-gap">
          当前还有 {stats.surprisePending} 个处于惊喜模式、尚未被抽取的愿望。它们不计入分类分布，抽取成功后才会纳入统计。
        </div>
      )}

      <div className="two-col section-gap">
        <div className="card card-pad">
          <h2 className="card-title">近 6 个月完成趋势</h2>
          <div className="bar-chart" role="img" aria-label="近 6 个月完成趋势柱状图">
            {stats.completionTrend.map((item) => (
              <div className="bar-col" key={item.month}>
                <span className="tiny muted">{item.count}</span>
                <div className="bar-fill" style={{ height: `${Math.max(4, (item.count / maxTrend) * 100)}%` }} />
                <span className="bar-label">{item.month.slice(2)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card card-pad">
          <h2 className="card-title">分类分布（对当前用户可见）</h2>
          {stats.categoryDistribution.length === 0 ? (
            <p className="muted small">还没有可以统计的分类数据。</p>
          ) : (
            stats.categoryDistribution.map((item) => (
              <div className="progress-row" key={item.category}>
                <span className="progress-name">{item.category}</span>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${(item.count / maxCategory) * 100}%` }} />
                </div>
                <span className="progress-count">{item.count}</span>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="card card-pad section-gap">
        <h2 className="card-title">成员贡献</h2>
        <div className="list-stack">
          {stats.memberContribution.map((member) => (
            <div className="member-row" key={member.userId}>
              <Avatar name={member.nickname} color={member.avatarColor} size="sm" />
              <div className="member-info">
                <strong>{member.nickname}</strong>
                <span>放入 {member.created} 个愿望 · 完成 {member.completed} 个</span>
              </div>
              <div className="progress-track" style={{ maxWidth: 180 }}>
                <div
                  className="progress-fill"
                  style={{ width: `${(Math.max(member.created, member.completed) / maxContribution) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
