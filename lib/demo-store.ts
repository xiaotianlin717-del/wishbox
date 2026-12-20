import {
  DEMO_STORAGE_KEY,
  initialDemoState,
  parseDemoState,
  type DemoState,
} from "@/lib/demo-wishes";

const EMPTY_SNAPSHOT = JSON.stringify(initialDemoState);
const STORAGE_ERROR_PREFIX = "\u0000storage-unavailable:";
let memorySnapshot = EMPTY_SNAPSHOT;
const listeners = new Set<() => void>();

export function getDemoSnapshot() {
  try {
    const stored = window.localStorage.getItem(DEMO_STORAGE_KEY);
    memorySnapshot = stored ?? EMPTY_SNAPSHOT;
    return memorySnapshot;
  } catch (error) {
    if (!(error instanceof DOMException)) throw error;
    return `${STORAGE_ERROR_PREFIX}${memorySnapshot}`;
  }
}

export function getServerDemoSnapshot() {
  return EMPTY_SNAPSHOT;
}

export function subscribeToDemoState(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === DEMO_STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function isDemoStorageUnavailable(snapshot: string) {
  return snapshot.startsWith(STORAGE_ERROR_PREFIX);
}

export function readDemoState(snapshot: string): DemoState {
  const raw = snapshot.startsWith(STORAGE_ERROR_PREFIX)
    ? snapshot.slice(STORAGE_ERROR_PREFIX.length)
    : snapshot;
  return parseDemoState(raw) ?? initialDemoState;
}

export function updateDemoWishes(
  update: (current: DemoState["wishes"]) => DemoState["wishes"],
) {
  const current = readDemoState(getDemoSnapshot());
  const serialized = JSON.stringify({ wishes: update(current.wishes) });
  memorySnapshot = serialized;

  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, serialized);
  } catch (error) {
    if (!(error instanceof DOMException)) throw error;
    memorySnapshot = serialized;
  }

  for (const listener of listeners) listener();
}

export function resetDemoWishes() {
  updateDemoWishes(() => initialDemoState.wishes);
}
