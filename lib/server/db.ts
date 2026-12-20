import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

/**
 * WishBox 本地持久层。
 *
 * 交付环境缺少 Supabase/PostgreSQL 授权，因此这里实现一个与生产同构的
 * "关系型内存表 + 原子落盘" 存储：所有写操作通过 `withTx` 在同步事务内完成，
 * 保证 Node 单线程下不会被其他请求交错，等价于串行化隔离。生产环境的
 * 等价实现见 supabase/migrations/*.sql（PostgreSQL + RLS + RPC）。
 */

export type Visibility = "public" | "surprise";
export type WishStatus =
  | "pending"
  | "selected"
  | "in_progress"
  | "awaiting_confirmation"
  | "completed"
  | "skipped"
  | "archived";
export type BoxType = "couple" | "friends" | "family";
export type MemberRole = "owner" | "admin" | "member";
export type CompletionMode = "all" | "creator" | "count";
export type OrderStatus = "pending" | "paid" | "refunded" | "cancelled";

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  nickname: string;
  avatarColor: string;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface Session {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  createdAt: string;
}

export interface EmailToken {
  id: string;
  userId: string;
  tokenHash: string;
  type: "verify" | "reset";
  expiresAt: string;
  usedAt: string | null;
}

export interface WishBox {
  id: string;
  name: string;
  description: string;
  cover: string;
  type: BoxType;
  theme: string;
  memberLimit: number;
  defaultVisibility: Visibility;
  completionMode: CompletionMode;
  completionCount: number | null;
  ownerId: string;
  status: "active" | "archived";
  createdAt: string;
  updatedAt: string;
}

export interface Member {
  id: string;
  boxId: string;
  userId: string;
  role: MemberRole;
  joinedAt: string;
}

export interface Invitation {
  id: string;
  boxId: string;
  createdBy: string;
  tokenHash: string;
  tokenPreview: string;
  role: MemberRole;
  expiresAt: string;
  maxUses: number;
  uses: number;
  revokedAt: string | null;
  createdAt: string;
}

export interface Category {
  id: string;
  boxId: string | null;
  name: string;
  icon: string;
}

export interface Wish {
  id: string;
  boxId: string;
  createdBy: string;
  title: string;
  description: string;
  category: string;
  cover: string;
  priority: number;
  visibility: Visibility;
  status: WishStatus;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}

export interface Favorite {
  id: string;
  wishId: string;
  userId: string;
  createdAt: string;
}

export interface Draw {
  id: string;
  boxId: string;
  wishId: string;
  drawnBy: string;
  idempotencyKey: string;
  round: number;
  createdAt: string;
}

export interface Completion {
  id: string;
  wishId: string;
  boxId: string;
  submittedBy: string;
  description: string;
  photo: string;
  completedAt: string;
  requiredMemberIds: string[];
  status: "pending" | "confirmed" | "withdrawn";
  createdAt: string;
  updatedAt: string;
}

export interface Confirmation {
  id: string;
  completionId: string;
  userId: string;
  createdAt: string;
}

export interface Comment {
  id: string;
  wishId: string;
  userId: string;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface Activity {
  id: string;
  boxId: string;
  type: string;
  actorId: string;
  wishId: string | null;
  meta: Record<string, unknown>;
  createdAt: string;
}

export interface MemoryCard {
  id: string;
  boxId: string;
  wishId: string;
  completionId: string;
  theme: string;
  title: string;
  description: string;
  date: string;
  participantIds: string[];
  photo: string;
  createdAt: string;
}

export interface ShareLink {
  id: string;
  cardId: string;
  tokenHash: string;
  expiresAt: string;
  revokedAt: string | null;
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  boxId: string | null;
  type: string;
  title: string;
  body: string;
  link: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface Preferences {
  userId: string;
  emailNotifications: boolean;
  pushNotifications: boolean;
  marketing: boolean;
  theme: string;
  surpriseDefault: boolean;
}

export interface Product {
  id: string;
  name: string;
  priceCents: number;
  description: string;
  features: string[];
  kind: "theme" | "memory" | "multi";
}

export interface Order {
  id: string;
  userId: string;
  productId: string;
  amountCents: number;
  status: OrderStatus;
  provider: "mock";
  idempotencyKey: string;
  createdAt: string;
  paidAt: string | null;
}

export interface PaymentEvent {
  id: string;
  orderId: string;
  type: string;
  payload: Record<string, unknown>;
  createdAt: string;
}

export interface Entitlement {
  id: string;
  userId: string;
  productId: string;
  orderId: string;
  grantedAt: string;
}

export interface AuditLog {
  id: string;
  actorId: string | null;
  action: string;
  target: string;
  meta: Record<string, unknown>;
  createdAt: string;
}

export interface DeletionRequest {
  id: string;
  userId: string;
  status: "pending" | "processed" | "cancelled";
  requestedAt: string;
  processedAt: string | null;
  note: string;
}

export interface Feedback {
  id: string;
  userId: string | null;
  body: string;
  contact: string;
  createdAt: string;
}

export interface Db {
  users: User[];
  sessions: Session[];
  emailTokens: EmailToken[];
  wishBoxes: WishBox[];
  members: Member[];
  invitations: Invitation[];
  categories: Category[];
  wishes: Wish[];
  favorites: Favorite[];
  draws: Draw[];
  completions: Completion[];
  confirmations: Confirmation[];
  comments: Comment[];
  activities: Activity[];
  memoryCards: MemoryCard[];
  shareLinks: ShareLink[];
  notifications: Notification[];
  preferences: Preferences[];
  products: Product[];
  orders: Order[];
  paymentEvents: PaymentEvent[];
  entitlements: Entitlement[];
  auditLogs: AuditLog[];
  deletionRequests: DeletionRequest[];
  feedback: Feedback[];
}

export const DEFAULT_CATEGORY_NAMES = [
  "旅行",
  "美食",
  "运动",
  "娱乐",
  "学习",
  "生活",
  "挑战",
  "特别纪念",
] as const;

export function newId(): string {
  return crypto.randomUUID();
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function isoPlusDays(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

function seedCategories(): Category[] {
  return DEFAULT_CATEGORY_NAMES.map((name, index) => ({
    id: `cat-${index + 1}`,
    boxId: null,
    name,
    icon: ["✈", "🍜", "🏃", "🎬", "📚", "🌿", "⚡", "✳"][index] ?? "✳",
  }));
}

function seedProducts(): Product[] {
  return [
    {
      id: "theme-heart",
      name: "心动主题包",
      priceCents: 690,
      description: "解锁原创情侣纪念主题，让每一次抽取都更有心动质感。",
      features: ["4 款情侣专属纪念卡主题", "抽取动画主题皮肤", "永久保留在已购权益"],
      kind: "theme",
    },
    {
      id: "memory-premium",
      name: "高级纪念包",
      priceCents: 990,
      description: "更精致的纪念卡片排版与高清导出，收藏每一段共同回忆。",
      features: ["高级纪念卡排版", "手机壁纸尺寸导出", "无水印高清 PNG"],
      kind: "memory",
    },
    {
      id: "multi-memory",
      name: "多人纪念包",
      priceCents: 1990,
      description: "为友情盒与家庭盒解锁多人纪念卡与高级回忆功能。",
      features: ["多人纪念卡模板", "家庭 / 友情专属主题", "成员贡献纪念页"],
      kind: "multi",
    },
  ];
}

export function emptyDb(): Db {
  return {
    users: [],
    sessions: [],
    emailTokens: [],
    wishBoxes: [],
    members: [],
    invitations: [],
    categories: seedCategories(),
    wishes: [],
    favorites: [],
    draws: [],
    completions: [],
    confirmations: [],
    comments: [],
    activities: [],
    memoryCards: [],
    shareLinks: [],
    notifications: [],
    preferences: [],
    products: seedProducts(),
    orders: [],
    paymentEvents: [],
    entitlements: [],
    auditLogs: [],
    deletionRequests: [],
    feedback: [],
  };
}

type GlobalShape = {
  __wishboxDb?: Db;
  __wishboxDbPath?: string;
};

const globalStore = globalThis as unknown as GlobalShape;

function resolveDbPath(): string {
  return process.env.WISHBOX_DB_PATH ?? path.join(process.cwd(), ".data", "db.json");
}

function ensureLoaded(): Db {
  const dbPath = resolveDbPath();
  if (globalStore.__wishboxDb && globalStore.__wishboxDbPath === dbPath) {
    return globalStore.__wishboxDb;
  }

  let db: Db;
  try {
    const raw = fs.readFileSync(/*turbopackIgnore: true*/ dbPath, "utf8");
    const parsed = JSON.parse(raw) as Partial<Db>;
    db = { ...emptyDb(), ...parsed };
  } catch {
    db = emptyDb();
  }

  globalStore.__wishboxDb = db;
  globalStore.__wishboxDbPath = dbPath;
  return db;
}

function persist(db: Db): void {
  const dbPath = resolveDbPath();
  const dir = path.dirname(dbPath);
  fs.mkdirSync(dir, { recursive: true });
  const tmp = `${dbPath}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmp, dbPath);
}

/** 只读访问当前数据库快照（调用方不得修改）。 */
export function getDb(): Db {
  return ensureLoaded();
}

/**
 * 同步事务：在草稿上执行，成功则原子落盘并切换为最新快照；抛错则丢弃草稿。
 * 因为 Node 单线程且回调内不允许 await，天然避免请求交错。
 */
export function withTx<T>(fn: (db: Db) => T): T {
  const current = ensureLoaded();
  const draft = structuredClone(current);
  const result = fn(draft);
  persist(draft);
  globalStore.__wishboxDb = draft;
  return result;
}

/** 仅供测试使用：清空全局状态并按需写入种子。 */
export function resetDbForTests(options?: { seed?: boolean }): void {
  globalStore.__wishboxDb = options?.seed === false ? emptyDb() : emptyDb();
  globalStore.__wishboxDbPath = undefined;
}

export function audit(db: Db, actorId: string | null, action: string, target: string, meta: Record<string, unknown> = {}): void {
  db.auditLogs.push({ id: newId(), actorId, action, target, meta, createdAt: nowIso() });
  if (db.auditLogs.length > 2000) db.auditLogs.splice(0, db.auditLogs.length - 2000);
}
