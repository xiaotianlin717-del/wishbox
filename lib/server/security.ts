import crypto from "node:crypto";

export const SESSION_COOKIE = "wishbox_session";
export const SESSION_TTL_DAYS = 14;

/** scrypt 密码哈希：返回 `salt:hash`。 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  if (expected.length !== derived.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

/** 密码学安全随机令牌（默认 256 位）。 */
export function randomToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

export function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

/** 邀请令牌的短摘要，仅用于在 UI 中区分不同邀请，不泄露完整令牌。 */
export function tokenPreview(token: string): string {
  return token.slice(0, 6).toUpperCase();
}

export const AVATAR_COLORS = ["#c97878", "#8a9a7b", "#c2a25e", "#9b7bb0", "#6f9bb0", "#b07b6f"];

export function pickAvatarColor(seed: string): string {
  const hash = sha256(seed);
  const index = parseInt(hash.slice(0, 4), 16) % AVATAR_COLORS.length;
  return AVATAR_COLORS[index];
}
