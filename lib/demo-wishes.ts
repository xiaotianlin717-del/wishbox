export type DemoWishStatus = "pending" | "selected" | "completed";

export type DemoWish = {
  id: string;
  title: string;
  status: DemoWishStatus;
  createdAt: string;
};

export type DemoState = {
  wishes: DemoWish[];
};

export const DEMO_STORAGE_KEY = "wishbox:guest-demo:v1";

export const initialDemoState: DemoState = {
  wishes: [
    { id: "sample-sea", title: "一起去没有去过的海边", status: "pending", createdAt: "2026-04-06" },
    { id: "sample-dinner", title: "给彼此做一顿晚餐", status: "pending", createdAt: "2026-04-06" },
    { id: "sample-letter", title: "交换一份小小的手写信", status: "pending", createdAt: "2026-04-06" },
    { id: "sample-movie", title: "选一部电影窝在沙发看完", status: "pending", createdAt: "2026-04-06" },
    { id: "sample-rain", title: "在下雨天共撑一把伞", status: "completed", createdAt: "2026-04-05" },
  ],
};

function isDemoWish(wish: unknown): wish is DemoWish {
  if (typeof wish !== "object" || wish === null) return false;
  if (!("id" in wish) || !("title" in wish) || !("status" in wish) || !("createdAt" in wish)) return false;
  return (
    typeof wish.id === "string" &&
    wish.id.length > 0 &&
    wish.id.length <= 80 &&
    typeof wish.title === "string" &&
    wish.title.trim().length > 0 &&
    wish.title.length <= 60 &&
    typeof wish.createdAt === "string" &&
    wish.createdAt.length <= 40 &&
    (wish.status === "pending" || wish.status === "selected" || wish.status === "completed")
  );
}

export function chooseRandomWish(
  wishes: DemoWish[],
  random: () => number = Math.random,
): DemoWish | null {
  const candidates = wishes.filter((wish) => wish.status === "pending");
  if (candidates.length === 0) return null;

  const value = random();
  if (!Number.isFinite(value) || value < 0 || value >= 1) {
    throw new RangeError("The random source must return a value in [0, 1).");
  }

  return candidates[Math.floor(value * candidates.length)];
}

export function parseDemoState(value: string | null): DemoState | null {
  if (value === null) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch (error) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }

  if (typeof parsed !== "object" || parsed === null || !("wishes" in parsed)) return null;
  const storedWishes = parsed.wishes;
  if (!Array.isArray(storedWishes) || storedWishes.length > 100 || !storedWishes.every(isDemoWish)) return null;
  const wishes = storedWishes;
  if (new Set(wishes.map((wish) => wish.id)).size !== wishes.length) return null;
  const selectedWishes = wishes.filter((wish) => wish.status === "selected");
  if (selectedWishes.length > 1) return null;

  return { wishes };
}
