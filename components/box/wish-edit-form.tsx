"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

interface Category {
  name: string;
  icon: string;
}

export function WishEditForm({
  wishId,
  initial,
  categories,
}: {
  wishId: string;
  initial: { title: string; description: string; category: string; priority: number; visibility: string };
  categories: Category[];
}) {
  const router = useRouter();
  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description);
  const [category, setCategory] = useState(initial.category);
  const [priority, setPriority] = useState(initial.priority);
  const [visibility, setVisibility] = useState(initial.visibility);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaved(false);
    setPending(true);
    try {
      const res = await fetch(`/api/v1/wishes/${wishId}`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, category, priority, visibility }),
      });
      const json = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (!res.ok) {
        setError(json?.error?.message ?? "保存失败。");
        return;
      }
      setSaved(true);
      router.refresh();
    } catch {
      setError("网络中断，请检查连接后重试。");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="card card-pad" onSubmit={submit} noValidate>
      <h2 className="card-title">编辑愿望</h2>
      <div className="field">
        <label htmlFor="edit-title">标题</label>
        <input id="edit-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} required />
      </div>
      <div className="field">
        <label htmlFor="edit-desc">备注</label>
        <textarea id="edit-desc" className="textarea" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={300} style={{ minHeight: 70 }} />
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="edit-category">分类</label>
          <select id="edit-category" className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
            {categories.map((item) => <option key={item.name} value={item.name}>{item.icon} {item.name}</option>)}
            {!categories.some((item) => item.name === category) && <option value={category}>{category}</option>}
          </select>
        </div>
        <div className="field">
          <label htmlFor="edit-priority">优先级</label>
          <select id="edit-priority" className="select" value={priority} onChange={(e) => setPriority(Number(e.target.value))}>
            {[1, 2, 3, 4, 5].map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      </div>
      <div className="field">
        <label htmlFor="edit-visibility">隐私模式</label>
        <select id="edit-visibility" className="select" value={visibility} onChange={(e) => setVisibility(e.target.value)}>
          <option value="public">公开模式</option>
          <option value="surprise">惊喜模式（抽取前隐藏内容）</option>
        </select>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      {saved && <p className="form-success">已保存 ✓</p>}
      <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? "保存中…" : "保存修改"}</button>
    </form>
  );
}
