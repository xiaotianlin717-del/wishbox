import Image from "next/image";
import Link from "next/link";
import { getSessionUser } from "@/lib/server/session";
import { previewInvitation, type InvitationPreview } from "@/lib/server/invitations";
import { AppError } from "@/lib/server/errors";
import { InviteAccept } from "@/components/app/invite-accept";
import { boxEmblemClass, boxTypeEmblem, boxTypeLabel, formatDate } from "@/lib/format";

export const metadata = { title: "接受邀请｜WishBox" };

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let preview: InvitationPreview | null = null;
  let errorMessage: string | null = null;
  try {
    preview = previewInvitation(token);
  } catch (error) {
    if (error instanceof AppError) errorMessage = error.message;
    else throw error;
  }
  const user = await getSessionUser();
  const next = encodeURIComponent(`/invite/${token}`);

  return (
    <div className="share-page">
      <Link className="brand" href="/" aria-label="WishBox 首页">
        <Image src="/brand/wishbox-mark.svg" width={36} height={36} alt="" priority />
        <span>WishBox<span className="brand-dot">.</span></span>
      </Link>
      <div className="card card-pad invite-card">
        {preview ? (
          <>
            <span className={`box-emblem ${boxEmblemClass(preview.boxType)}`} aria-hidden="true">{boxTypeEmblem(preview.boxType)}</span>
            <h1>邀请你加入「{preview.boxName}」</h1>
            <p>{preview.ownerNickname} 邀请你一起把想做的事放进这个小盒子。</p>
            <div className="invite-meta">
              <span>{boxTypeLabel(preview.boxType)}</span>
              <span>成员 {preview.memberCount} / {preview.memberLimit}</span>
              <span>邀请有效期至 {formatDate(preview.expiresAt)}</span>
            </div>
            {user ? (
              <InviteAccept token={token} />
            ) : (
              <div className="stack" style={{ gap: 10 }}>
                <div className="alert alert-info">登录或注册后即可接受邀请并加入愿望盒。</div>
                <Link className="btn btn-primary btn-block" href={`/login?next=${next}`}>登录后加入</Link>
                <Link className="btn btn-outline btn-block" href={`/register?next=${next}`}>注册新账号</Link>
              </div>
            )}
            <p className="tiny muted" style={{ marginTop: 14 }}>邀请链接包含一次性凭证，请不要转发给不相关的人。</p>
          </>
        ) : (
          <>
            <span className={`box-emblem`} aria-hidden="true">✕</span>
            <h1>邀请无法使用</h1>
            <p>{errorMessage ?? "邀请链接无效。"}</p>
            <Link className="btn btn-outline btn-block" href="/">返回首页</Link>
          </>
        )}
      </div>
    </div>
  );
}
