"use client";
import { useEffect, useRef, useState } from "react";
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Column as ColumnType, Task, Label, Member } from "@/store/slices/boardSlice";
import { TaskCard } from "./TaskCard";
import { InputModal } from "./Modal";
import { ConfirmModal } from "./ConfirmModal";
import { GripVertical, MoreHorizontal, Plus, Pencil, Gauge, Trash2 } from "lucide-react";

interface Props {
  column: ColumnType;
  tasks: Task[];
  labels: Label[];
  members: Member[];
  onAddTaskClick: (columnId: string) => void;
  onOpenTask: (task: Task) => void;
  onRename: (columnId: string, title: string) => void;
  onSetWip: (columnId: string, limit: number | null) => void;
  onDelete: (columnId: string) => void;
}

export function Column({
  column, tasks, labels, members,
  onAddTaskClick, onOpenTask, onRename, onSetWip, onDelete,
}: Props) {
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id: column.id,
    data: { type: "column", column },
  });

  const [menuOpen, setMenuOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState(column.title);
  const [wipModal, setWipModal] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [menuOpen]);

  const overLimit = column.wipLimit != null && tasks.length > column.wipLimit;

  function commitRename() {
    const v = renameValue.trim();
    if (v && v !== column.title) onRename(column.id, v);
    setRenaming(false);
  }

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
        width: 290,
        flexShrink: 0,
        background: "var(--surface)",
        border: `1px solid ${overLimit ? "var(--danger)" : "var(--border)"}`,
        borderRadius: 12,
        padding: 12,
        display: "flex",
        flexDirection: "column",
        gap: 10,
        maxHeight: "calc(100vh - 220px)",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
        <span
          {...attributes}
          {...listeners}
          title="Drag to reorder"
          style={{ cursor: "grab", color: "var(--faint)", display: "inline-flex", userSelect: "none" }}
        >
          <GripVertical size={15} />
        </span>

        {renaming ? (
          <input
            className="input"
            autoFocus
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            onBlur={commitRename}
            onKeyDown={(e) => { if (e.key === "Enter") commitRename(); if (e.key === "Escape") setRenaming(false); }}
            style={{ flex: 1, padding: "4px 8px", fontSize: 13 }}
          />
        ) : (
          <h3
            onDoubleClick={() => { setRenameValue(column.title); setRenaming(true); }}
            style={{ flex: 1, fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.6, color: "var(--muted)", cursor: "default" }}
          >
            {column.title}
          </h3>
        )}

        <span style={{ fontSize: 12, fontWeight: 600, color: overLimit ? "var(--danger)" : "var(--muted)" }}>
          {tasks.length}{column.wipLimit != null ? `/${column.wipLimit}` : ""}
        </span>

        <div ref={menuRef} style={{ position: "relative" }}>
          <button className="btn icon" style={{ width: 26, height: 26 }} onClick={() => setMenuOpen((o) => !o)} aria-label="Column menu"><MoreHorizontal size={16} /></button>
          {menuOpen && (
            <div className="menu" style={{ position: "absolute", right: 0, top: "calc(100% + 6px)", zIndex: 20 }}>
              <button className="menu-item" onClick={() => { setMenuOpen(false); setRenameValue(column.title); setRenaming(true); }}><Pencil size={16} /> Rename</button>
              <button className="menu-item" onClick={() => { setMenuOpen(false); setWipModal(true); }}><Gauge size={16} /> Set WIP limit</button>
              <button className="menu-item danger" onClick={() => { setMenuOpen(false); setDeleteConfirm(true); }}><Trash2 size={16} /> Delete column</button>
            </div>
          )}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 8, overflowY: "auto", flex: 1, minHeight: 8 }}>
        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <TaskCard key={task.id} task={task} labels={labels} members={members} onClick={() => onOpenTask(task)} />
          ))}
        </SortableContext>
      </div>

      <button className="btn ghost sm" style={{ justifyContent: "flex-start", gap: 6 }} onClick={() => onAddTaskClick(column.id)}>
        <Plus size={15} /> Add task
      </button>

      {wipModal && (
        <InputModal
          title="Set WIP limit"
          placeholder="Max cards (empty to clear)"
          submitLabel="Save"
          onSubmit={async (v) => {
            const n = parseInt(v, 10);
            onSetWip(column.id, Number.isFinite(n) && n > 0 ? n : null);
          }}
          onClose={() => setWipModal(false)}
        />
      )}

      {deleteConfirm && (
        <ConfirmModal
          title="Delete column"
          message={`Delete “${column.title}” and all ${tasks.length} task(s) in it? This cannot be undone.`}
          confirmLabel="Delete"
          danger
          onConfirm={() => onDelete(column.id)}
          onClose={() => setDeleteConfirm(false)}
        />
      )}
    </div>
  );
}
