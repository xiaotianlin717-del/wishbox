"use client";

import { useState, type FormEvent } from "react";
import { CopyButton } from "@/components/app/copy-button";
import { QrCode } from "@/components/app/qr-code";
import { formatDate, roleLabel } from "@/lib/format";

export interface InvitationView {
  id: string;
  tokenPreview: string;
  role: string;
  expiresAt: string;
  maxUses: number;
  uses: number;
  revokedAt: string | null;
  createdAt: string;
  status: "active" | "revoked" | "expired" | "exhausted";
}

interface CreatedInvitation {
  id: string;
  tokenPreview: string;
  url: string;
  expiresAt: string;
}

export function InvitationManager({
  boxId,
  initialInvitations,
  memberLimit,
  memberCount,
}: {
  boxId: string;
  initialInvitations: InvitationView[];
  memberLimit: number;
  memberCount: number;
}) {
  const [invitations, setInvitations] = useState(initialInvitations);
  const [created, setCreated] = useState<CreatedInvitation[]>([]);
  const [expiresInDays, setExpiresInDays] = useState(7);
  const [maxUses, setMaxUses] = useState(1);
  const [role, setRole] = useState("member");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const full = memberCount >= memberLimit;

  async function createInvitation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      const res = await fetch(`/api/v1/boxes/${boxId}/invitations`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expiresInDays, maxUses, role }),
      });
      const json = (await res.json().catch(() => null)) as
        | { data?: InvitationView & { token: string }; error?: { message?: string } }
        | null;
      if (!res.ok || !json?.data) {
        setError(json?.error?.message ?? "创建邀请失败。");
        return;
      }
      const { token, ...view } = json.data;
      setInvitations((prev) => [view, ...prev]);
      setCreated((prev) => [
        { id: view.id, tokenPreview: view.tokenPreview, url: `${window.location.origin}/invite/${token}`, expiresAt: view.expiresAt },
        ...prev,
      ]);
    } catch {
      setError("网络中断，请检查连接后重试。");
    } finally {
      setPending(false);
    }
  }

  async function revoke(invitationId: string) {
    if (!window.confirm("确定撤销这个邀请吗？撤销后链接立即失效。")) return;
    setError(null);
    try {
      const res = await fetch(`/api/v1/boxes/${boxId}/invitations/${invitationId}`, { method: "DELETE", credentials: "same-origin" });
      if (!res.ok) {
        const json = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
        setError(json?.error?.message ?? "撤销失败。");
        return;
      }
      setInvitations((prev) => prev.map((item) => (item.id === invitationId ? { ...item, status: "revoked", revokedAt: new Date().toISOString() } : item)));
      setCreated((prev) => prev.filter((item) => item.id !== invitationId));
    } catch {
      setError("网络中断，请稍后重试。");
    }
  }

  return (
    <div className="two-col">
      <section className="stack">
        <form className="card card-pad" onSubmit={createInvitation}>
          <h2 className="card-title">创建邀请</h2>
          {full && <div className="alert alert-warn" style={{ marginBottom: 12 }}>愿望盒成员已满（{memberCount}/{memberLimit}），新成员暂时无法加入。</div>}
          <div className="field-row">
            <div className="field">
              <label htmlFor="inv-expires">有效期</label>
              <select id="inv-expires" className="select" value={expiresInDays} onChange={(e) => setExpiresInDays(Number(e.target.value))}>
                <option value={1}>1 天</option>
                <option value={3}>3 天</option>
                <option value={7}>7 天</option>
                <option value={30}>30 天</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="inv-uses">可接受次数</label>
              <select id="inv-uses" className="select" value={maxUses} onChange={(e) => setMaxUses(Number(e.target.value))}>
                <option value={1}>1 次</option>
                <option value={3}>3 次</option>
                <option value={5}>5 次</option>
                <option value={10}>10 次</option>
              </select>
            </div>
          </div>
          <div className="field">
            <label htmlFor="inv-role">加入后的角色</label>
            <select id="inv-role" className="select" value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="member">普通成员</option>
              <option value="admin">管理员（可管理成员与邀请、编辑设置）</option>
            </select>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit" className="btn btn-primary" disabled={pending}>
            {pending ? "正在生成…" : "生成邀请链接与二维码"}
          </button>
          <p className="field-hint" style={{ marginTop: 10 }}>
            邀请令牌采用密码学安全随机数生成，服务端只保存其 SHA-256 摘要，完整令牌仅在创建时展示一次。
          </p>
        </form>

        {created.length > 0 && (
          <div className="card card-pad">
            <h2 className="card-title">刚创建的邀请（仅本次可见）</h2>
            <div className="stack">
              {created.map((item) => (
                <div key={item.id} className="invite-created" style={{ marginTop: 0 }}>
                  <div style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
                    <div className="qr-box"><QrCode value={item.url} size={150} /></div>
                    <div style={{ flex: 1, minWidth: 220 }}>
                      <div className="strong">邀请码 {item.tokenPreview}</div>
                      <div className="muted tiny" style={{ marginTop: 4 }}>有效期至 {formatDate(item.expiresAt)}</div>
                      <div className="invite-link-box">
                        <input className="input" readOnly value={item.url} aria-label="邀请链接" />
                        <CopyButton text={item.url} label="复制" />
                      </div>
                      <p className="muted tiny" style={{ margin: "8px 0 0", lineHeight: 1.7 }}>
                        也可以让对方直接扫描二维码。刷新页面后完整链接不会再次显示，需要时可重新生成。
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <aside className="stack">
        <div className="card card-pad">
          <h2 className="card-title">邀请记录</h2>
          {invitations.length === 0 ? (
            <p className="muted small">还没有创建过邀请。</p>
          ) : (
            <div className="list-stack">
              {invitations.map((item) => (
                <div className="list-row" key={item.id} style={{ padding: "11px 13px" }}>
                  <div className="list-row-main">
                    <span className="list-row-title">邀请码 {item.tokenPreview}</span>
                    <span className="list-row-sub">
                      <span className={`badge ${item.status === "active" ? "badge-sage" : item.status === "expired" ? "badge-amber" : "badge-muted"}`}>
                        {item.status === "active" ? "有效" : item.status === "revoked" ? "已撤销" : item.status === "expired" ? "已过期" : "已用完"}
                      </span>
                      <span>{roleLabel(item.role)}</span>
                      <span>{item.uses} / {item.maxUses} 次</span>
                      <span>至 {formatDate(item.expiresAt)}</span>
                    </span>
                  </div>
                  {item.status === "active" && (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => revoke(item.id)}>撤销</button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="card card-pad">
          <h2 className="card-title">邀请规则</h2>
          <p className="muted small" style={{ lineHeight: 1.9, margin: 0 }}>
            · 邀请链接有有效期和使用次数上限，用完后自动失效。<br />
            · 成员已满时无法接受邀请，避免超额加入。<br />
            · 已在盒子里的成员重复打开邀请链接不会重复加入，也不会消耗次数。<br />
            · 管理员可以撤销自己或他人创建的邀请。
          </p>
        </div>
      </aside>
    </div>
  );
}
