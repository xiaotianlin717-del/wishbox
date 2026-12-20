"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export function VerifyEmailClient({ token }: { token: string }) {
  const [state, setState] = useState<"pending" | "ok" | "error">("pending");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/v1/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const json = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
        if (!active) return;
        if (res.ok) {
          setState("ok");
        } else {
          setState("error");
          setMessage(json?.error?.message ?? "验证失败。");
        }
      })
      .catch(() => {
        if (!active) return;
        setState("error");
        setMessage("网络中断，请稍后重试。");
      });
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <div className="card card-pad invite-card">
      <span className="box-emblem" aria-hidden="true">{state === "ok" ? "✓" : state === "error" ? "✕" : "…"}</span>
      <h1>{state === "pending" ? "正在验证邮箱…" : state === "ok" ? "邮箱验证成功" : "验证失败"}</h1>
      <p>{state === "pending" ? "请稍候。" : state === "ok" ? "你的邮箱已经完成验证。" : message}</p>
      <Link className="btn btn-primary btn-block" href="/dashboard">前往控制台</Link>
    </div>
  );
}
