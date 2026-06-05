"use client";
import Link from "next/link";
import {
  KanbanSquare, Users, Bell, Zap, CheckSquare, Tags,
  ArrowRight, MoveHorizontal,
} from "lucide-react";

const FEATURES = [
  { Icon: KanbanSquare, title: "Drag-and-drop boards", desc: "Organise work into columns and move cards with a fluid, real-time board." },
  { Icon: Users, title: "Team collaboration", desc: "Invite teammates, assign tasks, and see who's viewing a board live." },
  { Icon: Zap, title: "Realtime updates", desc: "Changes sync instantly across everyone on the board — no refresh needed." },
  { Icon: CheckSquare, title: "Checklists & priorities", desc: "Break tasks down, set priorities, and track progress at a glance." },
  { Icon: Tags, title: "Labels & filters", desc: "Tag and filter cards so the right work is always in front of you." },
  { Icon: Bell, title: "Smart notifications", desc: "Stay in the loop on assignments, invites, and activity that matters." },
];

export default function Home() {
  return (
    <div style={{ maxWidth: 1000, margin: "0 auto", padding: "56px 20px 64px" }}>
      {/* Hero */}
      <section style={{ textAlign: "center", marginBottom: 56 }}>
        <span className="badge" style={{ background: "var(--accent-soft)", color: "var(--accent)", border: "1px solid var(--border)", marginBottom: 18 }}>
          <MoveHorizontal size={13} /> Collaborative Kanban
        </span>
        <h1 style={{ fontSize: 44, lineHeight: 1.1, letterSpacing: "-0.02em", maxWidth: 720, margin: "0 auto" }}>
          Plan, track, and ship work{" "}
          <span style={{ background: "linear-gradient(120deg, var(--accent), var(--accent-2))", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>
            together
          </span>
        </h1>
        <p style={{ color: "var(--muted)", fontSize: 17, maxWidth: 560, margin: "16px auto 28px", lineHeight: 1.6 }}>
          A fast, real-time Kanban workspace for your team. Organise boards, assign tasks,
          and keep everyone moving in the same direction.
        </p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
          <Link href="/dashboard" className="btn" style={{ padding: "12px 22px", fontSize: 15, gap: 8 }}>
            Go to your workspace <ArrowRight size={17} />
          </Link>
          <Link href="/notifications" className="btn ghost" style={{ padding: "12px 22px", fontSize: 15, gap: 8 }}>
            <Bell size={16} /> Notifications
          </Link>
        </div>
      </section>

      {/* Features */}
      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16 }}>
        {FEATURES.map(({ Icon, title, desc }) => (
          <div key={title} className="card lift" style={{ padding: 22 }}>
            <span style={{ width: 44, height: 44, borderRadius: 11, display: "grid", placeItems: "center", background: "var(--accent-soft)", color: "var(--accent)", marginBottom: 14 }}>
              <Icon size={22} />
            </span>
            <h3 style={{ fontSize: 16, marginBottom: 6 }}>{title}</h3>
            <p style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.55 }}>{desc}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
