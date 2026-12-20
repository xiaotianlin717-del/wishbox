"use client";

import { useState } from "react";

export function CopyButton({ text, label = "复制链接", className = "btn btn-outline btn-sm" }: { text: string; label?: string; className?: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button type="button" className={className} onClick={copy}>
      {copied ? "已复制 ✓" : label}
    </button>
  );
}
