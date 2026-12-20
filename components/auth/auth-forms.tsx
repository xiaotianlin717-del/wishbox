"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

// 在提交时（仅客户端）读取回跳地址，避免在预渲染阶段读取导致水合不一致。
function readNextPath(): string {
  if (typeof window === "undefined") return "/dashboard";
  const next = new URLSearchParams(window.location.search).get("next");
  if (next && next.startsWith("/") && !next.startsWith("//")) return next;
  return "/dashboard";
}

async function postJson(endpoint: string, body: unknown, method = "POST") {
  const res = await fetch(endpoint, {
    method,
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => null)) as
    | { data?: Record<string, unknown>; error?: { message?: string } }
    | null;
  if (!res.ok) throw new Error(json?.error?.message ?? "操作失败，请稍后再试。");
  return json?.data ?? {};
}

export function RegisterForm() {
  const router = useRouter();
  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      await postJson("/api/v1/auth/register", { nickname, email, password });
      router.push(readNextPath());
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "注册失败。");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="auth-card" onSubmit={submit} noValidate>
      <h1>创建你的愿望盒</h1>
      <p className="auth-sub">先创建一个账号，再和重要的人一起放进第一个愿望。</p>
      <div className="field">
        <label htmlFor="reg-nickname">昵称</label>
        <input id="reg-nickname" className="input" value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={24} required autoComplete="nickname" />
      </div>
      <div className="field">
        <label htmlFor="reg-email">邮箱</label>
        <input id="reg-email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
      </div>
      <div className="field">
        <label htmlFor="reg-password">密码</label>
        <input id="reg-password" className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} maxLength={72} required autoComplete="new-password" />
        <span className="field-hint">至少 8 个字符，建议包含字母与数字。</span>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button type="submit" className="btn btn-primary btn-block" disabled={pending}>
        {pending ? "正在创建…" : "创建账号"}
      </button>
      <p className="auth-foot">
        已经有账号了？<Link href="/login">直接登录</Link>
      </p>
    </form>
  );
}

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      await postJson("/api/v1/auth/login", { email, password });
      router.push(readNextPath());
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "登录失败。");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="auth-card" onSubmit={submit} noValidate>
      <h1>欢迎回来</h1>
      <p className="auth-sub">登录后继续你和小伙伴的愿望盒。</p>
      <div className="field">
        <label htmlFor="login-email">邮箱</label>
        <input id="login-email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
      </div>
      <div className="field">
        <label htmlFor="login-password">密码</label>
        <input id="login-password" className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button type="submit" className="btn btn-primary btn-block" disabled={pending}>
        {pending ? "正在登录…" : "登录"}
      </button>
      <p className="auth-foot">
        <Link href="/forgot-password">忘记密码？</Link> · 还没有账号？<Link href="/register">注册</Link>
      </p>
      <p className="auth-demo-note">首次使用？注册后会自动进入控制台。演示环境不发送真实邮件。</p>
    </form>
  );
}

export function ResetPasswordForm() {
  const [email, setEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [step, setStep] = useState<"request" | "confirm" | "done">("request");

  async function request(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setPending(true);
    try {
      const data = await postJson("/api/v1/auth/password-reset", { email });
      setMessage("如果该邮箱存在，重置链接已生成。");
      if (typeof data.resetToken === "string") {
        setResetToken(data.resetToken);
        setStep("confirm");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "请求失败。");
    } finally {
      setPending(false);
    }
  }

  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      await postJson("/api/v1/auth/password-reset", { token: resetToken, password }, "PUT");
      setStep("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "重置失败。");
    } finally {
      setPending(false);
    }
  }

  if (step === "done") {
    return (
      <div className="auth-card">
        <h1>密码已重置</h1>
        <p className="auth-sub">请使用新密码重新登录。</p>
        <Link className="btn btn-primary btn-block" href="/login">去登录</Link>
      </div>
    );
  }

  return (
    <div className="auth-card">
      <h1>找回密码</h1>
      {step === "request" ? (
        <form onSubmit={request} noValidate>
          <p className="auth-sub">输入注册时使用的邮箱，我们会为你生成重置凭证。</p>
          <div className="field">
            <label htmlFor="reset-email">邮箱</label>
            <input id="reset-email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          {message && <p className="form-success">{message}</p>}
          <button type="submit" className="btn btn-primary btn-block" disabled={pending}>
            {pending ? "正在生成…" : "获取重置凭证"}
          </button>
          <p className="auth-foot"><Link href="/login">返回登录</Link></p>
        </form>
      ) : (
        <form onSubmit={confirm} noValidate>
          <p className="auth-sub">本地演示环境未接入邮件服务，已直接填入重置凭证。</p>
          <div className="field">
            <label htmlFor="reset-token">重置凭证</label>
            <input id="reset-token" className="input" value={resetToken} onChange={(e) => setResetToken(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="reset-password">新密码</label>
            <input id="reset-password" className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} required autoComplete="new-password" />
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          {message && <p className="form-success">{message}</p>}
          <button type="submit" className="btn btn-primary btn-block" disabled={pending}>
            {pending ? "正在重置…" : "确认重置密码"}
          </button>
        </form>
      )}
    </div>
  );
}
