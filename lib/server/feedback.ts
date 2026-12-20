import { getDb, newId, nowIso, withTx } from "./db.ts";
import { text } from "./validate.ts";

export function createFeedback(userId: string | null, input: { body: unknown; contact?: unknown }): { ok: true } {
  const body = text(input.body, "反馈内容", 1000, { min: 2 });
  const contact = text(input.contact, "联系方式", 120, { optional: true });
  return withTx((db) => {
    db.feedback.push({ id: newId(), userId, body, contact, createdAt: nowIso() });
    return { ok: true as const };
  });
}

export function listFeedback(): { id: string; body: string; contact: string; createdAt: string }[] {
  return getDb()
    .feedback.slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((item) => ({ id: item.id, body: item.body, contact: item.contact, createdAt: item.createdAt }));
}
