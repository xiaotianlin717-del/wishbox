import { fail } from "./errors.ts";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(value: unknown): string {
  if (typeof value !== "string") fail("VALIDATION_ERROR", "请输入有效的邮箱地址。");
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !EMAIL_RE.test(email)) fail("VALIDATION_ERROR", "请输入有效的邮箱地址。");
  return email;
}

export function validatePassword(value: unknown): string {
  if (typeof value !== "string" || value.length < 8 || value.length > 72) {
    fail("VALIDATION_ERROR", "密码长度需在 8 到 72 个字符之间。");
  }
  return value;
}

export function validateNickname(value: unknown): string {
  if (typeof value !== "string") fail("VALIDATION_ERROR", "请输入昵称。");
  const nickname = value.trim();
  if (nickname.length < 1 || nickname.length > 24) fail("VALIDATION_ERROR", "昵称长度需在 1 到 24 个字符之间。");
  return nickname;
}

export function text(value: unknown, field: string, max: number, options?: { min?: number; optional?: boolean }): string {
  if (value === undefined || value === null) {
    if (options?.optional) return "";
    fail("VALIDATION_ERROR", `${field}不能为空。`);
  }
  if (typeof value !== "string") fail("VALIDATION_ERROR", `${field}格式不正确。`);
  const trimmed = value.trim();
  const min = options?.min ?? 0;
  if (trimmed.length < min) fail("VALIDATION_ERROR", `${field}至少需要 ${min} 个字符。`);
  if (trimmed.length > max) fail("VALIDATION_ERROR", `${field}不能超过 ${max} 个字符。`);
  return trimmed;
}

export function oneOf<T extends string>(value: unknown, allowed: readonly T[], field: string, fallback?: T): T {
  if (value === undefined && fallback !== undefined) return fallback;
  if (typeof value === "string" && (allowed as readonly string[]).includes(value)) return value as T;
  fail("VALIDATION_ERROR", `${field}取值不合法。`);
}

export function intInRange(value: unknown, field: string, min: number, max: number, fallback?: number): number {
  if (value === undefined && fallback !== undefined) return fallback;
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(num) || num < min || num > max) fail("VALIDATION_ERROR", `${field}需为 ${min} 到 ${max} 之间的整数。`);
  return num;
}

export function bool(value: unknown, fallback = false): boolean {
  if (typeof value === "boolean") return value;
  return fallback;
}
