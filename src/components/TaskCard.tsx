"use client";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Task, Label, Member } from "@/store/slices/boardSlice";
import { priorityMeta, formatDue, dueToneColor } from "@/lib/taskMeta";
import { Avatar } from "./Avatar";
import { Calendar, CheckSquare } from "lucide-react";

interface Props {
  task: Task;
  labels?: Label[];
  members?: Member[];
  onClick: () => void;
  overlay?: boolean;
}

export function TaskCard({ task, labels = [], members = [], onClick, overlay }: Props) {
  const sortable = useSortable({ id: task.id, data: { type: "task", task } });
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = sortable;

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.35 : 1,
  };

  const taskLabels = task.labelIds
    .map((id) => labels.find((l) => l.id === id))
    .filter((l): l is Label => !!l);
  const prio = priorityMeta(task.priority);
  const due = formatDue(task.dueDate);
  const assignee = members.find((m) => m.id === task.assigneeId);
  const hasChecklist = task.checklist.total > 0;
  const checklistDone = hasChecklist && task.checklist.done === task.checklist.total;

  return (
    <div
      ref={setNodeRef}
      style={{
        ...style,
        background: "var(--surface-2)",
        border: "1px solid var(--border)",
        borderRadius: 9,
        padding: "10px 12px",
        cursor: "grab",
        boxShadow: overlay ? "var(--shadow-lg)" : "var(--shadow-sm)",
        display: "flex",
        flexDirection: "column",
        gap: 8,
      }}
      {...attributes}
      {...listeners}
      onClick={onClick}
    >
      {taskLabels.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
          {taskLabels.map((l) => (
            <span
              key={l.id}
              title={l.name}
              style={{
                height: 6, minWidth: 28, borderRadius: 999, background: l.color,
              }}
            />
          ))}
        </div>
      )}

      <p style={{ fontSize: 14, fontWeight: 500, lineHeight: 1.35 }}>{task.title}</p>

      {task.description && (
        <p style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.4 }}>
          {task.description.slice(0, 90)}
          {task.description.length > 90 ? "…" : ""}
        </p>
      )}

      {(task.priority !== "none" || due || hasChecklist || assignee) && (
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginTop: 1 }}>
          {task.priority !== "none" && (
            <span className="badge" style={{ background: "var(--surface-3)", color: prio.color }}>
              <span className="dot" style={{ background: prio.color }} /> {prio.label}
            </span>
          )}
          {due && (
            <span
              className="badge"
              style={{
                background: due.tone === "overdue" ? "var(--danger-soft)" : "var(--surface-3)",
                color: dueToneColor(due.tone),
              }}
            >
              <Calendar size={12} /> {due.label}
            </span>
          )}
          {hasChecklist && (
            <span
              className="badge"
              style={{
                background: "var(--surface-3)",
                color: checklistDone ? "var(--success)" : "var(--muted)",
              }}
            >
              <CheckSquare size={12} /> {task.checklist.done}/{task.checklist.total}
            </span>
          )}
          <span style={{ flex: 1 }} />
          {assignee && <Avatar name={assignee.name} seed={assignee.id} size={22} />}
        </div>
      )}
    </div>
  );
}
