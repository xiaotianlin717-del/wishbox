"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

const THEMES = [
  { id: "cream", name: "奶油暖色" },
  { id: "sakura", name: "樱花信笺" },
  { id: "forest", name: "森系旅行" },
  { id: "starry", name: "星夜回忆" },
  { id: "minimal", name: "极简日记" },
  { id: "polaroid", name: "复古拍立得" },
  { id: "seaside", name: "海边假日" },
];

export function BoxSettingsForm({
  box,
}: {
  box: {
    id: string;
    name: string;
    description: string;
    type: string;
    theme: string;
    memberLimit: number;
    defaultVisibility: string;
    completionMode: string;
    completionCount: number | null;
  };
}) {
  const router = useRouter();
  const [name, setName] = useState(box.name);
  const [description, setDescription] = useState(box.description);
  const [theme, setTheme] = useState(box.theme);
  const [defaultVisibility, setDefaultVisibility] = useState(box.defaultVisibility);
  const [completionMode, setCompletionMode] = useState(box.completionMode);
  const [completionCount, setCompletionCount] = useState(box.completionCount ?? 1);
  const [memberLimit, setMemberLimit] = useState(box.memberLimit);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaved(false);
    setPending(true);
    try {
      const res = await fetch(`/api/v1/boxes/${box.id}`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          theme,
          defaultVisibility,
          completionMode,
          completionCount,
          memberLimit,
        }),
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
      <h2 className="card-title">愿望盒设置</h2>
      <div className="field">
        <label htmlFor="set-name">名称</label>
        <input id="set-name" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} required />
      </div>
      <div className="field">
        <label htmlFor="set-desc">简介</label>
        <textarea id="set-desc" className="textarea" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={200} style={{ minHeight: 70 }} />
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="set-theme">主题</label>
          <select id="set-theme" className="select" value={theme} onChange={(e) => setTheme(e.target.value)}>
            {THEMES.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="set-visibility">默认隐私模式</label>
          <select id="set-visibility" className="select" value={defaultVisibility} onChange={(e) => setDefaultVisibility(e.target.value)}>
            <option value="public">公开模式</option>
            <option value="surprise">惊喜模式</option>
          </select>
        </div>
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="set-confirm">完成确认规则</label>
          <select id="set-confirm" className="select" value={completionMode} onChange={(e) => setCompletionMode(e.target.value)}>
            <option value="all">全员确认</option>
            <option value="creator">创建者确认</option>
            <option value="count">预设人数确认</option>
          </select>
        </div>
        {completionMode === "count" ? (
          <div className="field">
            <label htmlFor="set-count">确认所需人数</label>
            <input id="set-count" className="input" type="number" min={1} max={memberLimit} value={completionCount} onChange={(e) => setCompletionCount(Number(e.target.value))} />
          </div>
        ) : (
          <div className="field">
            <label htmlFor="set-limit">成员上限</label>
            <input id="set-limit" className="input" type="number" min={2} max={20} value={box.type === "couple" ? 2 : memberLimit} disabled={box.type === "couple"} onChange={(e) => setMemberLimit(Number(e.target.value))} />
          </div>
        )}
      </div>
      {completionMode === "count" && box.type !== "couple" && (
        <div className="field">
          <label htmlFor="set-limit2">成员上限</label>
          <input id="set-limit2" className="input" type="number" min={2} max={20} value={memberLimit} onChange={(e) => setMemberLimit(Number(e.target.value))} />
        </div>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
      {saved && <p className="form-success">已保存 ✓</p>}
      <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? "保存中…" : "保存设置"}</button>
    </form>
  );
}
