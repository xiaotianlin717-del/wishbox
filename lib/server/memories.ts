import {
  audit,
  getDb,
  isoPlusDays,
  newId,
  nowIso,
  withTx,
  type Db,
  type MemoryCard,
  type ShareLink,
} from "./db.ts";
import { fail } from "./errors.ts";
import { requireMember } from "./permissions.ts";
import { randomToken, sha256 } from "./security.ts";
import { intInRange, oneOf } from "./validate.ts";

export const MEMORY_THEMES = [
  { id: "cream", name: "奶油暖色", free: true },
  { id: "sakura", name: "樱花信笺", free: true },
  { id: "forest", name: "森系旅行", free: true },
  { id: "starry", name: "星夜回忆", free: true },
  { id: "minimal", name: "极简日记", free: true },
  { id: "polaroid", name: "复古拍立得", free: true },
  { id: "seaside", name: "海边假日", free: true },
] as const;

const THEME_IDS = MEMORY_THEMES.map((theme) => theme.id);

export interface MemoryCardView {
  id: string;
  boxId: string;
  boxName: string;
  wishId: string;
  completionId: string;
  theme: string;
  title: string;
  description: string;
  date: string;
  participantIds: string[];
  participants: { id: string; nickname: string; avatarColor: string }[];
  photo: string;
  createdAt: string;
}

function toView(db: Db, card: MemoryCard): MemoryCardView {
  const box = db.wishBoxes.find((item) => item.id === card.boxId);
  return {
    id: card.id,
    boxId: card.boxId,
    boxName: box?.name ?? "愿望盒",
    wishId: card.wishId,
    completionId: card.completionId,
    theme: card.theme,
    title: card.title,
    description: card.description,
    date: card.date,
    participantIds: card.participantIds,
    participants: card.participantIds.map((id) => {
      const user = db.users.find((item) => item.id === id);
      return {
        id,
        nickname: user?.nickname ?? "成员",
        avatarColor: user?.avatarColor ?? "#c97878",
      };
    }),
    photo: card.photo,
    createdAt: card.createdAt,
  };
}

export function createMemoryCardRecord(
  db: Db,
  input: {
    boxId: string;
    wishId: string;
    completionId: string;
    theme: string;
    title: string;
    description: string;
    date: string;
    participantIds: string[];
    photo: string;
  },
): MemoryCard {
  const card: MemoryCard = {
    id: newId(),
    boxId: input.boxId,
    wishId: input.wishId,
    completionId: input.completionId,
    theme: input.theme,
    title: input.title,
    description: input.description,
    date: input.date,
    participantIds: serviceUnique(input.participantIds),
    photo: input.photo,
    createdAt: nowIso(),
  };
  db.memoryCards.push(card);
  return card;
}

function serviceUnique(values: string[]): string[] {
  return Array.from(new Set(values));
}

export function listMemoryCards(userId: string, boxId: string): MemoryCardView[] {
  const db = getDb();
  requireMember(db, boxId, userId);
  return db.memoryCards
    .filter((card) => card.boxId === boxId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((card) => toView(db, card));
}

export function getMemoryCard(userId: string, cardId: string): MemoryCardView {
  const db = getDb();
  const card = db.memoryCards.find((item) => item.id === cardId);
  if (!card) fail("RESOURCE_NOT_FOUND", "纪念卡片不存在。");
  requireMember(db, card.boxId, userId);
  return toView(db, card);
}

export function updateMemoryCardTheme(userId: string, cardId: string, themeInput: unknown): MemoryCardView {
  const theme = oneOf(themeInput, THEME_IDS as unknown as string[], "主题");
  return withTx((db) => {
    const card = db.memoryCards.find((item) => item.id === cardId);
    if (!card) fail("RESOURCE_NOT_FOUND", "纪念卡片不存在。");
    requireMember(db, card.boxId, userId);
    card.theme = theme;
    return toView(db, card);
  });
}

export interface ShareLinkView {
  id: string;
  expiresAt: string;
  revokedAt: string | null;
  createdAt: string;
  status: "active" | "expired" | "revoked";
}

function shareStatus(link: ShareLink): ShareLinkView["status"] {
  if (link.revokedAt) return "revoked";
  if (new Date(link.expiresAt).getTime() <= Date.now()) return "expired";
  return "active";
}

export function createShareLink(userId: string, cardId: string, expiresInDaysInput?: unknown): { token: string; link: ShareLinkView } {
  const expiresInDays = intInRange(expiresInDaysInput, "有效期天数", 1, 60, 7);
  return withTx((db) => {
    const card = db.memoryCards.find((item) => item.id === cardId);
    if (!card) fail("RESOURCE_NOT_FOUND", "纪念卡片不存在。");
    requireMember(db, card.boxId, userId);
    const token = randomToken(24);
    const link: ShareLink = {
      id: newId(),
      cardId,
      tokenHash: sha256(token),
      expiresAt: isoPlusDays(expiresInDays),
      revokedAt: null,
      createdAt: nowIso(),
    };
    db.shareLinks.push(link);
    audit(db, userId, "memory.share_create", link.id, { cardId });
    return { token, link: toShareView(link) };
  });
}

function toShareView(link: ShareLink): ShareLinkView {
  return {
    id: link.id,
    expiresAt: link.expiresAt,
    revokedAt: link.revokedAt,
    createdAt: link.createdAt,
    status: shareStatus(link),
  };
}

export function listShareLinks(userId: string, cardId: string): ShareLinkView[] {
  const db = getDb();
  const card = db.memoryCards.find((item) => item.id === cardId);
  if (!card) fail("RESOURCE_NOT_FOUND", "纪念卡片不存在。");
  requireMember(db, card.boxId, userId);
  return db.shareLinks
    .filter((link) => link.cardId === cardId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(toShareView);
}

export function revokeShareLink(userId: string, cardId: string, linkId: string): { ok: true } {
  return withTx((db) => {
    const card = db.memoryCards.find((item) => item.id === cardId);
    if (!card) fail("RESOURCE_NOT_FOUND", "纪念卡片不存在。");
    requireMember(db, card.boxId, userId);
    const link = db.shareLinks.find((item) => item.id === linkId && item.cardId === cardId);
    if (!link) fail("RESOURCE_NOT_FOUND", "分享链接不存在。");
    if (!link.revokedAt) link.revokedAt = nowIso();
    audit(db, userId, "memory.share_revoke", link.id, { cardId });
    return { ok: true as const };
  });
}

export function getSharedCard(token: string): MemoryCardView {
  const db = getDb();
  const hash = sha256(token);
  const link = db.shareLinks.find((item) => item.tokenHash === hash);
  if (!link) fail("RESOURCE_NOT_FOUND", "分享链接不存在。");
  if (link.revokedAt) fail("FORBIDDEN", "分享链接已被撤销。");
  if (new Date(link.expiresAt).getTime() <= Date.now()) fail("INVITATION_EXPIRED", "分享链接已过期。");
  const card = db.memoryCards.find((item) => item.id === link.cardId);
  if (!card) fail("RESOURCE_NOT_FOUND", "纪念卡片不存在。");
  return toView(db, card);
}

export function listMemoryThemesForBox(userId: string, boxId: string) {
  const db = getDb();
  requireMember(db, boxId, userId);
  const entitlements = db.entitlements.filter((item) => item.userId === userId).map((item) => item.productId);
  const hasPremium = entitlements.includes("memory-premium") || entitlements.includes("multi-memory");
  return MEMORY_THEMES.map((theme) => ({ ...theme, unlocked: theme.free || hasPremium }));
}
