import { AppError } from "./errors.ts";

/**
 * 进程内滑动窗口限流。适合单实例本地/预览环境；生产多实例需替换为
 * 共享存储（如 Redis / Upstash），接口保持不变。见 docs/security/security-checklist.md。
 */

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

export interface RateLimitOptions {
  limit: number;
  windowMs: number;
}

export function checkRateLimit(key: string, options: RateLimitOptions): void {
  const now = Date.now();
  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + options.windowMs });
    return;
  }
  if (existing.count >= options.limit) {
    throw new AppError("RATE_LIMITED", "请求过于频繁，请稍后再试。");
  }
  existing.count += 1;
}

export function resetRateLimitsForTests(): void {
  buckets.clear();
}
