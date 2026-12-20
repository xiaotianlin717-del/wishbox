import Image from "next/image";
import Link from "next/link";
import { getSharedCard } from "@/lib/server/memories";
import { AppError } from "@/lib/server/errors";
import { formatDate } from "@/lib/format";

export const metadata = { title: "一张纪念卡片｜WishBox" };

export default async function SharePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let card = null;
  let errorMessage: string | null = null;
  try {
    card = getSharedCard(token);
  } catch (error) {
    if (error instanceof AppError) errorMessage = error.message;
    else throw error;
  }

  return (
    <div className="share-page">
      <Link className="brand" href="/" aria-label="WishBox 首页">
        <Image src="/brand/wishbox-mark.svg" width={36} height={36} alt="" priority />
        <span>WishBox<span className="brand-dot">.</span></span>
      </Link>

      {card ? (
        <div className={`mc mc-theme-${card.theme}`} style={{ maxWidth: 380 }}>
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
      ) : (
        <div className="card card-pad invite-card">
          <span className="box-emblem" aria-hidden="true">✕</span>
          <h1>分享链接无法查看</h1>
          <p>{errorMessage ?? "分享链接无效。"}</p>
          <Link className="btn btn-outline btn-block" href="/">返回首页</Link>
        </div>
      )}

      <p className="tiny muted" style={{ textAlign: "center", maxWidth: 380, lineHeight: 1.8 }}>
        这是一张通过只读分享链接展示的纪念卡片。链接由愿望盒成员生成，可随时在 WishBox 中撤销。
      </p>
    </div>
  );
}
