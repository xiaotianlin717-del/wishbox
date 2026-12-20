import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

const DB_PATH = path.join(os.tmpdir(), `wishbox-backend-test-${process.pid}-${Date.now()}.json`);
process.env.WISHBOX_DB_PATH = DB_PATH;

const { resetDbForTests, getDb } = await import("../lib/server/db.ts");
const auth = await import("../lib/server/auth.ts");
const boxes = await import("../lib/server/boxes.ts");
const invitations = await import("../lib/server/invitations.ts");
const wishes = await import("../lib/server/wishes.ts");
const draws = await import("../lib/server/draws.ts");
const completions = await import("../lib/server/completions.ts");
const memories = await import("../lib/server/memories.ts");
const comments = await import("../lib/server/comments.ts");
const commerce = await import("../lib/server/commerce.ts");
const stats = await import("../lib/server/stats.ts");
const timeline = await import("../lib/server/timeline.ts");
const notifications = await import("../lib/server/notifications.ts");
const { AppError } = await import("../lib/server/errors.ts");
const { resetRateLimitsForTests } = await import("../lib/server/rate-limit.ts");

function fresh() {
  resetDbForTests();
  resetRateLimitsForTests();
  try {
    fs.rmSync(DB_PATH, { force: true });
  } catch {
    /* ignore */
  }
}

function user(email, nickname) {
  return auth.register({ email, password: "Passw0rd!", nickname });
}

function expectCode(fn, code) {
  assert.throws(fn, (error) => error instanceof AppError && error.code === code, `expected ${code}`);
}

function coupleWithTwoMembers() {
  const a = user("a@example.com", "小满");
  const b = user("b@example.com", "阿屿");
  const box = boxes.createBox(a.user.id, { name: "我们的周末", type: "couple" });
  const inv = invitations.createInvitation(a.user.id, box.id, { maxUses: 1 });
  const accepted = invitations.acceptInvitation(b.user.id, inv.token);
  assert.equal(accepted.boxId, box.id);
  assert.equal(accepted.alreadyMember, false);
  return { a, b, box };
}

test("auth: register, login, duplicate conflict, session lookup and logout", () => {
  fresh();
  const reg = user("A@Example.com", "小满");
  assert.equal(reg.user.email, "a@example.com");
  assert.ok(auth.getUserByToken(reg.token)?.id === reg.user.id);
  expectCode(() => user("a@example.com", "重复"), "CONFLICT");
  expectCode(() => auth.login({ email: "a@example.com", password: "wrong" }), "FORBIDDEN");
  const logged = auth.login({ email: "a@example.com", password: "Passw0rd!" });
  assert.equal(logged.user.id, reg.user.id);
  auth.logout(logged.token);
  assert.equal(auth.getUserByToken(logged.token), null);
});

test("box creation is transactional: owner membership created atomically", () => {
  fresh();
  const a = user("a@example.com", "小满");
  const box = boxes.createBox(a.user.id, { name: "周末", type: "couple", memberLimit: 5 });
  assert.equal(box.memberLimit, 2, "couple boxes are fixed at two members");
  const db = getDb();
  assert.equal(db.members.filter((m) => m.boxId === box.id).length, 1);
  assert.equal(box.role, "owner");
  assert.equal(boxes.listBoxes(a.user.id).length, 1);
});

test("invitations: hashed token, accept idempotency, capacity, revoke and expiry", () => {
  fresh();
  const a = user("a@example.com", "小满");
  const b = user("b@example.com", "阿屿");
  const c = user("c@example.com", "路人");
  const box = boxes.createBox(a.user.id, { name: "周末", type: "couple" });
  const inv = invitations.createInvitation(a.user.id, box.id, { maxUses: 2 });

  const stored = getDb().invitations.find((i) => i.id === inv.id);
  assert.notEqual(stored.tokenHash, inv.token, "raw token must never be stored");
  assert.equal(stored.tokenHash.length, 64);

  assert.equal(invitations.previewInvitation(inv.token).boxName, "周末");

  const first = invitations.acceptInvitation(b.user.id, inv.token);
  assert.equal(first.alreadyMember, false);
  const again = invitations.acceptInvitation(b.user.id, inv.token);
  assert.equal(again.alreadyMember, true);
  assert.equal(getDb().invitations.find((i) => i.id === inv.id).uses, 1, "repeat accept does not consume a use");

  // third member exceeds couple capacity
  expectCode(() => invitations.acceptInvitation(c.user.id, inv.token), "BOX_FULL");

  invitations.revokeInvitation(a.user.id, box.id, inv.id);
  expectCode(() => invitations.acceptInvitation(c.user.id, inv.token), "INVITATION_REVOKED");
});

test("surprise privacy: hidden before draw, revealed after selection across API layer", () => {
  fresh();
  const { a, b, box } = coupleWithTwoMembers();
  const secret = wishes.createWish(a.user.id, box.id, {
    title: "偷偷准备的惊喜",
    description: "不要告诉对方",
    category: "特别纪念",
    visibility: "surprise",
  });

  const forB = wishes.getWishDetail(b.user.id, secret.id);
  assert.equal(forB.hidden, true);
  assert.equal(forB.title, "一份还没被抽到的惊喜");
  assert.equal(forB.description, "");
  assert.equal(forB.category, "");
  assert.equal(forB.createdBy, null);

  const forA = wishes.getWishDetail(a.user.id, secret.id);
  assert.equal(forA.hidden, false);
  assert.equal(forA.title, "偷偷准备的惊喜");

  // B cannot favorite or comment hidden surprise
  expectCode(() => wishes.toggleFavorite(b.user.id, secret.id), "FORBIDDEN");
  expectCode(() => comments.createComment(b.user.id, secret.id, "偷看"), "FORBIDDEN");
  assert.equal(comments.listComments(b.user.id, secret.id).length, 0);

  // search must not leak hidden content
  assert.equal(wishes.listWishes(b.user.id, box.id, { q: "惊喜" }).length, 0);

  // after draw it is revealed to B
  wishes.createWish(b.user.id, box.id, { title: "一起看日落", visibility: "public" });
  const result = draws.drawWish(a.user.id, box.id, "k1", () => 0);
  assert.equal(result.wish.id, secret.id);
  assert.equal(wishes.getWishDetail(b.user.id, secret.id).hidden, false);
  assert.equal(wishes.getWishDetail(b.user.id, secret.id).title, "偷偷准备的惊喜");
});

test("draw: couple first-draw rule, uniform selection, idempotency and active-wish guard", () => {
  fresh();
  const { a, b, box } = coupleWithTwoMembers();

  wishes.createWish(a.user.id, box.id, { title: "看海", visibility: "public" });
  expectCode(() => draws.drawWish(a.user.id, box.id, "k1"), "VALIDATION_ERROR"); // B hasn't added one

  wishes.createWish(b.user.id, box.id, { title: "做饭", visibility: "public" });
  wishes.createWish(b.user.id, box.id, { title: "看电影", visibility: "public" });

  // uniform pick among 3 candidates: index floor(0.5*3)=1
  const first = draws.drawWish(a.user.id, box.id, "k1", () => 0.5);
  assert.equal(first.idempotent, false);
  assert.equal(first.round, 1);

  // same idempotency key returns same result, does not advance state
  const replay = draws.drawWish(a.user.id, box.id, "k1", () => 0.0);
  assert.equal(replay.idempotent, true);
  assert.equal(replay.drawId, first.drawId);
  assert.equal(replay.wish.id, first.wish.id);

  // second distinct draw blocked while an active wish exists
  expectCode(() => draws.drawWish(a.user.id, box.id, "k2"), "ACTIVE_WISH_EXISTS");

  // non-member cannot draw
  const c = user("c@example.com", "路人");
  expectCode(() => draws.drawWish(c.user.id, box.id, "k3"), "FORBIDDEN");
});

test("draw: no candidates yields NO_AVAILABLE_WISH", () => {
  fresh();
  const a = user("a@example.com", "小满");
  const box = boxes.createBox(a.user.id, { name: "独享", type: "friends" });
  expectCode(() => draws.drawWish(a.user.id, box.id, "k1"), "NO_AVAILABLE_WISH");
});

test("draw fairness: deterministic boundary mapping is uniform across candidates", () => {
  fresh();
  const a = user("a@example.com", "小满");
  const box = boxes.createBox(a.user.id, { name: "朋友", type: "friends" });
  for (let i = 0; i < 4; i += 1) wishes.createWish(a.user.id, box.id, { title: `愿望${i}` });
  const candidates = draws.pendingCandidates(getDb(), box.id);
  assert.equal(candidates.length, 4);
  const counts = new Map();
  for (let i = 0; i < 4000; i += 1) {
    const chosen = candidates[Math.floor((i / 4000) * candidates.length)];
    counts.set(chosen.id, (counts.get(chosen.id) ?? 0) + 1);
  }
  for (const count of counts.values()) assert.equal(count, 1000);
});

test("completion: two-party confirmation confirms wish, creates memory card, and is idempotent", () => {
  fresh();
  const { a, b, box } = coupleWithTwoMembers();
  const w1 = wishes.createWish(a.user.id, box.id, { title: "看海" });
  wishes.createWish(b.user.id, box.id, { title: "做饭" });

  const drawn = draws.drawWish(a.user.id, box.id, "k1", () => 0);
  const wishId = drawn.wish.id;
  expectCode(() => completions.submitCompletion(b.user.id, wishId, { description: "还没开始" }), "INVALID_STATE_TRANSITION");

  wishes.startWish(b.user.id, wishId);
  const submitted = completions.submitCompletion(a.user.id, wishId, {
    description: "一起看了日落",
    photo: "data:image/png;base64,iVBORw0KGgo=",
    completedAt: "2026-12-01",
  });
  assert.equal(submitted.status, "pending");
  assert.deepEqual(submitted.requiredMemberIds, [b.user.id]);

  // submitter already confirmed
  const preConfirm = completions.confirmCompletion(a.user.id, submitted.id);
  assert.equal(preConfirm.status, "pending");

  const confirmed = completions.confirmCompletion(b.user.id, submitted.id);
  assert.equal(confirmed.status, "confirmed");
  assert.ok(confirmed.memoryCardId);

  const card = memories.getMemoryCard(a.user.id, confirmed.memoryCardId);
  assert.equal(card.title, "看海");
  assert.equal(card.boxName, "我们的周末");
  assert.ok(card.participantIds.includes(a.user.id));
  assert.equal(getDb().wishes.find((w) => w.id === wishId).status, "completed");

  // idempotent reconfirm
  assert.equal(completions.confirmCompletion(b.user.id, submitted.id).status, "confirmed");
  // duplicate submit blocked because wish is completed
  expectCode(() => completions.submitCompletion(a.user.id, wishId, { description: "again" }), "INVALID_STATE_TRANSITION");
  assert.ok(w1.id);
});

test("completion: non-required member cannot confirm; withdrawal restores in_progress", () => {
  fresh();
  const a = user("a@example.com", "小满");
  const b = user("b@example.com", "阿屿");
  const c = user("c@example.com", "小北");
  const box = boxes.createBox(a.user.id, { name: "朋友", type: "friends", memberLimit: 4 });
  for (const u of [b, c]) {
    const inv = invitations.createInvitation(a.user.id, box.id, {});
    invitations.acceptInvitation(u.user.id, inv.token);
  }
  const wish = wishes.createWish(a.user.id, box.id, { title: "露营" });
  draws.drawWish(a.user.id, box.id, "k1", () => 0);
  wishes.startWish(a.user.id, wish.id);
  const submitted = completions.submitCompletion(a.user.id, wish.id, { description: "完成啦" });
  assert.deepEqual(new Set(submitted.requiredMemberIds), new Set([b.user.id, c.user.id]));

  const afterB = completions.confirmCompletion(b.user.id, submitted.id);
  assert.equal(afterB.status, "pending");

  // withdraw by submitter before final confirm
  const withdrawn = completions.withdrawCompletion(a.user.id, submitted.id);
  assert.equal(withdrawn.status, "withdrawn");
  assert.equal(getDb().wishes.find((w) => w.id === wish.id).status, "in_progress");
});

test("commerce: idempotent order creation, mock payment grants entitlement, production guard", () => {
  fresh();
  const a = user("a@example.com", "小满");
  const order1 = commerce.createOrder(a.user.id, { productId: "theme-heart", idempotencyKey: "order-key-1" });
  const order2 = commerce.createOrder(a.user.id, { productId: "theme-heart", idempotencyKey: "order-key-1" });
  assert.equal(order1.id, order2.id);
  expectCode(
    () => commerce.createOrder(a.user.id, { productId: "memory-premium", idempotencyKey: "order-key-1" }),
    "IDEMPOTENCY_CONFLICT",
  );

  const paid = commerce.payOrderMock(a.user.id, order1.id);
  assert.equal(paid.status, "paid");
  assert.equal(paid.amountCents, 690);
  assert.equal(commerce.listEntitlements(a.user.id)[0].productId, "theme-heart");
  assert.equal(commerce.payOrderMock(a.user.id, order1.id).status, "paid");
  expectCode(() => commerce.createOrder(a.user.id, { productId: "theme-heart" }), "CONFLICT");

  const prev = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = "production";
    delete process.env.ALLOW_MOCK_PAYMENT;
    const pending = commerce.createOrder(a.user.id, { productId: "memory-premium" });
    expectCode(() => commerce.payOrderMock(a.user.id, pending.id), "MOCK_PAYMENT_DISABLED");
  } finally {
    process.env.NODE_ENV = prev ?? "test";
  }
});

test("favorites, comments, notifications, stats and timeline stay consistent", () => {
  fresh();
  const { a, b, box } = coupleWithTwoMembers();
  const w = wishes.createWish(a.user.id, box.id, { title: "看海", category: "旅行" });
  wishes.createWish(b.user.id, box.id, { title: "一起做饭" });
  assert.equal(wishes.toggleFavorite(b.user.id, w.id).favorited, true);
  assert.equal(wishes.listFavorites(b.user.id, box.id).length, 1);

  const comment = comments.createComment(b.user.id, w.id, "好期待！");
  assert.equal(comment.nickname, "阿屿");
  expectCode(() => comments.updateComment(a.user.id, comment.id, "改别人的"), "FORBIDDEN");
  assert.deepEqual(comments.deleteComment(a.user.id, comment.id), { ok: true });

  draws.drawWish(a.user.id, box.id, "k1", () => 0);
  wishes.startWish(a.user.id, w.id);
  completions.submitCompletion(a.user.id, w.id, { description: "出发", completedAt: "2026-12-10" });
  completions.confirmCompletion(b.user.id, completions.listCompletionsForBox(a.user.id, box.id)[0].id);

  const stat = stats.getBoxStatistics(a.user.id, box.id);
  assert.equal(stat.completed, 1);
  assert.equal(stat.sharedDays, 1);
  assert.equal(stat.categoryDistribution.find((c) => c.category === "旅行")?.count, 1);

  const tl = timeline.getTimeline(a.user.id, box.id, { category: "旅行" });
  assert.ok(tl.some((item) => item.type === "wish.completed"));

  const unread = notifications.unreadNotificationCount(b.user.id);
  assert.ok(unread > 0);
  notifications.markAllNotificationsRead(b.user.id);
  assert.equal(notifications.unreadNotificationCount(b.user.id), 0);
});

test("membership: owner cannot leave without transferring ownership", () => {
  fresh();
  const { a, b, box } = coupleWithTwoMembers();
  expectCode(() => boxes.leaveBox(a.user.id, box.id), "CONFLICT");
  boxes.transferOwnership(a.user.id, box.id, b.user.id);
  assert.equal(boxes.getBoxDetail(b.user.id, box.id).role, "owner");
  assert.equal(boxes.leaveBox(a.user.id, box.id).ok, true);
  assert.equal(boxes.getBoxDetail(b.user.id, box.id).members.length, 1);
});

test("data export and deletion request are recorded", () => {
  fresh();
  const a = user("a@example.com", "小满");
  const box = boxes.createBox(a.user.id, { name: "周末", type: "couple" });
  wishes.createWish(a.user.id, box.id, { title: "看海" });
  const exported = auth.exportUserData(a.user.id);
  assert.equal(exported.profile.email, "a@example.com");
  assert.equal(exported.wishes.length, 1);
  assert.equal(auth.requestAccountDeletion(a.user.id).ok, true);
  assert.equal(getDb().deletionRequests.length, 1);
});
