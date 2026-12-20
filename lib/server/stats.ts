import { getDb, type Db } from "./db.ts";
import { getBox, requireMember } from "./permissions.ts";
import { isWishRevealedTo } from "./privacy.ts";

export interface BoxStatistics {
  totalWishes: number;
  pending: number;
  inProgress: number;
  completed: number;
  skipped: number;
  surprisePending: number;
  memoryCount: number;
  sharedDays: number;
  completionTrend: { month: string; count: number }[];
  memberContribution: { userId: string; nickname: string; avatarColor: string; created: number; completed: number }[];
  categoryDistribution: { category: string; count: number }[];
}

function monthKey(iso: string): string {
  return iso.slice(0, 7);
}

export function getBoxStatistics(userId: string, boxId: string): BoxStatistics {
  const db: Db = getDb();
  requireMember(db, boxId, userId);
  getBox(db, boxId);

  const wishes = db.wishes.filter((wish) => wish.boxId === boxId);
  const revealedForViewer = wishes.filter((wish) => isWishRevealedTo(wish, userId));

  const pending = wishes.filter((wish) => wish.status === "pending").length;
  const inProgress = wishes.filter((wish) =>
    ["selected", "in_progress", "awaiting_confirmation"].includes(wish.status),
  ).length;
  const completed = wishes.filter((wish) => wish.status === "completed" || wish.status === "archived").length;
  const skipped = wishes.filter((wish) => wish.status === "skipped").length;
  const surprisePending = wishes.filter(
    (wish) => wish.visibility === "surprise" && wish.status === "pending" && wish.createdBy !== userId,
  ).length;

  // 近 6 个月完成趋势
  const now = new Date();
  const trend: { month: string; count: number }[] = [];
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    trend.push({ month: `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`, count: 0 });
  }
  const completedWishes = wishes.filter((wish) => wish.status === "completed" || wish.status === "archived");
  for (const wish of completedWishes) {
    const completion = db.completions.find((item) => item.wishId === wish.id && item.status === "confirmed");
    const key = monthKey(completion?.completedAt ?? wish.updatedAt);
    const slot = trend.find((item) => item.month === key);
    if (slot) slot.count += 1;
  }

  // 成员贡献
  const members = db.members.filter((member) => member.boxId === boxId);
  const memberContribution = members.map((member) => {
    const user = db.users.find((item) => item.id === member.userId);
    const created = db.wishes.filter((wish) => wish.boxId === boxId && wish.createdBy === member.userId);
    return {
      userId: member.userId,
      nickname: user?.nickname ?? "成员",
      avatarColor: user?.avatarColor ?? "#c97878",
      created: created.length,
      completed: created.filter((wish) => wish.status === "completed" || wish.status === "archived").length,
    };
  });

  // 分类分布（只统计对当前用户可见的愿望，避免通过统计推断惊喜）
  const categoryMap = new Map<string, number>();
  for (const wish of revealedForViewer) {
    if (!wish.category) continue;
    categoryMap.set(wish.category, (categoryMap.get(wish.category) ?? 0) + 1);
  }
  const categoryDistribution = Array.from(categoryMap.entries())
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);

  // 共同完成的天数（不同完成日期数）
  const completedDates = new Set<string>();
  for (const wish of completedWishes) {
    const completion = db.completions.find((item) => item.wishId === wish.id && item.status === "confirmed");
    if (completion) completedDates.add(completion.completedAt);
  }

  return {
    totalWishes: wishes.length,
    pending,
    inProgress,
    completed,
    skipped,
    surprisePending,
    memoryCount: db.memoryCards.filter((card) => card.boxId === boxId).length,
    sharedDays: completedDates.size,
    completionTrend: trend,
    memberContribution,
    categoryDistribution,
  };
}
