import assert from "node:assert/strict";
import test from "node:test";
import {
  chooseRandomWish,
  parseDemoState,
} from "../lib/demo-wishes.ts";

const wishes = [
  { id: "one", title: "海边散步", status: "pending", createdAt: "2026-04-06" },
  { id: "two", title: "一起做饭", status: "pending", createdAt: "2026-04-06" },
  { id: "done", title: "已经实现", status: "completed", createdAt: "2026-04-05" },
];

test("chooses uniformly indexed pending candidates and excludes completed wishes", () => {
  assert.equal(chooseRandomWish(wishes, () => 0)?.id, "one");
  assert.equal(chooseRandomWish(wishes, () => 0.499)?.id, "one");
  assert.equal(chooseRandomWish(wishes, () => 0.5)?.id, "two");
  assert.equal(chooseRandomWish(wishes, () => 0.999)?.id, "two");
});

test("returns null when no wish can be drawn", () => {
  assert.equal(chooseRandomWish([], () => 0.5), null);
  assert.equal(chooseRandomWish(wishes.map((wish) => ({ ...wish, status: "completed" })), () => 0.5), null);
});

test("rejects a random source outside the half-open unit interval", () => {
  for (const value of [-0.01, 1, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.throws(() => chooseRandomWish(wishes, () => value), RangeError);
  }
});

test("parses only valid, bounded demo state", () => {
  assert.equal(parseDemoState(null), null);
  assert.equal(parseDemoState("{"), null);
  assert.deepEqual(parseDemoState(JSON.stringify({ wishes })), { wishes });
  assert.equal(parseDemoState(JSON.stringify({ wishes: [{ ...wishes[0], title: "" }] })), null);
  assert.equal(parseDemoState(JSON.stringify({ wishes: [wishes[0], wishes[0]] })), null);
  assert.equal(parseDemoState(JSON.stringify({
    wishes: [{ ...wishes[0], status: "selected" }, { ...wishes[1], status: "selected" }],
  })), null);
});
