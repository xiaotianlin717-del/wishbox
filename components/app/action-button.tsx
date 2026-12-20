"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

interface ActionButtonProps {
  endpoint: string;
  method?: "POST" | "PATCH" | "DELETE" | "PUT";
  body?: unknown;
  headers?: Record<string, string>;
  label: ReactNode;
  pendingLabel?: string;
  className?: string;
  confirmText?: string;
  redirectTo?: string;
  ariaPressed?: boolean;
  title?: string;
}

export function ActionButton({
  endpoint,
  method = "POST",
  body,
  headers,
  label,
  pendingLabel = "处理中…",
  className = "btn btn-outline btn-sm",
  confirmText,
  redirectTo,
  ariaPressed,
  title,
}: ActionButtonProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    if (pending) return;
    if (confirmText && !window.confirm(confirmText)) return;
    setPending(true);
    setError(null);
    try {
      const res = await fetch(endpoint, {
        method,
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", ...(headers ?? {}) },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const json = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (!res.ok) {
        setError(json?.error?.message ?? "操作失败，请稍后再试。");
        return;
      }
      if (redirectTo) {
        router.push(redirectTo);
      }
      router.refresh();
    } catch {
      setError("网络中断，请检查连接后重试。");
    } finally {
      setPending(false);
    }
  }

  return (
    <span className="action-wrap">
      <button
        type="button"
        className={className}
        onClick={handleClick}
        disabled={pending}
        aria-pressed={ariaPressed}
        title={title}
      >
        {pending ? pendingLabel : label}
      </button>
      {error && <span className="action-error" role="alert">{error}</span>}
    </span>
  );
}
