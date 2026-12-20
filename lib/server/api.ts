import { NextResponse } from "next/server";
import { AppError } from "./errors.ts";
import { checkRateLimit } from "./rate-limit.ts";
import { getSessionToken, getSessionUser } from "./session.ts";
import type { SessionUser } from "./auth.ts";

export function jsonData<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ data }, { status });
}

export function jsonError(error: unknown): NextResponse {
  if (error instanceof AppError) {
    return NextResponse.json({ error: { code: error.code, message: error.message } }, { status: error.status });
  }
  if (error instanceof RangeError) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: error.message } }, { status: 422 });
  }
  console.error("[wishbox] unhandled error", error);
  return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "服务器开小差了，请稍后再试。" } }, { status: 500 });
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new AppError("AUTH_REQUIRED", "请先登录。");
  return user;
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const body = await req.json();
    if (body && typeof body === "object" && !Array.isArray(body)) return body as Record<string, unknown>;
    return {};
  } catch {
    return {};
  }
}

export function clientKey(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
  return ip;
}

export function rateLimit(req: Request, bucket: string, limit: number, windowMs: number, subject?: string): void {
  checkRateLimit(`${bucket}:${subject ?? clientKey(req)}`, { limit, windowMs });
}

export async function getToken(): Promise<string | null> {
  return getSessionToken();
}
