import {
  audit,
  getDb,
  isoPlusDays,
  newId,
  nowIso,
  withTx,
  type Db,
  type User,
} from "./db.ts";
import { fail } from "./errors.ts";
import {
  SESSION_TTL_DAYS,
  hashPassword,
  pickAvatarColor,
  randomToken,
  sha256,
  verifyPassword,
} from "./security.ts";
import { validateEmail, validateNickname, validatePassword } from "./validate.ts";

export interface SessionUser {
  id: string;
  email: string;
  nickname: string;
  avatarColor: string;
  emailVerified: boolean;
  createdAt: string;
}

export function toSessionUser(user: User): SessionUser {
  return {
    id: user.id,
    email: user.email,
    nickname: user.nickname,
    avatarColor: user.avatarColor,
    emailVerified: user.emailVerified,
    createdAt: user.createdAt,
  };
}

function activeUser(db: Db, userId: string): User {
  const user = db.users.find((item) => item.id === userId && item.deletedAt === null);
  if (!user) fail("RESOURCE_NOT_FOUND", "用户不存在。");
  return user;
}

function createSession(db: Db, userId: string): string {
  const token = randomToken(32);
  db.sessions.push({
    id: newId(),
    userId,
    tokenHash: sha256(token),
    expiresAt: isoPlusDays(SESSION_TTL_DAYS),
    createdAt: nowIso(),
  });
  return token;
}

export interface AuthResult {
  user: SessionUser;
  token: string;
  verificationToken?: string;
}

export function register(input: { email: unknown; password: unknown; nickname: unknown }): AuthResult {
  const email = validateEmail(input.email);
  const password = validatePassword(input.password);
  const nickname = validateNickname(input.nickname);

  return withTx((db) => {
    const exists = db.users.some((user) => user.email === email && user.deletedAt === null);
    if (exists) fail("CONFLICT", "该邮箱已被注册，请直接登录。");

    const now = nowIso();
    const user: User = {
      id: newId(),
      email,
      passwordHash: hashPassword(password),
      nickname,
      avatarColor: pickAvatarColor(email),
      emailVerified: false,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    db.users.push(user);
    db.preferences.push({
      userId: user.id,
      emailNotifications: true,
      pushNotifications: true,
      marketing: false,
      theme: "cream",
      surpriseDefault: false,
    });

    const verificationToken = randomToken(24);
    db.emailTokens.push({
      id: newId(),
      userId: user.id,
      tokenHash: sha256(verificationToken),
      type: "verify",
      expiresAt: isoPlusDays(2),
      usedAt: null,
    });

    const token = createSession(db, user.id);
    audit(db, user.id, "auth.register", user.id, { email });
    return { user: toSessionUser(user), token, verificationToken };
  });
}

export function login(input: { email: unknown; password: unknown }): AuthResult {
  const email = validateEmail(input.email);
  const password = typeof input.password === "string" ? input.password : "";

  return withTx((db) => {
    const user = db.users.find((item) => item.email === email && item.deletedAt === null);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      audit(db, user?.id ?? null, "auth.login.failed", email);
      fail("FORBIDDEN", "邮箱或密码不正确。");
    }
    const token = createSession(db, user.id);
    audit(db, user.id, "auth.login", user.id);
    return { user: toSessionUser(user), token };
  });
}

export function logout(token: string | null): void {
  if (!token) return;
  const hash = sha256(token);
  withTx((db) => {
    const index = db.sessions.findIndex((session) => session.tokenHash === hash);
    if (index >= 0) db.sessions.splice(index, 1);
  });
}

export function getUserByToken(token: string | null): SessionUser | null {
  if (!token) return null;
  const db = getDb();
  const hash = sha256(token);
  const session = db.sessions.find((item) => item.tokenHash === hash);
  if (!session) return null;
  if (new Date(session.expiresAt).getTime() <= Date.now()) return null;
  const user = db.users.find((item) => item.id === session.userId && item.deletedAt === null);
  if (!user) return null;
  return toSessionUser(user);
}

export function getMe(userId: string): SessionUser {
  return toSessionUser(activeUser(getDb(), userId));
}

export function verifyEmail(token: string): void {
  const hash = sha256(token);
  withTx((db) => {
    const record = db.emailTokens.find((item) => item.tokenHash === hash && item.type === "verify");
    if (!record || record.usedAt) fail("INVITATION_INVALID", "验证链接无效或已使用。");
    if (new Date(record.expiresAt).getTime() <= Date.now()) fail("INVITATION_EXPIRED", "验证链接已过期。");
    record.usedAt = nowIso();
    const user = db.users.find((item) => item.id === record.userId);
    if (user) user.emailVerified = true;
  });
}

export function requestPasswordReset(emailInput: unknown): { ok: true; resetToken?: string } {
  const email = validateEmail(emailInput);
  return withTx((db) => {
    const user = db.users.find((item) => item.email === email && item.deletedAt === null);
    if (!user) return { ok: true as const };
    const token = randomToken(24);
    db.emailTokens.push({
      id: newId(),
      userId: user.id,
      tokenHash: sha256(token),
      type: "reset",
      expiresAt: isoPlusDays(1),
      usedAt: null,
    });
    audit(db, user.id, "auth.password.reset_requested", user.id);
    return { ok: true as const, resetToken: token };
  });
}

export function confirmPasswordReset(token: string, nextPassword: unknown): void {
  const password = validatePassword(nextPassword);
  const hash = sha256(token);
  withTx((db) => {
    const record = db.emailTokens.find((item) => item.tokenHash === hash && item.type === "reset");
    if (!record || record.usedAt) fail("INVITATION_INVALID", "重置链接无效或已使用。");
    if (new Date(record.expiresAt).getTime() <= Date.now()) fail("INVITATION_EXPIRED", "重置链接已过期。");
    record.usedAt = nowIso();
    const user = db.users.find((item) => item.id === record.userId);
    if (!user) fail("RESOURCE_NOT_FOUND", "用户不存在。");
    user.passwordHash = hashPassword(password);
    user.updatedAt = nowIso();
    db.sessions = db.sessions.filter((session) => session.userId !== user.id);
    audit(db, user.id, "auth.password.reset", user.id);
  });
}

export function updateProfile(userId: string, input: { nickname?: unknown }): SessionUser {
  return withTx((db) => {
    const user = activeUser(db, userId);
    if (input.nickname !== undefined) user.nickname = validateNickname(input.nickname);
    user.updatedAt = nowIso();
    return toSessionUser(user);
  });
}

export function changePassword(userId: string, current: unknown, next: unknown): void {
  const nextPassword = validatePassword(next);
  withTx((db) => {
    const user = activeUser(db, userId);
    if (typeof current !== "string" || !verifyPassword(current, user.passwordHash)) {
      fail("FORBIDDEN", "当前密码不正确。");
    }
    user.passwordHash = hashPassword(nextPassword);
    user.updatedAt = nowIso();
    db.sessions = db.sessions.filter((session) => session.userId !== userId);
    audit(db, userId, "auth.password.changed", userId);
  });
}

export interface PreferencesView {
  emailNotifications: boolean;
  pushNotifications: boolean;
  marketing: boolean;
  theme: string;
  surpriseDefault: boolean;
}

export function getPreferences(userId: string): PreferencesView {
  const db = getDb();
  const pref = db.preferences.find((item) => item.userId === userId);
  return {
    emailNotifications: pref?.emailNotifications ?? true,
    pushNotifications: pref?.pushNotifications ?? true,
    marketing: pref?.marketing ?? false,
    theme: pref?.theme ?? "cream",
    surpriseDefault: pref?.surpriseDefault ?? false,
  };
}

export function updatePreferences(userId: string, input: Partial<PreferencesView>): PreferencesView {
  return withTx((db) => {
    let pref = db.preferences.find((item) => item.userId === userId);
    if (!pref) {
      pref = {
        userId,
        emailNotifications: true,
        pushNotifications: true,
        marketing: false,
        theme: "cream",
        surpriseDefault: false,
      };
      db.preferences.push(pref);
    }
    if (typeof input.emailNotifications === "boolean") pref.emailNotifications = input.emailNotifications;
    if (typeof input.pushNotifications === "boolean") pref.pushNotifications = input.pushNotifications;
    if (typeof input.marketing === "boolean") pref.marketing = input.marketing;
    if (typeof input.surpriseDefault === "boolean") pref.surpriseDefault = input.surpriseDefault;
    if (typeof input.theme === "string") pref.theme = input.theme.slice(0, 32);
    return getPreferencesFromDb(db, userId);
  });
}

function getPreferencesFromDb(db: Db, userId: string): PreferencesView {
  const pref = db.preferences.find((item) => item.userId === userId);
  return {
    emailNotifications: pref?.emailNotifications ?? true,
    pushNotifications: pref?.pushNotifications ?? true,
    marketing: pref?.marketing ?? false,
    theme: pref?.theme ?? "cream",
    surpriseDefault: pref?.surpriseDefault ?? false,
  };
}

export function exportUserData(userId: string): Record<string, unknown> {
  const db = getDb();
  const user = activeUser(db, userId);
  const memberships = db.members.filter((member) => member.userId === userId);
  const boxIds = new Set(memberships.map((member) => member.boxId));
  const wishIds = new Set(db.wishes.filter((wish) => boxIds.has(wish.boxId)).map((wish) => wish.id));
  return {
    exportedAt: nowIso(),
    profile: toSessionUser(user),
    preferences: getPreferencesFromDb(db, userId),
    memberships,
    boxes: db.wishBoxes.filter((box) => boxIds.has(box.id)),
    wishes: db.wishes.filter((wish) => wish.createdBy === userId),
    comments: db.comments.filter((comment) => comment.userId === userId),
    completions: db.completions.filter((completion) => completion.submittedBy === userId),
    memoryCards: db.memoryCards.filter((card) => card.participantIds.includes(userId) || boxIds.has(card.boxId)),
    notifications: db.notifications.filter((item) => item.userId === userId),
    orders: db.orders.filter((order) => order.userId === userId),
    entitlements: db.entitlements.filter((item) => item.userId === userId),
    draws: db.draws.filter((draw) => draw.drawnBy === userId),
    _wishCount: wishIds.size,
  };
}

export function requestAccountDeletion(userId: string): { ok: true } {
  return withTx((db) => {
    activeUser(db, userId);
    const existing = db.deletionRequests.find((item) => item.userId === userId && item.status === "pending");
    if (!existing) {
      db.deletionRequests.push({
        id: newId(),
        userId,
        status: "pending",
        requestedAt: nowIso(),
        processedAt: null,
        note: "用户发起的数据删除申请，将在人工核验后处理。",
      });
    }
    audit(db, userId, "account.deletion_requested", userId);
    return { ok: true as const };
  });
}
