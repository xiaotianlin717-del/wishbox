import type { Db } from "./db.ts";
import { newId, nowIso } from "./db.ts";

export interface NotifyInput {
  userId: string;
  boxId?: string | null;
  type: string;
  title: string;
  body: string;
  link?: string | null;
}

export function notify(db: Db, input: NotifyInput): void {
  db.notifications.push({
    id: newId(),
    userId: input.userId,
    boxId: input.boxId ?? null,
    type: input.type,
    title: input.title,
    body: input.body,
    link: input.link ?? null,
    readAt: null,
    createdAt: nowIso(),
  });
}

export function notifyMany(db: Db, userIds: string[], input: Omit<NotifyInput, "userId">): void {
  for (const userId of new Set(userIds)) {
    notify(db, { ...input, userId });
  }
}

export interface ActivityInput {
  boxId: string;
  type: string;
  actorId: string;
  wishId?: string | null;
  meta?: Record<string, unknown>;
}

export function recordActivity(db: Db, input: ActivityInput): void {
  db.activities.push({
    id: newId(),
    boxId: input.boxId,
    type: input.type,
    actorId: input.actorId,
    wishId: input.wishId ?? null,
    meta: input.meta ?? {},
    createdAt: nowIso(),
  });
}
