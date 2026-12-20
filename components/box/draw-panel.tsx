"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export interface DrawWish {
  id: string;
  title: string;
  description: string;
  category: string;
  visibility: string;
  status: string;
}

const CONFETTI = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2;
  const distance = 90 + (i % 4) * 26;
  return {
    dx: `${Math.round(Math.cos(angle) * distance)}px`,
    dy: `${Math.round(Math.sin(angle) * distance - 20)}px`,
    rot: `${(i % 2 === 0 ? 1 : -1) * (120 + i * 22)}deg`,
    glyph: ["✦", "✿", "♡", "✳"][i % 4],
    delay: `${(i % 5) * 20}ms`,
  };
});

export function DrawPanel({
  boxId,
  activeWish,
  pendingCount,
  boxType,
  hasAnyDraw,
  archived,
}: {
  boxId: string;
  activeWish: DrawWish | null;
  pendingCount: number;
  boxType: string;
  hasAnyDraw: boolean;
  archived: boolean;
}) {
  const router = useRouter();
  const [wish, setWish] = useState<DrawWish | null>(activeWish);
  const [drawing, setDrawing] = useState(false);
  const [flipped, setFlipped] = useState(Boolean(activeWish));
  const [burst, setBurst] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionPending, setActionPending] = useState<string | null>(null);

  async function draw() {
    if (drawing || wish || archived) return;
    setError(null);
    setDrawing(true);
    setFlipped(false);
    const key = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `k-${Date.now()}`;
    try {
      const [res] = await Promise.all([
        fetch(`/api/v1/boxes/${boxId}/draw`, {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json", "Idempotency-Key": key },
          body: JSON.stringify({ idempotencyKey: key }),
        }),
        new Promise((resolve) => setTimeout(resolve, 650)),
      ]);
      const json = (await res.json().catch(() => null)) as
        | { data?: { wish: DrawWish }; error?: { message?: string } }
        | null;
      if (!res.ok || !json?.data) {
        setError(json?.error?.message ?? "抽取失败，请稍后再试。");
        setDrawing(false);
        return;
      }
      setWish(json.data.wish);
      setBurst(true);
      window.setTimeout(() => setFlipped(true), 90);
      window.setTimeout(() => setBurst(false), 1150);
      router.refresh();
    } catch {
      setError("网络中断，请检查连接后重试。");
    } finally {
      setDrawing(false);
    }
  }

  async function act(action: "start" | "skip") {
    if (!wish || actionPending) return;
    setActionPending(action);
    setError(null);
    try {
      const res = await fetch(`/api/v1/wishes/${wish.id}/${action}`, { method: "POST", credentials: "same-origin" });
      const json = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (!res.ok) {
        setError(json?.error?.message ?? "操作失败。");
        return;
      }
      if (action === "start") {
        router.push(`/boxes/${boxId}/wishes/${wish.id}`);
      } else {
        setWish(null);
        setFlipped(false);
        router.refresh();
      }
    } catch {
      setError("网络中断，请稍后重试。");
    } finally {
      setActionPending(null);
    }
  }

  return (
    <div className={`draw-app-stage ${drawing ? "is-drawing" : ""}`}>
      <span className="draw-app-spark one" aria-hidden="true">✦</span>
      <span className="draw-app-spark two" aria-hidden="true">✿</span>
      {burst && (
        <div className="confetti-burst" aria-hidden="true">
          {CONFETTI.map((piece, index) => (
            <span
              key={index}
              style={{
                ["--dx" as string]: piece.dx,
                ["--dy" as string]: piece.dy,
                ["--rot" as string]: piece.rot,
                animationDelay: piece.delay,
              }}
            >
              {piece.glyph}
            </span>
          ))}
        </div>
      )}

      <div className="draw-app-card-wrap" style={{ textAlign: "center" }}>
        <div className="draw-app-kicker muted tiny" style={{ letterSpacing: 1.5 }}>
          {drawing ? "愿望盒正在轻轻晃动…" : wish ? "THE NEXT LITTLE ADVENTURE" : "一份小小的期待"}
        </div>
        <div className={`draw-app-card ${flipped ? "flipped" : ""}`} aria-live="polite" style={{ marginTop: 14 }}>
          <div className="draw-app-inner">
            <div className="draw-app-face">
              <span className="draw-app-kicker">WISHBOX</span>
              <span className="draw-box-icon" style={{ fontSize: 46, color: "var(--rose)" }} aria-hidden="true">♡</span>
              <h3 style={{ fontSize: 17, fontWeight: 500 }}>{drawing ? "正在为你们挑选…" : "把一点期待，交给今天。"}</h3>
            </div>
            <div className="draw-app-face back">
              <span className="draw-app-kicker">{wish?.category || "WISH"}</span>
              <h3>{wish?.title ?? ""}</h3>
              {wish?.description && <p>{wish.description}</p>}
              <span style={{ color: "var(--rose)", fontSize: 18 }} aria-hidden="true">♡</span>
            </div>
          </div>
        </div>
      </div>

      {wish ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
          <div className="draw-app-result-actions">
            {wish.status === "selected" && (
              <>
                <button type="button" className="btn btn-primary" onClick={() => act("start")} disabled={actionPending !== null}>
                  {actionPending === "start" ? "正在开始…" : "▷ 开始完成"}
                </button>
                <button type="button" className="btn btn-outline" onClick={() => act("skip")} disabled={actionPending !== null}>
                  {actionPending === "skip" ? "处理中…" : "暂时跳过"}
                </button>
              </>
            )}
            {wish.status === "in_progress" && (
              <Link className="btn btn-primary" href={`/boxes/${boxId}/wishes/${wish.id}/complete`}>✓ 完成并提交</Link>
            )}
            {wish.status === "awaiting_confirmation" && (
              <Link className="btn btn-primary" href={`/boxes/${boxId}/wishes/${wish.id}`}>查看完成确认</Link>
            )}
            <Link className="btn btn-ghost" href={`/boxes/${boxId}/wishes/${wish.id}`}>查看详情</Link>
          </div>
          <p className="draw-app-skip-note">喜欢这个安排吗？一切都可以按你们的节奏来，也可以先跳过。</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
          <button type="button" className="btn btn-primary draw-app-cta" onClick={draw} disabled={drawing || pendingCount === 0 || archived}>
            <span aria-hidden="true">{drawing ? "✳" : "✦"}</span>
            {drawing ? "正在抽取…" : pendingCount === 0 ? "还没有可抽取的愿望" : "随机抽取一张"}
          </button>
          <p className="draw-app-skip-note">
            {archived
              ? "愿望盒已归档，无法继续抽取。"
              : boxType === "couple" && !hasAnyDraw
                ? "情侣愿望盒首次抽取前，需要双方都至少添加一个愿望。"
                : `当前有 ${pendingCount} 个待抽取愿望，每个机会均等。`}
          </p>
        </div>
      )}

      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}
