"use client";

import { useState, type FormEvent } from "react";

export function FeedbackForm() {
  const [body, setBody] = useState("");
  const [contact, setContact] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setDone(false);
    setPending(true);
    try {
      const res = await fetch("/api/v1/feedback", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body, contact }),
      });
      const json = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (!res.ok) {
        setError(json?.error?.message ?? "提交失败。");
        return;
      }
      setDone(true);
      setBody("");
      setContact("");
    } catch {
      setError("网络中断，请稍后重试。");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="card card-pad" onSubmit={submit} noValidate>
      <h2 className="card-title">告诉我们你的想法</h2>
      <div className="field">
        <label htmlFor="feedback-body">反馈内容</label>
        <textarea id="feedback-body" className="textarea" value={body} onChange={(e) => setBody(e.target.value)} maxLength={1000} required placeholder="使用中遇到的问题、想要的功能，或任何想说的话…" />
      </div>
      <div className="field">
        <label htmlFor="feedback-contact">联系方式（可选）</label>
        <input id="feedback-contact" className="input" value={contact} onChange={(e) => setContact(e.target.value)} maxLength={120} placeholder="邮箱或其他联系方式" />
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      {done && <p className="form-success">已收到你的反馈，谢谢你 ✓</p>}
      <button type="submit" className="btn btn-primary" disabled={pending || body.trim().length < 2}>
        {pending ? "提交中…" : "提交反馈"}
      </button>
    </form>
  );
}
