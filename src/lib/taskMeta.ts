import type { Priority } from "@/store/slices/boardSlice";

export const PRIORITIES: { value: Priority; label: string; color: string }[] = [
  { value: "none", label: "No priority", color: "var(--p-none)" },
  { value: "low", label: "Low", color: "var(--p-low)" },
  { value: "medium", label: "Medium", color: "var(--p-medium)" },
  { value: "high", label: "High", color: "var(--p-high)" },
  { value: "urgent", label: "Urgent", color: "var(--p-urgent)" },
];

export function priorityMeta(p: Priority) {
  return PRIORITIES.find((x) => x.value === p) ?? PRIORITIES[0];
}

// A friendly preset palette for creating labels.
export const LABEL_COLORS = [
  "#ef4444", "#f97316", "#f59e0b", "#84cc16", "#10b981",
  "#06b6d4", "#3b82f6", "#6366f1", "#a855f7", "#ec4899",
  "#64748b", "#14b8a6",
];

export interface DueInfo {
  label: string;
  tone: "overdue" | "soon" | "normal";
}

export function formatDue(due: string | null): DueInfo | null {
  if (!due) return null;
  const date = new Date(due);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfDue = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const dayMs = 86400000;
  const diffDays = Math.round((startOfDue - startOfToday) / dayMs);

  let label: string;
  if (diffDays === 0) label = "Today";
  else if (diffDays === 1) label = "Tomorrow";
  else if (diffDays === -1) label = "Yesterday";
  else label = date.toLocaleDateString(undefined, { month: "short", day: "numeric" });

  const tone: DueInfo["tone"] = diffDays < 0 ? "overdue" : diffDays <= 2 ? "soon" : "normal";
  return { label, tone };
}

export function dueToneColor(tone: DueInfo["tone"]): string {
  return tone === "overdue" ? "var(--danger)" : tone === "soon" ? "var(--warning)" : "var(--muted)";
}

// Datetime-local <input> needs "YYYY-MM-DDTHH:mm" in local time.
export function toDateTimeLocal(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
