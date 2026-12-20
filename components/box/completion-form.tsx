"use client";

import { useRouter } from "next/navigation";
import { useState, type ChangeEvent, type FormEvent } from "react";

export function CompletionForm({
  wishId,
  wishTitle,
  ruleHint,
}: {
  wishId: string;
  wishTitle: string;
  ruleHint: string;
}) {
  const router = useRouter();
  const [description, setDescription] = useState("");
  const [completedAt, setCompletedAt] = useState(new Date().toISOString().slice(0, 10));
  const [photo, setPhoto] = useState("");
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setPhotoError(null);
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setPhotoError("仅支持 JPEG、PNG 或 WebP 图片。");
      return;
    }
    if (file.size > 1_800_000) {
      setPhotoError("图片请控制在约 1.8MB 以内。");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setPhoto(reader.result);
    };
    reader.onerror = () => setPhotoError("读取图片失败，请重试。");
    reader.readAsDataURL(file);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      const res = await fetch(`/api/v1/wishes/${wishId}/completion`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description, completedAt, photo }),
      });
      const json = (await res.json().catch(() => null)) as
        | { data?: { id: string }; error?: { message?: string } }
        | null;
      if (!res.ok || !json?.data) {
        setError(json?.error?.message ?? "提交失败，请稍后再试。");
        return;
      }
      router.push(`/completions/${json.data.id}`);
      router.refresh();
    } catch {
      setError("网络中断，请检查连接后重试。");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="card card-pad" onSubmit={submit} noValidate>
      <h2 className="card-title">提交完成记录：{wishTitle}</h2>
      <div className="field">
        <label htmlFor="completion-desc">用一句话记录这次完成</label>
        <textarea
          id="completion-desc"
          className="textarea"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={500}
          required
          placeholder="例如：在海边看到了很漂亮的日落，风很大但很开心。"
        />
        <span className="field-hint">最多 500 字。提交后将进入成员确认，确认通过后自动生成纪念卡片。</span>
      </div>

      <div className="field">
        <label htmlFor="completion-date">完成日期</label>
        <input id="completion-date" className="input" type="date" value={completedAt} onChange={(e) => setCompletedAt(e.target.value)} required />
      </div>

      <div className="field">
        <label htmlFor="completion-photo">照片（可选，JPEG/PNG/WebP，≤ 1.8MB）</label>
        <label className="photo-drop" htmlFor="completion-photo">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="photo-preview" src={photo} alt="完成照片预览" />
          ) : (
            <>
              <span style={{ fontSize: 24, color: "var(--peach)" }} aria-hidden="true">✿</span>
              <span>点击选择一张照片</span>
              <span className="tiny">本地演示环境：图片仅保存到当前本地数据文件，不发送到外部存储。</span>
            </>
          )}
        </label>
        <input id="completion-photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={onFile} style={{ display: "none" }} />
        {photo && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPhoto("")} style={{ alignSelf: "flex-start" }}>移除照片</button>
        )}
        {photoError && <p className="form-error" role="alert">{photoError}</p>}
      </div>

      <div className="alert alert-info" style={{ marginBottom: 14 }}>{ruleHint}</div>

      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="page-actions">
        <button type="submit" className="btn btn-primary" disabled={pending || !description.trim()}>
          {pending ? "正在提交…" : "提交完成申请"}
        </button>
      </div>
    </form>
  );
}
