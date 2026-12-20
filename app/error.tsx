"use client";

import { useEffect } from "react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("WishBox page boundary:", error.digest ?? error.name);
  }, [error]);

  return (
    <main className="policy-shell not-found-page">
      <p className="eyebrow">A SMALL PAUSE</p>
      <h1>愿望盒暂时没有打开。</h1>
      <p>刚才发生了一点意外。可以试着重新加载这部分内容，或回到首页继续体验。</p>
      <button className="button button-primary" onClick={reset} type="button">再试一次 <span aria-hidden="true">↻</span></button>
    </main>
  );
}
