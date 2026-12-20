"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

interface Category {
  name: string;
  icon: string;
}

export function WishCreateForm({
  boxId,
  categories,
  defaultVisibility,
}: {
  boxId: string;
  categories: Category[];
  defaultVisibility: "public" | "surprise";
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(categories[0]?.name ?? "生活");
  const [priority, setPriority] = useState(2);
  const [visibility, setVisibility] = useState<"public" | "surprise">(defaultVisibility);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      const res = await fetch(`/api/v1/boxes/${boxId}/wishes`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, category, priority, visibility }),
      });
      const json = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (!res.ok) {
        setError(json?.error?.message ?? "添加失败，请稍后再试。");
        return;
      }
      setTitle("");
      setDescription("");
      router.refresh();
    } catch {
      setError("网络中断，请检查连接后重试。");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="card card-pad" onSubmit={submit} noValidate>
      <h2 className="card-title">放入一个新愿望</h2>
      <div className="field">
        <label htmlFor="wish-title">想一起做的事</label>
        <input id="wish-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} required placeholder="例如：一起去看一次春天的海" />
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="wish-desc">备注（可选）</label>
          <input id="wish-desc" className="input" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={300} placeholder="一点小说明…" />
        </div>
        <div className="field">
          <label htmlFor="wish-category">分类</label>
          <select id="wish-category" className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
            {categories.map((item) => (
              <option key={item.name} value={item.name}>{item.icon} {item.name}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="wish-priority">优先级（仅用于展示）</label>
          <select id="wish-priority" className="select" value={priority} onChange={(e) => setPriority(Number(e.target.value))}>
            <option value={1}>1 · 随缘</option>
            <option value={2}>2 · 期待</option>
            <option value={3}>3 · 很想</option>
            <option value={4}>4 · 心心念念</option>
            <option value={5}>5 · 一定要去</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="wish-visibility">隐私模式</label>
          <select id="wish-visibility" className="select" value={visibility} onChange={(e) => setVisibility(e.target.value as "public" | "surprise")}>
            <option value="public">公开模式</option>
            <option value="surprise">惊喜模式（抽取前隐藏内容）</option>
          </select>
        </div>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button type="submit" className="btn btn-primary" disabled={pending || !title.trim()}>
        {pending ? "正在放进盒子…" : "放进盒子"}
      </button>
    </form>
  );
}
