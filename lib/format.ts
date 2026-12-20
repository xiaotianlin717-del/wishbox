export function formatMoney(cents: number): string {
  return `¥${(cents / 100).toFixed(2)}`;
}

export function formatDate(value: string): string {
  if (!value) return "";
  const date = value.length <= 10 ? new Date(`${value}T00:00:00`) : new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return `${formatDate(value)} ${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export function wishStatusLabel(status: string): string {
  const map: Record<string, string> = {
    pending: "待抽取",
    selected: "已抽取",
    in_progress: "进行中",
    awaiting_confirmation: "待确认",
    completed: "已完成",
    skipped: "已跳过",
    archived: "已归档",
  };
  return map[status] ?? status;
}

export function wishStatusTone(status: string): string {
  if (status === "completed" || status === "archived") return "badge-sage";
  if (status === "awaiting_confirmation") return "badge-amber";
  if (status === "selected" || status === "in_progress") return "badge-rose";
  if (status === "pending") return "badge-sky";
  return "badge-muted";
}

export function boxTypeLabel(type: string): string {
  return type === "couple" ? "情侣愿望盒" : type === "friends" ? "友情愿望盒" : "家庭愿望盒";
}

export function boxTypeEmblem(type: string): string {
  return type === "couple" ? "♡" : type === "friends" ? "✿" : "⌂";
}

export function boxEmblemClass(type: string): string {
  return type === "couple" ? "" : type === "friends" ? "box-emblem-friends" : "box-emblem-family";
}

export function roleLabel(role: string): string {
  return role === "owner" ? "所有者" : role === "admin" ? "管理员" : "成员";
}

export function visibilityLabel(visibility: string): string {
  return visibility === "surprise" ? "惊喜模式" : "公开模式";
}

export function orderStatusLabel(status: string): string {
  const map: Record<string, string> = { pending: "待支付", paid: "已支付", refunded: "已退款", cancelled: "已取消" };
  return map[status] ?? status;
}

export function activityIcon(type: string): string {
  if (type.startsWith("box.")) return "♡";
  if (type === "member.joined") return "＋";
  if (type === "member.left" || type === "member.removed") return "－";
  if (type === "wish.created") return "✎";
  if (type === "wish.selected") return "✦";
  if (type === "wish.started") return "▷";
  if (type === "wish.completed") return "✓";
  if (type === "wish.skipped") return "↷";
  if (type === "memory.created") return "❀";
  if (type === "completion.requested") return "◷";
  if (type === "completion.confirmed") return "✓";
  if (type === "comment.created") return "✉";
  return "·";
}

export function activityText(type: string, wishTitle?: string | null, extra?: string): string {
  const target = wishTitle ? `「${wishTitle}」` : "";
  switch (type) {
    case "box.created":
      return "创建了这个愿望盒";
    case "box.updated":
      return "更新了愿望盒设置";
    case "member.joined":
      return "加入了愿望盒";
    case "member.left":
      return "退出了愿望盒";
    case "member.removed":
      return "被移出了愿望盒";
    case "member.role_updated":
      return "调整了成员角色";
    case "member.ownership_transferred":
      return "转移了所有权";
    case "wish.created":
      return `放入了一个新愿望${target}`;
    case "wish.updated":
      return `更新了愿望${target}`;
    case "wish.deleted":
      return "删除了一个愿望";
    case "wish.selected":
      return `抽到了愿望${target}`;
    case "wish.started":
      return `开始完成愿望${target}`;
    case "wish.skipped":
      return `暂时跳过了愿望${target}`;
    case "wish.completed":
      return `完成了愿望${target}`;
    case "wish.archived":
      return `归档了愿望${target}`;
    case "completion.requested":
      return `提交了${target}的完成记录`;
    case "completion.confirmed":
      return `确认了${target}的完成`;
    case "completion.withdrawn":
      return "撤回了完成申请";
    case "memory.created":
      return "生成了一张纪念卡片";
    case "comment.created":
      return `在${target}下留了言`;
    default:
      return extra ?? type;
  }
}
