"use client";

import { useState, type FormEvent } from "react";
import { Avatar } from "@/components/ui/avatar";
import { formatDateTime } from "@/lib/format";

export interface CommentItem {
  id: string;
  userId: string;
  nickname: string;
  avatarColor: string;
  body: string;
  isAuthor: boolean;
  createdAt: string;
}

export function CommentThread({ wishId, initialComments }: { wishId: string; initialComments: CommentItem[] }) {
  const [comments, setComments] = useState(initialComments);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");

  async function addComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.trim()) return;
    setError(null);
    setPending(true);
    try {
      const res = await fetch(`/api/v1/wishes/${wishId}/comments`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: draft }),
      });
      const json = (await res.json().catch(() => null)) as { data?: CommentItem; error?: { message?: string } } | null;
      if (!res.ok || !json?.data) {
        setError(json?.error?.message ?? "留言失败。");
        return;
      }
      setComments((prev) => [...prev, json.data as CommentItem]);
      setDraft("");
    } catch {
      setError("网络中断，请稍后重试。");
    } finally {
      setPending(false);
    }
  }

  async function saveEdit(commentId: string) {
    setError(null);
    const res = await fetch(`/api/v1/comments/${commentId}`, {
      method: "PATCH",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: editDraft }),
    });
    const json = (await res.json().catch(() => null)) as { data?: CommentItem; error?: { message?: string } } | null;
    if (!res.ok || !json?.data) {
      setError(json?.error?.message ?? "修改失败。");
      return;
    }
    setComments((prev) => prev.map((item) => (item.id === commentId ? (json.data as CommentItem) : item)));
    setEditingId(null);
  }

  async function removeComment(commentId: string) {
    if (!window.confirm("确定删除这条留言吗？")) return;
    setError(null);
    const res = await fetch(`/api/v1/comments/${commentId}`, { method: "DELETE", credentials: "same-origin" });
    if (!res.ok) {
      const json = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
      setError(json?.error?.message ?? "删除失败。");
      return;
    }
    setComments((prev) => prev.filter((item) => item.id !== commentId));
  }

  return (
    <div className="card card-pad">
      <h2 className="card-title">留言 · {comments.length}</h2>
      {comments.length === 0 ? (
        <p className="muted small">还没有留言，说点什么吧 ✎</p>
      ) : (
        <div className="comment-list">
          {comments.map((comment) => (
            <div className="comment-item" key={comment.id}>
              <Avatar name={comment.nickname} color={comment.avatarColor} size="sm" />
              <div className="comment-body">
                <div className="comment-meta">
                  <strong>{comment.nickname}</strong>
                  <span>{formatDateTime(comment.createdAt)}</span>
                </div>
                {editingId === comment.id ? (
                  <div style={{ marginTop: 6 }}>
                    <textarea className="textarea" value={editDraft} onChange={(e) => setEditDraft(e.target.value)} maxLength={300} style={{ minHeight: 60 }} />
                    <div className="comment-actions" style={{ marginTop: 6 }}>
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => saveEdit(comment.id)}>保存</button>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditingId(null)}>取消</button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="comment-text">{comment.body}</p>
                    {comment.isAuthor && (
                      <div className="comment-actions">
                        <button type="button" onClick={() => { setEditingId(comment.id); setEditDraft(comment.body); }}>编辑</button>
                        <button type="button" onClick={() => removeComment(comment.id)}>删除</button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      <form onSubmit={addComment} noValidate>
        <div className="field" style={{ marginBottom: 8 }}>
          <label className="visually-hidden" htmlFor="comment-input">写一条留言</label>
          <textarea id="comment-input" className="textarea" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={300} placeholder="写一条留言…（最多 300 字）" style={{ minHeight: 70 }} />
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="submit" className="btn btn-primary btn-sm" disabled={pending || !draft.trim()}>
          {pending ? "发送中…" : "发送留言"}
        </button>
      </form>
    </div>
  );
}
