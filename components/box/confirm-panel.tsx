"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function ConfirmPanel({
  completionId,
  status,
  canConfirm,
  isSubmitter,
  memoryCardId,
}: {
  completionId: string;
  status: "pending" | "confirmed" | "withdrawn";
  canConfirm: boolean;
  isSubmitter: boolean;
  memoryCardId: string | null;
}) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    if (pending) return;
    setPending("confirm");
    setError(null);
    try {
      const res = await fetch(`/api/v1/completions/${completionId}/confirm`, { method: "POST", credentials: "same-origin" });
      const json = (await res.json().catch(() => null)) as
        | { data?: { status: string; memoryCardId: string | null }; error?: { message?: string } }
        | null;
      if (!res.ok) {
        setError(json?.error?.message ?? "确认失败。");
        return;
      }
      if (json?.data?.status === "confirmed" && json.data.memoryCardId) {
        router.push(`/memories/${json.data.memoryCardId}`);
      } else {
        router.refresh();
      }
    } catch {
      setError("网络中断，请稍后重试。");
    } finally {
      setPending(null);
    }
  }

  async function withdraw() {
    if (pending) return;
    if (!window.confirm("确定撤回这份完成申请吗？愿望会回到进行中状态。")) return;
    setPending("withdraw");
    setError(null);
    try {
      const res = await fetch(`/api/v1/completions/${completionId}/withdraw`, { method: "POST", credentials: "same-origin" });
      const json = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (!res.ok) {
        setError(json?.error?.message ?? "撤回失败。");
        return;
      }
      router.refresh();
    } catch {
      setError("网络中断，请稍后重试。");
    } finally {
      setPending(null);
    }
  }

  return (
    <div>
      <div className="page-actions">
        {status === "pending" && canConfirm && (
          <button type="button" className="btn btn-primary" onClick={confirm} disabled={pending !== null}>
            {pending === "confirm" ? "正在确认…" : "✓ 确认完成"}
          </button>
        )}
        {status === "pending" && isSubmitter && (
          <button type="button" className="btn btn-outline" onClick={withdraw} disabled={pending !== null}>
            {pending === "withdraw" ? "正在撤回…" : "撤回申请"}
          </button>
        )}
        {status === "confirmed" && memoryCardId && (
          <Link className="btn btn-primary" href={`/memories/${memoryCardId}`}>❀ 查看纪念卡片</Link>
        )}
      </div>
      {status === "pending" && !canConfirm && !isSubmitter && (
        <p className="muted small" style={{ marginTop: 8 }}>这份完成申请不需要你确认，等待需要确认的成员处理即可。</p>
      )}
      {status === "withdrawn" && <p className="muted small" style={{ marginTop: 8 }}>这份完成申请已被提交者撤回。</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}
