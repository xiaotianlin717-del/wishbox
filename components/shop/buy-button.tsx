"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function BuyButton({ productId, priceLabel }: { productId: string; priceLabel: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function buy() {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const key = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `order-${Date.now()}`;
      const res = await fetch("/api/v1/orders", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", "Idempotency-Key": key },
        body: JSON.stringify({ productId, idempotencyKey: key }),
      });
      const json = (await res.json().catch(() => null)) as
        | { data?: { id: string }; error?: { message?: string } }
        | null;
      if (!res.ok || !json?.data) {
        setError(json?.error?.message ?? "创建订单失败。");
        return;
      }
      const payRes = await fetch(`/api/v1/orders/${json.data.id}/pay`, { method: "POST", credentials: "same-origin" });
      const payJson = (await payRes.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (!payRes.ok) {
        setError(payJson?.error?.message ?? "支付失败，可在订单页重试。");
        return;
      }
      router.push("/orders");
      router.refresh();
    } catch {
      setError("网络中断，请检查连接后重试。");
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <button type="button" className="btn btn-primary btn-block" onClick={buy} disabled={pending}>
        {pending ? "正在处理…" : `购买 · ${priceLabel}`}
      </button>
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}
