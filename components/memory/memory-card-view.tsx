"use client";

import { useState } from "react";
import { CopyButton } from "@/components/app/copy-button";
import { QrCode } from "@/components/app/qr-code";
import { formatDate, formatDateTime } from "@/lib/format";

interface CardData {
  id: string;
  boxName: string;
  theme: string;
  title: string;
  description: string;
  date: string;
  photo: string;
  participants: { id: string; nickname: string; avatarColor: string }[];
}

interface ThemeItem {
  id: string;
  name: string;
  free: boolean;
  unlocked: boolean;
}

interface ShareItem {
  id: string;
  expiresAt: string;
  status: "active" | "expired" | "revoked";
}

const PALETTES: Record<string, { bg: [string, string]; text: string; sub: string; accent: string; placeholder: [string, string] }> = {
  cream: { bg: ["#fbf2e8", "#f3e4d3"], text: "#5a4638", sub: "#8a6f5c", accent: "#c98a76", placeholder: ["#e9c3aa", "#d7b18f"] },
  sakura: { bg: ["#fdeff1", "#f7d9df"], text: "#6f3f4a", sub: "#9a6b76", accent: "#d98a9a", placeholder: ["#f0b9c3", "#e39aab"] },
  forest: { bg: ["#eaf2e6", "#d5e2cf"], text: "#354a33", sub: "#5c7358", accent: "#7d9a74", placeholder: ["#a9c19f", "#8aa87f"] },
  starry: { bg: ["#2f3556", "#1b1f34"], text: "#f4ecd9", sub: "#c7bfd8", accent: "#e9c98a", placeholder: ["#4b537c", "#2c3152"] },
  minimal: { bg: ["#ffffff", "#f6f3ef"], text: "#2f2a26", sub: "#7b736c", accent: "#c98a76", placeholder: ["#e8e1da", "#d8cfc6"] },
  polaroid: { bg: ["#f7f3eb", "#ebe4d8"], text: "#413b34", sub: "#7c7165", accent: "#c99a6f", placeholder: ["#d8c7af", "#c4b096"] },
  seaside: { bg: ["#e8f3f5", "#cfe4e8"], text: "#2c4c54", sub: "#55767e", accent: "#6f9fa8", placeholder: ["#a9cfd6", "#8cbcc5"] },
};

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image load failed"));
    img.src = src;
  });
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let current = "";
  for (const char of Array.from(text)) {
    if (char === "\n") {
      lines.push(current);
      current = "";
      continue;
    }
    const next = current + char;
    if (ctx.measureText(next).width > maxWidth && current) {
      lines.push(current);
      current = char;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function MemoryCardView({
  card,
  themes,
  initialShares,
}: {
  card: CardData;
  themes: ThemeItem[];
  initialShares: ShareItem[];
}) {
  const [theme, setTheme] = useState(card.theme);
  const [shares, setShares] = useState<ShareItem[]>(initialShares);
  const [error, setError] = useState<string | null>(null);
  const [createdUrl, setCreatedUrl] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [sharePending, setSharePending] = useState(false);

  async function changeTheme(next: string) {
    const prev = theme;
    setTheme(next);
    setError(null);
    try {
      const res = await fetch(`/api/v1/memories/${card.id}`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme: next }),
      });
      if (!res.ok) {
        const json = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
        setError(json?.error?.message ?? "切换主题失败。");
        setTheme(prev);
      }
    } catch {
      setError("网络中断，请稍后重试。");
      setTheme(prev);
    }
  }

  async function createShare() {
    if (sharePending) return;
    setSharePending(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/memories/${card.id}/shares`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expiresInDays: 7 }),
      });
      const json = (await res.json().catch(() => null)) as
        | { data?: { token: string; link: ShareItem }; error?: { message?: string } }
        | null;
      if (!res.ok || !json?.data) {
        setError(json?.error?.message ?? "生成分享链接失败。");
        return;
      }
      setShares((prev) => [json.data!.link, ...prev]);
      setCreatedUrl(`${window.location.origin}/share/${json.data.token}`);
    } catch {
      setError("网络中断，请稍后重试。");
    } finally {
      setSharePending(false);
    }
  }

  async function revokeShare(linkId: string) {
    if (!window.confirm("确定撤销这个分享链接吗？")) return;
    setError(null);
    try {
      const res = await fetch(`/api/v1/memories/${card.id}/shares/${linkId}`, { method: "DELETE", credentials: "same-origin" });
      if (!res.ok) {
        const json = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
        setError(json?.error?.message ?? "撤销失败。");
        return;
      }
      setShares((prev) => prev.map((item) => (item.id === linkId ? { ...item, status: "revoked" } : item)));
    } catch {
      setError("网络中断，请稍后重试。");
    }
  }

  async function exportPng() {
    if (exporting) return;
    setExporting(true);
    setError(null);
    try {
      const W = 900;
      const H = 1200;
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("canvas unavailable");
      const palette = PALETTES[theme] ?? PALETTES.cream;

      const gradient = ctx.createLinearGradient(0, 0, 0, H);
      gradient.addColorStop(0, palette.bg[0]);
      gradient.addColorStop(1, palette.bg[1]);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = palette.accent + "66";
      ctx.lineWidth = 3;
      ctx.strokeRect(28, 28, W - 56, H - 56);

      ctx.fillStyle = palette.sub;
      ctx.font = '500 22px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = "left";
      ctx.fillText("WISHBOX · 愿望交换盒", 70, 86);
      ctx.textAlign = "right";
      ctx.fillText(formatDate(card.date), W - 70, 86);

      // photo area
      const px = 70;
      const py = 120;
      const pw = W - 140;
      const ph = 430;
      ctx.save();
      if (typeof ctx.roundRect === "function") {
        ctx.beginPath();
        ctx.roundRect(px, py, pw, ph, 18);
        ctx.clip();
      } else {
        ctx.beginPath();
        ctx.rect(px, py, pw, ph);
        ctx.clip();
      }
      let drewPhoto = false;
      if (card.photo) {
        try {
          const img = await loadImage(card.photo);
          const scale = Math.max(pw / img.width, ph / img.height);
          const dw = img.width * scale;
          const dh = img.height * scale;
          ctx.drawImage(img, px + (pw - dw) / 2, py + (ph - dh) / 2, dw, dh);
          drewPhoto = true;
        } catch {
          drewPhoto = false;
        }
      }
      if (!drewPhoto) {
        const pg = ctx.createLinearGradient(px, py, px + pw, py + ph);
        pg.addColorStop(0, palette.placeholder[0]);
        pg.addColorStop(1, palette.placeholder[1]);
        ctx.fillStyle = pg;
        ctx.fillRect(px, py, pw, ph);
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        ctx.font = 'georgia, serif';
        ctx.textAlign = "center";
        ctx.fillText("♡", W / 2, py + ph / 2 + 34);
      }
      ctx.restore();

      // title
      ctx.fillStyle = palette.text;
      ctx.textAlign = "center";
      ctx.font = '700 52px "PingFang SC", "Microsoft YaHei", "Noto Serif CJK SC", serif';
      const titleLines = wrapText(ctx, card.title, W - 180).slice(0, 2);
      let y = 626;
      for (const line of titleLines) {
        ctx.fillText(line, W / 2, y);
        y += 64;
      }

      // description
      ctx.fillStyle = palette.sub;
      ctx.font = '400 27px "PingFang SC", "Microsoft YaHei", sans-serif';
      const descLines = wrapText(ctx, card.description, W - 200).slice(0, 5);
      if (titleLines.length === 1) y += 8;
      for (const line of descLines) {
        ctx.fillText(line, W / 2, y);
        y += 42;
      }

      // footer
      ctx.strokeStyle = palette.accent + "55";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(140, H - 176);
      ctx.lineTo(W - 140, H - 176);
      ctx.stroke();
      ctx.fillStyle = palette.accent;
      ctx.font = '600 28px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText("♡", W / 2, H - 124);
      ctx.fillStyle = palette.sub;
      ctx.font = '400 22px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(card.participants.map((p) => p.nickname).join(" · ") || card.boxName, W / 2, H - 84);
      ctx.font = 'italic 400 20px georgia, serif';
      ctx.fillText("一段被 WishBox 收藏的回忆", W / 2, H - 50);

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("export failed");
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `wishbox-memory-${card.id.slice(0, 8)}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      setError("导出图片失败，请更换浏览器后重试。");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="memory-stage">
      <div className="memory-preview-wrap">
        <div className={`mc mc-theme-${theme}`}>
          <div className="mc-head">
            <span className="mc-brand">♡ WishBox</span>
            <span>{formatDate(card.date)}</span>
          </div>
          {card.photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="mc-photo" src={card.photo} alt="纪念照片" />
          ) : (
            <div className="mc-photo mc-photo-placeholder" aria-hidden="true">✿</div>
          )}
          <h2 className="mc-title">{card.title}</h2>
          <p className="mc-desc">{card.description}</p>
          <div className="mc-foot">
            <span className="mc-date">{card.boxName} · {formatDate(card.date)}</span>
            <span className="mc-people">{card.participants.map((p) => p.nickname).join(" · ") || "共同完成"}</span>
            <span className="mc-quote">一段被 WishBox 收藏的回忆</span>
          </div>
        </div>
      </div>

      <div className="stack">
        <div className="card card-pad">
          <h2 className="card-title">选择纪念卡主题</h2>
          <div className="memory-theme-list">
            {themes.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`memory-theme-chip ${theme === item.id ? "active" : ""}`}
                onClick={() => changeTheme(item.id)}
                disabled={!item.unlocked}
                title={item.unlocked ? item.name : "购买高级纪念包后解锁"}
              >
                {item.name}{item.unlocked ? "" : " 🔒"}
              </button>
            ))}
          </div>
          <div className="page-actions">
            <button type="button" className="btn btn-primary" onClick={exportPng} disabled={exporting}>
              {exporting ? "正在生成图片…" : "导出高清 PNG"}
            </button>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
        </div>

        <div className="card card-pad">
          <h2 className="card-title">分享链接</h2>
          <p className="muted small" style={{ marginTop: -6 }}>生成一个 7 天内有效的只读链接，收到链接的人可以看到这张纪念卡片。</p>
          <div className="page-actions" style={{ marginBottom: 12 }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={createShare} disabled={sharePending}>
              {sharePending ? "生成中…" : "生成分享链接"}
            </button>
          </div>

          {createdUrl && (
            <div className="invite-created" style={{ marginTop: 0, marginBottom: 12 }}>
              <div className="qr-box" style={{ marginBottom: 10 }}>
                <QrCode value={createdUrl} size={152} />
              </div>
              <div className="invite-link-box">
                <input className="input" readOnly value={createdUrl} aria-label="分享链接" />
                <CopyButton text={createdUrl} />
              </div>
            </div>
          )}

          {shares.length === 0 ? (
            <p className="muted small">还没有分享链接。</p>
          ) : (
            <div className="memory-share-list">
              {shares.map((share) => (
                <div className="memory-share-row" key={share.id}>
                  <span>
                    <span className={`badge ${share.status === "active" ? "badge-sage" : share.status === "expired" ? "badge-muted" : "badge-muted"}`}>
                      {share.status === "active" ? "有效" : share.status === "expired" ? "已过期" : "已撤销"}
                    </span>{" "}
                    <span className="muted tiny">有效期至 {formatDateTime(share.expiresAt)}</span>
                  </span>
                  {share.status === "active" && (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => revokeShare(share.id)}>撤销</button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
