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

export function CreateBoxForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<"couple" | "friends" | "family">("couple");
  const [theme, setTheme] = useState("cream");
  const [memberLimit, setMemberLimit] = useState(4);
  const [defaultVisibility, setDefaultVisibility] = useState("public");
  const [completionMode, setCompletionMode] = useState("all");
  const [completionCount, setCompletionCount] = useState(2);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      const res = await fetch("/api/v1/boxes", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          type,
          theme,
          memberLimit,
          defaultVisibility,
          completionMode,
          completionCount,
        }),
      });
      const json = (await res.json().catch(() => null)) as { data?: { id: string }; error?: { message?: string } } | null;
      if (!res.ok || !json?.data) {
        setError(json?.error?.message ?? "创建失败，请稍后再试。");
        return;
      }
      router.push(`/boxes/${json.data.id}`);
      router.refresh();
    } catch {
      setError("网络中断，请检查连接后重试。");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="card card-pad" onSubmit={submit} noValidate>
      <div className="field">
        <label htmlFor="box-name">愿望盒名称</label>
        <input id="box-name" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} required placeholder="例如：我们的周末清单" />
      </div>
      <div className="field">
        <label htmlFor="box-desc">简介（可选）</label>
        <textarea id="box-desc" className="textarea" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={200} placeholder="这个小盒子想装些什么？" style={{ minHeight: 72 }} />
      </div>

      <div className="field">
        <label>愿望盒类型</label>
        <div className="field-row">
          {([
            ["couple", "情侣愿望盒", "固定两位成员，支持双方确认"],
            ["friends", "友情愿望盒", "多人共同活动与纪念"],
            ["family", "家庭愿望盒", "共同目标与家庭记录"],
          ] as const).map(([value, label, hint]) => (
            <label key={value} className={`box-card`} style={{ cursor: "pointer", padding: 14, borderColor: type === value ? "var(--rose)" : undefined }}>
              <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <input type="radio" name="type" value={value} checked={type === value} onChange={() => setType(value)} />
                <strong style={{ fontSize: 13 }}>{label}</strong>
              </span>
              <span className="field-hint">{hint}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="box-theme">默认主题</label>
          <select id="box-theme" className="select" value={theme} onChange={(e) => setTheme(e.target.value)}>
            {THEMES.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="box-limit">成员上限</label>
          <input id="box-limit" className="input" type="number" min={2} max={20} value={type === "couple" ? 2 : memberLimit} disabled={type === "couple"} onChange={(e) => setMemberLimit(Number(e.target.value))} />
          <span className="field-hint">{type === "couple" ? "情侣愿望盒固定为 2 人" : "2 到 20 人"}</span>
        </div>
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="box-visibility">默认隐私模式</label>
          <select id="box-visibility" className="select" value={defaultVisibility} onChange={(e) => setDefaultVisibility(e.target.value)}>
            <option value="public">公开模式：成员可见愿望内容</option>
            <option value="surprise">惊喜模式：抽取前隐藏内容</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="box-confirm">完成确认规则</label>
          <select id="box-confirm" className="select" value={completionMode} onChange={(e) => setCompletionMode(e.target.value)}>
            <option value="all">全员确认</option>
            <option value="creator">创建者确认</option>
            <option value="count">预设人数确认</option>
          </select>
        </div>
      </div>

      {completionMode === "count" && (
        <div className="field">
          <label htmlFor="box-count">确认所需人数</label>
          <input id="box-count" className="input" type="number" min={1} max={type === "couple" ? 2 : memberLimit} value={completionCount} onChange={(e) => setCompletionCount(Number(e.target.value))} />
          <span className="field-hint">提交者提交即视为已确认，还需这么多人确认。</span>
        </div>
      )}

      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="page-actions" style={{ marginTop: 8 }}>
        <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? "正在创建…" : "创建愿望盒"}</button>
      </div>
    </form>
  );
}
