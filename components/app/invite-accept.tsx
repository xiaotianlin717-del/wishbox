"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function InviteAccept({ token }: { token: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function accept() {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/invitations/accept", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const json = (await res.json().catch(() => null)) as
        | { data?: { boxId: string; alreadyMember: boolean }; error?: { message?: string } }
        | null;
      if (!res.ok || !json?.data) {
        setError(json?.error?.message ?? "加入失败，请稍后再试。");
        return;
      }
      router.push(`/boxes/${json.data.boxId}`);
      router.refresh();
    } catch {
      setError("网络中断，请检查连接后重试。");
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <button type="button" className="btn btn-primary btn-block" onClick={accept} disabled={pending}>
        {pending ? "正在加入…" : "接受邀请并加入愿望盒"}
      </button>
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}
