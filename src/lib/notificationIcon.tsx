import {
  Bell,
  UserPlus,
  CheckSquare,
  MessageSquare,
  Calendar,
  Users,
  type LucideIcon,
} from "lucide-react";

/** Pick a meaningful icon + tint for a notification from its message text. */
export function notificationIcon(message: string): { Icon: LucideIcon; color: string } {
  const m = message.toLowerCase();
  if (m.includes("assigned")) return { Icon: CheckSquare, color: "var(--accent)" };
  if (m.includes("invit") || m.includes("added you")) return { Icon: UserPlus, color: "var(--success)" };
  if (m.includes("comment") || m.includes("mention")) return { Icon: MessageSquare, color: "var(--accent-2)" };
  if (m.includes("due") || m.includes("overdue")) return { Icon: Calendar, color: "var(--warning)" };
  if (m.includes("team")) return { Icon: Users, color: "var(--accent)" };
  return { Icon: Bell, color: "var(--muted)" };
}
