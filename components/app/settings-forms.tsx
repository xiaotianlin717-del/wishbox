"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export function ProfileForm({ initialNickname, email, emailVerified }: { initialNickname: string; email: string; emailVerified: boolean }) {
  const router = useRouter();
  const [nickname, setNickname] = useState(initialNickname);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaved(false);
    setPending(true);
    try {
      const res = await fetch("/api/v1/me", {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nickname }),
      });
      const json = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (!res.ok) {
        setError(json?.error?.message ?? "保存失败。");
        return;
      }
      setSaved(true);
      router.refresh();
    } catch {
      setError("网络中断，请稍后重试。");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="card card-pad" onSubmit={submit} noValidate>
      <h2 className="card-title">个人资料</h2>
      <div className="field">
        <label htmlFor="profile-nickname">昵称</label>
        <input id="profile-nickname" className="input" value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={24} required />
      </div>
      <div className="field">
        <label>登录邮箱</label>
        <input className="input" value={email} readOnly disabled />
        <span className="field-hint">
          邮箱验证状态：{emailVerified ? "已验证 ✓" : "未验证（本地演示环境未接入邮件发送服务）"}
        </span>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      {saved && <p className="form-success">已保存 ✓</p>}
      <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? "保存中…" : "保存资料"}</button>
    </form>
  );
}

export function PasswordForm() {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      const res = await fetch("/api/v1/me/password", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const json = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (!res.ok) {
        setError(json?.error?.message ?? "修改失败。");
        return;
      }
      router.push("/login");
      router.refresh();
    } catch {
      setError("网络中断，请稍后重试。");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="card card-pad" onSubmit={submit} noValidate>
      <h2 className="card-title">修改密码</h2>
      <p className="muted small" style={{ marginTop: -6 }}>修改密码后，所有设备上的登录状态都会失效，需要重新登录。</p>
      <div className="field">
        <label htmlFor="pwd-current">当前密码</label>
        <input id="pwd-current" className="input" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required autoComplete="current-password" />
      </div>
      <div className="field">
        <label htmlFor="pwd-new">新密码</label>
        <input id="pwd-new" className="input" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} minLength={8} required autoComplete="new-password" />
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button type="submit" className="btn btn-outline" disabled={pending}>{pending ? "提交中…" : "修改密码"}</button>
    </form>
  );
}

interface Preferences {
  emailNotifications: boolean;
  pushNotifications: boolean;
  marketing: boolean;
  theme: string;
  surpriseDefault: boolean;
}

export function PreferencesForm({ initial }: { initial: Preferences }) {
  const [prefs, setPrefs] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function update(patch: Partial<Preferences>) {
    setError(null);
    setSaved(false);
    const next = { ...prefs, ...patch };
    setPrefs(next);
    try {
      const res = await fetch("/api/v1/me/preferences", {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!res.ok) {
        const json = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
        setError(json?.error?.message ?? "保存失败。");
        setPrefs(prefs);
        return;
      }
      setSaved(true);
    } catch {
      setError("网络中断，请稍后重试。");
      setPrefs(prefs);
    }
  }

  const rows: { key: keyof Preferences; title: string; desc: string }[] = [
    { key: "emailNotifications", title: "邮件通知", desc: "接收邀请、抽取、完成确认等关键提醒。" },
    { key: "pushNotifications", title: "站内通知", desc: "在通知中心接收新的提醒。" },
    { key: "marketing", title: "产品更新与活动", desc: "接收 WishBox 的新功能与活动消息（默认关闭）。" },
  ];

  return (
    <div className="card card-pad">
      <h2 className="card-title">通知与偏好</h2>
      {rows.map((row) => (
        <div className="switch-row" key={row.key}>
          <div>
            <strong>{row.title}</strong>
            <span>{row.desc}</span>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={Boolean(prefs[row.key])}
              onChange={(e) => update({ [row.key]: e.target.checked } as Partial<Preferences>)}
              aria-label={row.title}
            />
            <span className="switch-track" />
          </label>
        </div>
      ))}
      <div className="switch-row">
        <div>
          <strong>新愿望默认惊喜模式</strong>
          <span>仅作为前端默认选项，实际可见性仍以服务端校验为准。</span>
        </div>
        <label className="switch">
          <input
            type="checkbox"
            checked={prefs.surpriseDefault}
            onChange={(e) => update({ surpriseDefault: e.target.checked })}
            aria-label="新愿望默认惊喜模式"
          />
          <span className="switch-track" />
        </label>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      {saved && <p className="form-success">偏好已保存 ✓</p>}
    </div>
  );
}
