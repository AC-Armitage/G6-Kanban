"use client";
import { useEffect } from "react";
import Link from "next/link";
import { useAppDispatch, useAppSelector } from "@/store";
import { fetchNotifications, markAllRead } from "@/store/slices/notificationSlice";
import { api } from "@/lib/api";
import { notificationIcon } from "@/lib/notificationIcon";
import { ArrowLeft, CheckCheck, BellOff } from "lucide-react";

export default function NotificationsPage() {
  const dispatch = useAppDispatch();
  const notifications = useAppSelector((s) => s.notifications.items);

  useEffect(() => {
    dispatch(fetchNotifications());
  }, [dispatch]);

  async function handleMarkAllRead() {
    await api("/api/notifications", { method: "PATCH" });
    dispatch(markAllRead());
  }

  const hasUnread = notifications.some((n) => !n.read);

  return (
    <div style={{ maxWidth: 640, margin: "0 auto", padding: "32px 20px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 24,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <Link href="/dashboard" className="btn icon" aria-label="Back to dashboard">
            <ArrowLeft size={18} />
          </Link>
          <h1 style={{ fontSize: 24 }}>Notifications</h1>
        </div>
        {hasUnread && (
          <button className="btn ghost" onClick={handleMarkAllRead} style={{ gap: 6 }}>
            <CheckCheck size={16} /> Mark all read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="card" style={{ padding: 48, textAlign: "center", color: "var(--muted)" }}>
          <BellOff size={32} style={{ marginBottom: 10, opacity: 0.6 }} />
          <p>No notifications yet.</p>
        </div>
      ) : (
        <div style={{ display: "grid", gap: 10 }}>
          {notifications.map((n) => {
            const { Icon, color } = notificationIcon(n.message);
            return (
              <div
                key={n.id}
                className="card"
                style={{
                  display: "flex",
                  gap: 14,
                  alignItems: "flex-start",
                  padding: "14px 16px",
                  opacity: n.read ? 0.6 : 1,
                  borderLeft: n.read ? "3px solid transparent" : "3px solid var(--accent)",
                }}
              >
                <span
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 10,
                    flexShrink: 0,
                    display: "grid",
                    placeItems: "center",
                    background: "var(--surface-2)",
                    color,
                  }}
                >
                  <Icon size={18} />
                </span>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <p style={{ fontSize: 14 }}>{n.message}</p>
                  <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>
                {!n.read && (
                  <span className="dot" style={{ background: "var(--accent)", marginTop: 6 }} />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
