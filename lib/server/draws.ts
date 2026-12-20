import crypto from "node:crypto";
import {
  audit,
  getDb,
  newId,
  nowIso,
  withTx,
  type Db,
  type Draw,
  type Wish,
} from "./db.ts";
import { fail } from "./errors.ts";
import { getBox, requireMember } from "./permissions.ts";
import { serializeWish, type WishView } from "./privacy.ts";
import { notifyMany, recordActivity } from "./notify.ts";

export interface DrawResult {
  drawId: string;
  round: number;
  idempotent: boolean;
  wish: WishView;
}

export interface DrawHistoryItem {
  id: string;
  round: number;
  createdAt: string;
  drawnBy: string;
  drawnByNickname: string;
  wishId: string;
  wishTitle: string;
  wishStatus: string;
}

export const ACTIVE_STATUSES = ["selected", "in_progress", "awaiting_confirmation"] as const;

/** 返回当前愿望盒中可以参与抽取的候选愿望（仅 pending）。 */
export function pendingCandidates(db: Db, boxId: string): Wish[] {
  return db.wishes
    .filter((wish) => wish.boxId === boxId && wish.status === "pending")
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

function pickUniform<T>(items: T[], random?: () => number): T {
  if (items.length === 0) fail("NO_AVAILABLE_WISH", "盒子里还没有可以抽取的愿望。");
  let value: number;
  if (random) {
    value = random();
    if (!Number.isFinite(value) || value < 0 || value >= 1) {
      throw new RangeError("random source must return a value in [0, 1)");
    }
  } else {
    value = crypto.randomInt(0, 1_000_000) / 1_000_000;
  }
  return items[Math.floor(value * items.length)];
}

export function drawWish(
  userId: string,
  boxId: string,
  idempotencyKey?: string | null,
  random?: () => number,
): DrawResult {
  return withTx((db) => {
    requireMember(db, boxId, userId);
    const box = getBox(db, boxId);
    if (box.status !== "active") fail("CONFLICT", "归档的愿望盒无法抽取。");

    // 幂等：同一用户在同一愿望盒使用相同幂等键，返回既有结果。
    if (idempotencyKey) {
      const existing = db.draws.find(
        (draw) => draw.boxId === boxId && draw.drawnBy === userId && draw.idempotencyKey === idempotencyKey,
      );
      if (existing) {
        const wish = db.wishes.find((item) => item.id === existing.wishId);
        if (!wish) fail("RESOURCE_NOT_FOUND", "愿望不存在。");
        return {
          drawId: existing.id,
          round: existing.round,
          idempotent: true,
          wish: serializeWish(wish, userId),
        };
      }
    }

    // 单一活跃愿望：同一愿望盒同时最多一条进行中的抽取。
    const active = db.wishes.find(
      (wish) => wish.boxId === boxId && (ACTIVE_STATUSES as readonly string[]).includes(wish.status),
    );
    if (active) fail("ACTIVE_WISH_EXISTS", "这个愿望盒里还有一张愿望正在完成中，先完成或跳过它吧。");

    const boxDraws = db.draws.filter((draw) => draw.boxId === boxId);

    // 情侣盒首次抽取：双方都需至少放入一个愿望。
    if (box.type === "couple" && boxDraws.length === 0) {
      const members = db.members.filter((member) => member.boxId === boxId);
      const everyoneAdded = members.every((member) =>
        db.wishes.some((wish) => wish.boxId === boxId && wish.createdBy === member.userId && wish.status === "pending"),
      );
      if (!everyoneAdded) {
        fail("VALIDATION_ERROR", "情侣愿望盒首次抽取前，需要双方都至少添加一个愿望。");
      }
    }

    const candidates = pendingCandidates(db, boxId);
    const chosen = pickUniform(candidates, random);

    const now = nowIso();
    const draw: Draw = {
      id: newId(),
      boxId,
      wishId: chosen.id,
      drawnBy: userId,
      idempotencyKey: idempotencyKey ?? `auto-${newId()}`,
      round: boxDraws.length + 1,
      createdAt: now,
    };
    db.draws.push(draw);
    chosen.status = "selected";
    chosen.updatedAt = now;

    const drawer = db.users.find((user) => user.id === userId);
    const others = db.members.filter((member) => member.boxId === boxId && member.userId !== userId).map((m) => m.userId);
    notifyMany(db, others, {
      boxId,
      type: "wish.selected",
      title: "抽到了新的共同愿望",
      body: `${drawer?.nickname ?? "成员"} 抽到了「${chosen.title}」。`,
      link: `/boxes/${boxId}/draw`,
    });
    recordActivity(db, {
      boxId,
      type: "wish.selected",
      actorId: userId,
      wishId: chosen.id,
      meta: { round: draw.round, visibility: chosen.visibility },
    });
    audit(db, userId, "draw.create", boxId, { drawId: draw.id, round: draw.round });

    return {
      drawId: draw.id,
      round: draw.round,
      idempotent: false,
      wish: serializeWish(chosen, userId),
    };
  });
}

export function listDraws(userId: string, boxId: string): DrawHistoryItem[] {
  const db = getDb();
  requireMember(db, boxId, userId);
  return db.draws
    .filter((draw) => draw.boxId === boxId)
    .sort((a, b) => b.round - a.round)
    .map((draw) => {
      const wish = db.wishes.find((item) => item.id === draw.wishId);
      const drawer = db.users.find((user) => user.id === draw.drawnBy);
      return {
        id: draw.id,
        round: draw.round,
        createdAt: draw.createdAt,
        drawnBy: draw.drawnBy,
        drawnByNickname: drawer?.nickname ?? "已离开的成员",
        wishId: draw.wishId,
        wishTitle: wish?.title ?? "已删除的愿望",
        wishStatus: wish?.status ?? "archived",
      };
    });
}
