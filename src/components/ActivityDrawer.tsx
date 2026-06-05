"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Avatar } from "./Avatar";

export interface Activity {
  id: string;
  message: string;
  createdAt: string;
  user: { id: string; name: string };
}

interface Props {
  boardId: string;
  liveItem?: Activity | null;
  onClose: () => void;
}

export function ActivityDrawer({ boardId, liveItem, onClose }: Props) {
  const [items, setItems] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<{ activities: Activity[] }>(`/api/boards/${boardId}/activity`)
      .then((r) => setItems(r.activities))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [boardId]);

  // Prepend any live activity pushed from the board page.
  useEffect(() => {
    if (liveItem) setItems((prev) => (prev.some((i) => i.id === liveItem.id) ? prev : [liveItem, ...prev]));
  }, [liveItem]);

  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 89 }} />
      <aside className="drawer">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 18px", borderBottom: "1px solid var(--border)" }}>
          <strong style={{ fontSize: 15 }}>Activity</strong>
          <button className="btn icon" onClick={onClose}>×</button>
        </div>
        <div style={{ flex: 1, overflowY: "auto", padding: 16 }}>
          {loading ? (
            <div className="loading-row"><span className="spinner" /> Loading…</div>
          ) : items.length === 0 ? (
            <p style={{ color: "var(--muted)", fontSize: 14 }}>No activity yet.</p>
          ) : (
            <div style={{ display: "grid", gap: 14 }}>
              {items.map((a) => (
                <div key={a.id} style={{ display: "flex", gap: 10 }}>
                  <Avatar name={a.user.name} seed={a.user.id} size={28} />
                  <div style={{ fontSize: 13.5, lineHeight: 1.4 }}>
                    <span><strong style={{ fontWeight: 600 }}>{a.user.name}</strong> {a.message}</span>
                    <div style={{ fontSize: 11.5, color: "var(--faint)", marginTop: 2 }}>
                      {new Date(a.createdAt).toLocaleString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
