"use client";
import { useState } from "react";
import { Modal } from "./Modal";
import { PRIORITIES } from "@/lib/taskMeta";
import type { Member, Priority } from "@/store/slices/boardSlice";

export interface NewTaskInput {
  title: string;
  description?: string;
  priority: Priority;
  assigneeId: string | null;
  dueDate: string | null;
}

export function CreateTaskModal({
  members,
  onSubmit,
  onClose,
}: {
  members: Member[];
  onSubmit: (input: NewTaskInput) => Promise<void>;
  onClose: () => void;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<Priority>("none");
  const [assigneeId, setAssigneeId] = useState<string>("");
  const [dueDate, setDueDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    if (!title.trim() || loading) return;
    setLoading(true);
    setError("");
    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim() || undefined,
        priority,
        assigneeId: assigneeId || null,
        dueDate: dueDate ? new Date(dueDate).toISOString() : null,
      });
      onClose();
    } catch (e: unknown) {
      setError((e as Error).message || "Something went wrong");
      setLoading(false);
    }
  }

  return (
    <Modal title="Add a task" onClose={loading ? () => {} : onClose} width={460}>
      <div className="field">
        <label className="label">Title</label>
        <input
          className="input"
          autoFocus
          placeholder="What needs to be done?"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          disabled={loading}
        />
      </div>

      <div className="field">
        <label className="label">Description</label>
        <textarea
          className="textarea"
          rows={3}
          placeholder="Add more detail (optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          disabled={loading}
        />
      </div>

      <div className="field">
        <label className="label">Priority</label>
        <div className="seg">
          {PRIORITIES.map((p) => (
            <button
              key={p.value}
              type="button"
              className="seg-item"
              aria-pressed={priority === p.value}
              onClick={() => setPriority(p.value)}
              disabled={loading}
            >
              {p.value !== "none" && (
                <span className="dot" style={{ background: p.color }} />
              )}
              {p.value === "none" ? "None" : p.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: "flex", gap: 12 }}>
        <div className="field" style={{ flex: 1 }}>
          <label className="label">Assignee</label>
          <select
            className="select"
            value={assigneeId}
            onChange={(e) => setAssigneeId(e.target.value)}
            disabled={loading}
          >
            <option value="">Unassigned</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        </div>
        <div className="field" style={{ flex: 1 }}>
          <label className="label">Due date</label>
          <input
            className="input"
            type="datetime-local"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            disabled={loading}
          />
        </div>
      </div>

      {error && (
        <p style={{ color: "var(--danger)", fontSize: 13, marginTop: 4 }}>{error}</p>
      )}

      <div className="modal-foot">
        <button className="btn ghost" onClick={onClose} disabled={loading}>
          Cancel
        </button>
        <button className="btn" onClick={submit} disabled={loading} style={{ opacity: loading ? 0.7 : 1 }}>
          {loading ? "Adding…" : "Add task"}
        </button>
      </div>
    </Modal>
  );
}
