"use client";
import { Label, Member, Priority } from "@/store/slices/boardSlice";
import { PRIORITIES } from "@/lib/taskMeta";
import { Avatar } from "./Avatar";

export interface Filters {
  search: string;
  assignees: string[];
  labels: string[];
  priorities: Priority[];
  due: "any" | "overdue" | "has";
}

export const EMPTY_FILTERS: Filters = {
  search: "",
  assignees: [],
  labels: [],
  priorities: [],
  due: "any",
};

export function activeFilterCount(f: Filters): number {
  return (
    (f.search ? 1 : 0) +
    f.assignees.length +
    f.labels.length +
    f.priorities.length +
    (f.due !== "any" ? 1 : 0)
  );
}

function toggle<T>(arr: T[], v: T): T[] {
  return arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v];
}

interface Props {
  filters: Filters;
  setFilters: (f: Filters) => void;
  labels: Label[];
  members: Member[];
}

export function BoardToolbar({ filters, setFilters, labels, members }: Props) {
  const count = activeFilterCount(filters);

  return (
    <div
      className="card"
      style={{ padding: 12, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, marginBottom: 16 }}
    >
      <input
        className="input"
        placeholder="Search tasks…"
        value={filters.search}
        onChange={(e) => setFilters({ ...filters, search: e.target.value })}
        style={{ width: 220, flex: "0 0 auto" }}
      />

      {/* Assignees */}
      <div style={{ display: "flex", gap: 5, alignItems: "center" }}>
        {members.map((m) => {
          const active = filters.assignees.includes(m.id);
          return (
            <button
              key={m.id}
              title={m.name}
              onClick={() => setFilters({ ...filters, assignees: toggle(filters.assignees, m.id) })}
              style={{
                background: "none", border: "none", padding: 0, borderRadius: "50%",
                outline: active ? "2px solid var(--accent)" : "2px solid transparent",
                outlineOffset: 1, opacity: active || filters.assignees.length === 0 ? 1 : 0.5,
              }}
            >
              <Avatar name={m.name} seed={m.id} size={26} />
            </button>
          );
        })}
      </div>

      {/* Priorities */}
      <div style={{ display: "flex", gap: 5 }}>
        {PRIORITIES.filter((p) => p.value !== "none").map((p) => {
          const active = filters.priorities.includes(p.value);
          return (
            <button
              key={p.value}
              className={`chip ${active ? "active" : ""}`}
              style={{ padding: "4px 9px", fontSize: 12.5 }}
              onClick={() => setFilters({ ...filters, priorities: toggle(filters.priorities, p.value) })}
            >
              <span className="dot" style={{ background: p.color }} /> {p.label}
            </button>
          );
        })}
      </div>

      {/* Labels */}
      {labels.length > 0 && (
        <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
          {labels.map((l) => {
            const active = filters.labels.includes(l.id);
            return (
              <button
                key={l.id}
                className="chip"
                style={{
                  padding: "4px 9px", fontSize: 12.5,
                  background: active ? l.color : "var(--surface-2)",
                  color: active ? "#fff" : "var(--text)",
                  borderColor: active ? l.color : "var(--border)",
                }}
                onClick={() => setFilters({ ...filters, labels: toggle(filters.labels, l.id) })}
              >
                {l.name}
              </button>
            );
          })}
        </div>
      )}

      {/* Due */}
      <select
        className="select"
        value={filters.due}
        onChange={(e) => setFilters({ ...filters, due: e.target.value as Filters["due"] })}
        style={{ width: 140, flex: "0 0 auto" }}
      >
        <option value="any">Any due date</option>
        <option value="overdue">Overdue</option>
        <option value="has">Has due date</option>
      </select>

      <span style={{ flex: 1 }} />
      {count > 0 && (
        <button className="btn subtle sm" onClick={() => setFilters(EMPTY_FILTERS)}>
          Clear filters ({count})
        </button>
      )}
    </div>
  );
}

// Pure predicate so the board page can filter task lists.
export function matchesFilters(
  task: { title: string; description: string | null; assigneeId: string | null; labelIds: string[]; priority: Priority; dueDate: string | null },
  f: Filters
): boolean {
  if (f.search) {
    const q = f.search.toLowerCase();
    if (!task.title.toLowerCase().includes(q) && !(task.description ?? "").toLowerCase().includes(q)) return false;
  }
  if (f.assignees.length && (!task.assigneeId || !f.assignees.includes(task.assigneeId))) return false;
  if (f.priorities.length && !f.priorities.includes(task.priority)) return false;
  if (f.labels.length && !f.labels.some((id) => task.labelIds.includes(id))) return false;
  if (f.due === "has" && !task.dueDate) return false;
  if (f.due === "overdue") {
    if (!task.dueDate || new Date(task.dueDate).getTime() >= Date.now()) return false;
  }
  return true;
}
