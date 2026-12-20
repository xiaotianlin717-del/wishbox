"use client";

import { useMemo, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import {
  chooseRandomWish,
} from "@/lib/demo-wishes";
import {
  getDemoSnapshot,
  getServerDemoSnapshot,
  isDemoStorageUnavailable,
  readDemoState,
  resetDemoWishes,
  subscribeToDemoState,
  updateDemoWishes,
} from "@/lib/demo-store";

function makeId() {
  return globalThis.crypto?.randomUUID?.() ?? `wish-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function WishMark({ children }: { children: ReactNode }) {
  return <span className="wish-mark" aria-hidden="true">{children}</span>;
}

export default function WishBoxDemo() {
  const snapshot = useSyncExternalStore(
    subscribeToDemoState,
    getDemoSnapshot,
    getServerDemoSnapshot,
  );
  const wishes = readDemoState(snapshot).wishes;
  const [draft, setDraft] = useState("");
  const [drawing, setDrawing] = useState(false);
  const [revealedId, setRevealedId] = useState<string | null>(null);
  const [flipped, setFlipped] = useState(false);
  const storageUnavailable = isDemoStorageUnavailable(snapshot);

  const pendingWishes = useMemo(
    () => wishes.filter((wish) => wish.status === "pending"),
    [wishes],
  );
  const completedWishes = useMemo(
    () => wishes.filter((wish) => wish.status === "completed"),
    [wishes],
  );
  const activeWish = wishes.find((wish) => wish.status === "selected") ?? null;
  const selectedWish = (revealedId ? wishes.find((wish) => wish.id === revealedId) : null) ?? activeWish;
  const selectedId = revealedId ?? activeWish?.id ?? null;

  function addWish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = draft.trim();
    if (!title || title.length > 60) return;
    updateDemoWishes((current) => [
      { id: makeId(), title, status: "pending", createdAt: new Date().toISOString().slice(0, 10) },
      ...current,
    ]);
    setDraft("");
  }

  function drawWish() {
    if (drawing || activeWish || pendingWishes.length === 0) return;
    const chosen = chooseRandomWish(wishes);
    if (!chosen) return;
    setDrawing(true);
    setFlipped(false);
    window.setTimeout(() => {
      updateDemoWishes((current) => current.map((wish) =>
        wish.id === chosen.id ? { ...wish, status: "selected" } : wish,
      ));
      setRevealedId(chosen.id);
      setDrawing(false);
      window.setTimeout(() => setFlipped(true), 120);
    }, 850);
  }

  function finishWish(status: "pending" | "completed") {
    if (!selectedId) return;
    updateDemoWishes((current) => current.map((wish) =>
      wish.id === selectedId ? { ...wish, status } : wish,
    ));
    setRevealedId(null);
    setFlipped(false);
  }

  function resetDemo() {
    resetDemoWishes();
    setRevealedId(null);
    setFlipped(false);
    setDraft("");
  }

  return (
    <div className="demo-board">
      <div className="demo-toolbar">
        <div className="demo-box-title">
          <div className="demo-box-icon" aria-hidden="true">♡</div>
          <div><strong>我们的周末清单</strong><span>两个人的小小约定</span></div>
        </div>
        <div className="demo-people" aria-label="演示成员：小满和阿屿">
          <span className="demo-person demo-person-one">满</span>
          <span className="demo-person demo-person-two">屿</span>
          <span className="demo-member-label">两位成员</span>
        </div>
      </div>

      <div className="demo-content">
        <section className="demo-wish-list" aria-labelledby="demo-wishes-heading">
          <div className="demo-list-heading">
            <div><p className="eyebrow">A FEW THINGS WE WISH FOR</p><h3 id="demo-wishes-heading">盒子里的愿望 <span>{pendingWishes.length}</span></h3></div>
            <button type="button" className="quiet-button" onClick={resetDemo}>重新开始</button>
          </div>
          <ul className="wish-list">
            {wishes.map((wish, index) => (
              <li className={`wish-row ${wish.status === "completed" ? "wish-row-completed" : ""}`} key={wish.id}>
                <WishMark>{wish.status === "completed" ? "✓" : ["✳", "♡", "☼", "✉"][index % 4]}</WishMark>
                <span className="wish-title">{wish.title}</span>
                <span className="wish-owner">{index % 2 === 0 ? "小满的愿望" : "阿屿的愿望"}</span>
                {wish.status === "completed" && <span className="wish-done-label">已收藏</span>}
              </li>
            ))}
            {pendingWishes.length === 0 && !selectedWish && (
              <li className="empty-wishes">愿望都实现啦，再加一个新的吧 ✿</li>
            )}
          </ul>

          <form className="add-wish-form" onSubmit={addWish}>
            <label className="visually-hidden" htmlFor="demo-wish-input">写下一件想一起做的事</label>
            <span aria-hidden="true">＋</span>
            <input
              id="demo-wish-input"
              maxLength={60}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="写下一件想一起做的事…"
              value={draft}
            />
            <button type="submit" disabled={!draft.trim()}>放进盒子</button>
          </form>

          <div className="demo-list-footer">
            <span><i className="status-dot" /> {pendingWishes.length} 个期待着被实现</span>
            <span>{completedWishes.length} 个小小纪念</span>
          </div>
        </section>

        <section className={`draw-stage ${drawing ? "draw-stage-active" : ""}`} aria-label="随机抽取愿望">
          <div className="draw-confetti draw-confetti-one" aria-hidden="true">✦</div>
          <div className="draw-confetti draw-confetti-two" aria-hidden="true">✿</div>
          <div className={`draw-card ${selectedWish ? "draw-card-revealed" : ""} ${flipped || (activeWish && !revealedId) ? "draw-card-flipped" : ""}`} aria-live="polite">
            <div className="draw-card-inner">
              <div className="draw-card-face draw-card-front">
                <span className="draw-card-stamp">♡</span>
                <span className="draw-card-front-label">{drawing ? "正在为你们挑选…" : "一份小小的期待"}</span>
                <span className="draw-card-front-doodle" aria-hidden="true">✳</span>
              </div>
              <div className="draw-card-face draw-card-back">
                <span className="draw-result-label">THE NEXT LITTLE ADVENTURE</span>
                <p>{selectedWish?.title ?? "把一点期待，交给今天。"}</p>
                <span className="draw-result-heart" aria-hidden="true">♡</span>
              </div>
            </div>
          </div>
          {selectedWish ? (
            <div className="draw-result-actions">
              <p>喜欢这个安排吗？一切都可以按你们的节奏来。</p>
              <div>
                <button type="button" className="button button-primary button-small" onClick={() => finishWish("completed")}>完成并收藏 <span aria-hidden="true">♡</span></button>
                <button type="button" className="button button-outline button-small" onClick={() => finishWish("pending")}>下次再做</button>
              </div>
            </div>
          ) : (
            <div className="draw-action">
              <p>{drawing ? "愿望盒正在轻轻晃动…" : "准备好一起打开了吗？"}</p>
              <button type="button" className="button button-primary draw-button" disabled={drawing || pendingWishes.length === 0} onClick={drawWish}>
                <span aria-hidden="true">{drawing ? "✳" : "✦"}</span> {drawing ? "正在抽取" : "随机抽取一张"}
              </button>
            </div>
          )}
        </section>

        <aside className="demo-memory-aside">
          <div className="mini-memory-card">
            <span className="mini-memory-date">04 · 05</span>
            <span className="mini-memory-drawing" aria-hidden="true">☂</span>
            <span className="mini-memory-title">在下雨天共撑一把伞</span>
            <span className="mini-memory-caption">一段已经收藏的回忆</span>
          </div>
          <p>完成的愿望，<br />都会变成一张小小纪念。</p>
          <span className="demo-aside-spark" aria-hidden="true">✳</span>
        </aside>
      </div>

      {storageUnavailable && (
        <p className="storage-warning" role="status">当前浏览器不允许本地保存；本次体验仍可继续，但刷新页面后内容会重置。</p>
      )}
    </div>
  );
}
