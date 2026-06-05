"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Task, Label, setLabels } from "@/store/slices/boardSlice";
import { useAppDispatch, useAppSelector } from "@/store";
import { addToast } from "@/store/slices/uiSlice";
import { PRIORITIES, LABEL_COLORS, formatDue, toDateTimeLocal } from "@/lib/taskMeta";
import { Avatar } from "./Avatar";
import { ConfirmModal } from "./ConfirmModal";
import { X, Trash2 } from "lucide-react";

interface Comment {
  id: string;
  body: string;
  createdAt: string;
  author: { id: string; name: string };
}
interface ChecklistItem { id: string; text: string; done: boolean; position: number }
interface Activity { id: string; message: string; createdAt: string; user: { id: string; name: string } }

interface Props {
  task: Task;
  boardId: string;
  onClose: () => void;
  onUpdated: (task: Task) => void;
  onDeleted: (taskId: string, columnId: string) => void;
  onCommentAdded: (taskId: string) => void;
}

export function TaskModal({ task: initial, boardId, onClose, onUpdated, onDeleted, onCommentAdded }: Props) {
  const dispatch = useAppDispatch();
  const labels = useAppSelector((s) => s.board.labels);
  const members = useAppSelector((s) => s.board.members);

  const [task, setTask] = useState<Task>(initial);
  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description ?? "");
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showLabelEditor, setShowLabelEditor] = useState(false);

  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [items, setItems] = useState<ChecklistItem[]>([]);
  const [newItem, setNewItem] = useState("");
  const [activity, setActivity] = useState<Activity[]>([]);

  useEffect(() => {
    api<{ comments: Comment[] }>(`/api/comments/${initial.id}`).then((r) => setComments(r.comments)).catch(() => {});
    api<{ items: ChecklistItem[] }>(`/api/tasks/${initial.id}/checklist`).then((r) => setItems(r.items)).catch(() => {});
    api<{ activities: Activity[] }>(`/api/boards/${boardId}/activity?taskId=${initial.id}`).then((r) => setActivity(r.activities)).catch(() => {});
  }, [initial.id, boardId]);

  function fail(e: unknown) {
    dispatch(addToast((e as Error).message || "Something went wrong", "error"));
  }

  // Persist a partial task change and propagate the merged task upward.
  async function applyPatch(partial: Record<string, unknown>) {
    try {
      const { task: updated } = await api<{ task: Task }>(`/api/tasks/${task.id}`, {
        method: "PATCH",
        body: JSON.stringify(partial),
      });
      const merged = { ...task, ...updated, labelIds: task.labelIds, checklist: task.checklist };
      setTask(merged);
      onUpdated(merged);
      return merged;
    } catch (e) {
      fail(e);
    }
  }

  async function saveText() {
    setSaving(true);
    await applyPatch({ title, description: description || null });
    setSaving(false);
    dispatch(addToast("Task saved", "success"));
  }

  async function toggleLabel(label: Label) {
    const has = task.labelIds.includes(label.id);
    try {
      await api(`/api/tasks/${task.id}/labels`, {
        method: has ? "DELETE" : "POST",
        body: JSON.stringify({ labelId: label.id }),
      });
      const labelIds = has ? task.labelIds.filter((id) => id !== label.id) : [...task.labelIds, label.id];
      const merged = { ...task, labelIds };
      setTask(merged);
      onUpdated(merged);
    } catch (e) { fail(e); }
  }

  function syncChecklist(next: ChecklistItem[]) {
    setItems(next);
    const merged = { ...task, checklist: { total: next.length, done: next.filter((i) => i.done).length } };
    setTask(merged);
    onUpdated(merged);
  }

  async function addChecklistItem() {
    if (!newItem.trim()) return;
    try {
      const { item } = await api<{ item: ChecklistItem }>(`/api/tasks/${task.id}/checklist`, {
        method: "POST",
        body: JSON.stringify({ text: newItem.trim() }),
      });
      syncChecklist([...items, item]);
      setNewItem("");
    } catch (e) { fail(e); }
  }

  async function toggleItem(item: ChecklistItem) {
    try {
      await api(`/api/checklist/${item.id}`, { method: "PATCH", body: JSON.stringify({ done: !item.done }) });
      syncChecklist(items.map((i) => (i.id === item.id ? { ...i, done: !i.done } : i)));
    } catch (e) { fail(e); }
  }

  async function deleteItem(item: ChecklistItem) {
    try {
      await api(`/api/checklist/${item.id}`, { method: "DELETE" });
      syncChecklist(items.filter((i) => i.id !== item.id));
    } catch (e) { fail(e); }
  }

  async function addComment() {
    if (!newComment.trim()) return;
    try {
      const { comment } = await api<{ comment: Comment }>(`/api/comments/${task.id}`, {
        method: "POST",
        body: JSON.stringify({ body: newComment }),
      });
      setComments((c) => [...c, { ...comment, author: { id: "", name: "You" } }]);
      setNewComment("");
      onCommentAdded(task.id);
    } catch (e) { fail(e); }
  }

  async function remove() {
    await api(`/api/tasks/${task.id}`, { method: "DELETE" });
    onDeleted(task.id, task.columnId);
    onClose();
  }

  const done = items.filter((i) => i.done).length;
  const pct = items.length ? Math.round((done / items.length) * 100) : 0;
  const assignee = members.find((m) => m.id === task.assigneeId);
  const due = formatDue(task.dueDate);

  return (
    <div className="overlay" onClick={onClose}>
      <div
        className="modal"
        onClick={(e) => e.stopPropagation()}
        style={{ width: 780, maxWidth: "100%", maxHeight: "88vh", overflow: "hidden", display: "flex", flexDirection: "column" }}
      >
        <div style={{ display: "flex", justifyContent: "flex-end", padding: "10px 12px 0" }}>
          <button className="btn icon" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>

        <div style={{ display: "flex", gap: 0, overflow: "hidden" }}>
          {/* Main column */}
          <div style={{ flex: 1, padding: "4px 22px 22px", overflowY: "auto" }}>
            <input
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              style={{ fontSize: 19, fontWeight: 600, border: "1px solid transparent", background: "transparent", padding: "6px 8px", marginBottom: 6 }}
            />

            <label className="label" style={{ marginTop: 14 }}>Description</label>
            <textarea
              className="textarea"
              rows={4}
              placeholder="Add more detail…"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <div style={{ marginTop: 10 }}>
              <button className="btn sm" onClick={saveText} disabled={saving}>
                {saving ? "Saving…" : "Save changes"}
              </button>
            </div>

            {/* Checklist */}
            <div style={{ marginTop: 22 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <label className="label" style={{ margin: 0 }}>Checklist</label>
                {items.length > 0 && <span style={{ fontSize: 12, color: "var(--muted)" }}>{done}/{items.length}</span>}
              </div>
              {items.length > 0 && (
                <div style={{ height: 6, background: "var(--surface-2)", borderRadius: 999, margin: "8px 0 10px", overflow: "hidden" }}>
                  <div style={{ width: `${pct}%`, height: "100%", background: "var(--success)", transition: "width 0.2s ease" }} />
                </div>
              )}
              <div style={{ display: "grid", gap: 6 }}>
                {items.map((item) => (
                  <div key={item.id} style={{ display: "flex", alignItems: "center", gap: 9 }}>
                    <input type="checkbox" checked={item.done} onChange={() => toggleItem(item)} style={{ width: 16, height: 16, accentColor: "var(--accent)" }} />
                    <span style={{ flex: 1, fontSize: 14, textDecoration: item.done ? "line-through" : "none", color: item.done ? "var(--muted)" : "var(--text)" }}>
                      {item.text}
                    </span>
                    <button className="btn icon" style={{ width: 26, height: 26 }} onClick={() => deleteItem(item)} aria-label="Remove item"><X size={15} /></button>
                  </div>
                ))}
              </div>
              <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                <input className="input" placeholder="Add an item" value={newItem}
                  onChange={(e) => setNewItem(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addChecklistItem()} />
                <button className="btn ghost sm" onClick={addChecklistItem}>Add</button>
              </div>
            </div>

            {/* Comments */}
            <div style={{ marginTop: 22 }}>
              <label className="label">Comments</label>
              <div style={{ display: "grid", gap: 8, marginBottom: 10 }}>
                {comments.map((c) => (
                  <div key={c.id} style={{ display: "flex", gap: 9 }}>
                    <Avatar name={c.author.name || "?"} seed={c.author.id || c.author.name} size={26} />
                    <div style={{ background: "var(--surface-2)", borderRadius: 9, padding: "7px 11px", flex: 1 }}>
                      <p style={{ fontSize: 12.5, color: "var(--accent-2)", marginBottom: 2 }}>{c.author.name}</p>
                      <p style={{ fontSize: 14 }}>{c.body}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <input className="input" placeholder="Write a comment" value={newComment}
                  onChange={(e) => setNewComment(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addComment()} />
                <button className="btn sm" onClick={addComment}>Send</button>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div style={{ width: 248, flexShrink: 0, borderLeft: "1px solid var(--border)", background: "var(--surface-2)", padding: 18, overflowY: "auto" }}>
            <label className="label">Assignee</label>
            <select className="select" value={task.assigneeId ?? ""} onChange={(e) => applyPatch({ assigneeId: e.target.value || null })}>
              <option value="">Unassigned</option>
              {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
            {assignee && (
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8 }}>
                <Avatar name={assignee.name} seed={assignee.id} size={24} />
                <span style={{ fontSize: 13, color: "var(--muted)" }}>{assignee.name}</span>
              </div>
            )}

            <label className="label" style={{ marginTop: 18 }}>Priority</label>
            <select className="select" value={task.priority} onChange={(e) => applyPatch({ priority: e.target.value })}>
              {PRIORITIES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>

            <label className="label" style={{ marginTop: 18 }}>Due date</label>
            <input
              className="input"
              type="datetime-local"
              value={toDateTimeLocal(task.dueDate)}
              onChange={(e) => applyPatch({ dueDate: e.target.value ? new Date(e.target.value).toISOString() : null })}
            />
            {due && (
              <p style={{ fontSize: 12, marginTop: 6, color: due.tone === "overdue" ? "var(--danger)" : "var(--muted)" }}>
                {due.tone === "overdue" ? "Overdue · " : ""}{due.label}
              </p>
            )}

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 18 }}>
              <label className="label" style={{ margin: 0 }}>Labels</label>
              <button className="btn subtle sm" style={{ padding: "2px 6px" }} onClick={() => setShowLabelEditor(true)}>Manage</button>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
              {labels.length === 0 && <span style={{ fontSize: 12, color: "var(--muted)" }}>No labels yet.</span>}
              {labels.map((l) => {
                const active = task.labelIds.includes(l.id);
                return (
                  <button
                    key={l.id}
                    onClick={() => toggleLabel(l)}
                    className="badge"
                    style={{
                      background: active ? l.color : "var(--surface-3)",
                      color: active ? "#fff" : "var(--muted)",
                      border: `1px solid ${active ? l.color : "var(--border)"}`,
                      cursor: "pointer",
                    }}
                  >
                    {l.name}
                  </button>
                );
              })}
            </div>

            <hr className="divider" style={{ margin: "18px 0" }} />
            <button className="btn ghost sm" style={{ width: "100%", color: "var(--danger)", gap: 6 }} onClick={() => setConfirmDelete(true)}>
              <Trash2 size={15} /> Delete task
            </button>

            {/* Activity */}
            <label className="label" style={{ marginTop: 18 }}>Activity</label>
            <div style={{ display: "grid", gap: 8 }}>
              {activity.length === 0 && <span style={{ fontSize: 12, color: "var(--muted)" }}>No activity yet.</span>}
              {activity.map((a) => (
                <div key={a.id} style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.4 }}>
                  <strong style={{ color: "var(--text)", fontWeight: 600 }}>{a.user.name}</strong> {a.message}
                  <div style={{ fontSize: 11, color: "var(--faint)" }}>{new Date(a.createdAt).toLocaleString()}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {confirmDelete && (
        <ConfirmModal
          title="Delete task"
          message="This permanently removes the task and its checklist and comments."
          confirmLabel="Delete"
          danger
          onConfirm={remove}
          onClose={() => setConfirmDelete(false)}
        />
      )}

      {showLabelEditor && (
        <LabelEditor boardId={boardId} onClose={() => setShowLabelEditor(false)} />
      )}
    </div>
  );
}

// ---- Board label palette manager ----
function LabelEditor({ boardId, onClose }: { boardId: string; onClose: () => void }) {
  const dispatch = useAppDispatch();
  const labels = useAppSelector((s) => s.board.labels);
  const [name, setName] = useState("");
  const [color, setColor] = useState(LABEL_COLORS[0]);

  async function create() {
    if (!name.trim()) return;
    try {
      const { label } = await api<{ label: Label }>("/api/labels", {
        method: "POST",
        body: JSON.stringify({ boardId, name: name.trim(), color }),
      });
      dispatch(setLabels([...labels, label]));
      setName("");
    } catch (e) {
      dispatch(addToast((e as Error).message || "Failed to create label", "error"));
    }
  }

  async function remove(id: string) {
    try {
      await api(`/api/labels/${id}`, { method: "DELETE" });
      dispatch(setLabels(labels.filter((l) => l.id !== id)));
    } catch (e) {
      dispatch(addToast((e as Error).message || "Failed to delete label", "error"));
    }
  }

  return (
    <div className="overlay" onClick={onClose} style={{ zIndex: 110 }}>
      <div className="modal" onClick={(e) => e.stopPropagation()} style={{ width: 380, padding: 22 }}>
        <h2 style={{ fontSize: 17, marginBottom: 14 }}>Manage labels</h2>
        <div style={{ display: "grid", gap: 8, marginBottom: 16 }}>
          {labels.map((l) => (
            <div key={l.id} style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span className="dot" style={{ background: l.color, width: 12, height: 12 }} />
              <span style={{ flex: 1, fontSize: 14 }}>{l.name}</span>
              <button className="btn icon" style={{ width: 26, height: 26 }} onClick={() => remove(l.id)} aria-label="Delete label"><X size={15} /></button>
            </div>
          ))}
        </div>
        <label className="label">New label</label>
        <input className="input" placeholder="Label name" value={name}
          onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && create()} />
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, margin: "10px 0" }}>
          {LABEL_COLORS.map((c) => (
            <button key={c} onClick={() => setColor(c)}
              style={{ width: 24, height: 24, borderRadius: 6, background: c, border: color === c ? "2px solid var(--text)" : "2px solid transparent" }} />
          ))}
        </div>
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button className="btn ghost" onClick={onClose}>Done</button>
          <button className="btn" onClick={create}>Add label</button>
        </div>
      </div>
    </div>
  );
}
