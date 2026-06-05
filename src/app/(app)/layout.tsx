"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store";
import { fetchMe, logout } from "@/store/slices/authSlice";
import { fetchNotifications, pushNotification, markAllRead, Notification } from "@/store/slices/notificationSlice";
import { setTheme } from "@/store/slices/uiSlice";
import { getSocket, SOCKET_EVENTS } from "@/lib/socket";
import { api } from "@/lib/api";
import { Avatar } from "@/components/Avatar";
import { ToastViewport } from "@/components/Toast";
import { notificationIcon } from "@/lib/notificationIcon";
import { Bell, Sun, Moon, LayoutDashboard, LogOut, KanbanSquare, CheckCheck } from "lucide-react";

// These routes render their own full-screen layout (centered card).
const NO_NAV = ["/login", "/register"];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const pathname = usePathname();
  const user = useAppSelector((s) => s.auth.user);
  const theme = useAppSelector((s) => s.ui.theme);
  const notifications = useAppSelector((s) => s.notifications.items);
  const unread = notifications.filter((n) => !n.read).length;

  const showNav = !NO_NAV.includes(pathname ?? "");

  // Sync redux theme with what the no-FOUC script already applied to <html>.
  useEffect(() => {
    const applied = (document.documentElement.dataset.theme as "light" | "dark") || "dark";
    if (applied !== theme) dispatch(setTheme(applied));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Hydrate auth + notifications on every page that shows the nav.
  useEffect(() => {
    if (!showNav) return;
    dispatch(fetchMe());
    dispatch(fetchNotifications());
  }, [showNav, dispatch]);

  // Once we know the user, join their personal room + apply their saved theme.
  useEffect(() => {
    if (!user) return;
    const socket = getSocket();
    socket.emit(SOCKET_EVENTS.JOIN_USER, user.id);
    const onNotification = (n: Notification) => dispatch(pushNotification(n));
    socket.on(SOCKET_EVENTS.NOTIFICATION, onNotification);

    if (user.theme && user.theme !== theme) dispatch(setTheme(user.theme));

    return () => {
      socket.off(SOCKET_EVENTS.NOTIFICATION, onNotification);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, dispatch]);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    dispatch(setTheme(next));
    api("/api/auth/me", { method: "PATCH", body: JSON.stringify({ theme: next }) }).catch(() => {});
  }

  async function handleLogout() {
    await dispatch(logout());
    router.push("/login");
  }

  if (!showNav) return <>{children}</>;

  return (
    <>
      <nav
        style={{
          position: "sticky", top: 0, zIndex: 40,
          background: "color-mix(in srgb, var(--surface) 88%, transparent)",
          backdropFilter: "blur(10px)",
          borderBottom: "1px solid var(--border)",
          padding: "0 22px", height: 56,
          display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16,
        }}
      >
        <Link href="/dashboard" style={{ display: "flex", alignItems: "center", gap: 9, fontWeight: 700, fontSize: 16 }}>
          <span style={{
            width: 28, height: 28, borderRadius: 8,
            background: "linear-gradient(135deg, var(--accent), var(--accent-2))",
            display: "grid", placeItems: "center", color: "#fff",
          }}><KanbanSquare size={16} /></span>
          Kanban
        </Link>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <NotificationsBell
            count={unread}
            items={notifications}
            onMarkAll={async () => {
              await api("/api/notifications", { method: "PATCH" });
              dispatch(markAllRead());
            }}
          />
          <button
            className="btn ghost icon"
            onClick={toggleTheme}
            title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            aria-label="Toggle theme"
            style={{ background: "var(--surface-2)", borderColor: "var(--border)", color: "var(--text)" }}
          >
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          {user && <UserMenu name={user.name} email={user.email} onLogout={handleLogout} />}
        </div>
      </nav>

      {children}
      <ToastViewport />
    </>
  );
}

function useOutsideClose(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open, onClose]);
  return ref;
}

function NotificationsBell({
  count, items, onMarkAll,
}: { count: number; items: Notification[]; onMarkAll: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useOutsideClose(open, () => setOpen(false));

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button className="btn icon" onClick={() => setOpen((o) => !o)} title="Notifications" style={{ position: "relative" }}>
        <Bell size={19} />
        {count > 0 && (
          <span style={{
            position: "absolute", top: 3, right: 3, minWidth: 16, height: 16, padding: "0 4px",
            background: "var(--danger)", color: "#fff", borderRadius: 999, fontSize: 10, fontWeight: 700,
            display: "grid", placeItems: "center", border: "2px solid var(--surface)",
          }}>{count > 9 ? "9+" : count}</span>
        )}
      </button>
      {open && (
        <div className="menu" style={{ position: "absolute", right: 0, top: "calc(100% + 8px)", width: 320, padding: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 14px", borderBottom: "1px solid var(--border)" }}>
            <strong style={{ fontSize: 14 }}>Notifications</strong>
            {count > 0 && (
              <button className="btn subtle sm" onClick={onMarkAll} style={{ padding: "2px 6px", gap: 5 }}>
                <CheckCheck size={14} /> Mark all read
              </button>
            )}
          </div>
          <div style={{ maxHeight: 340, overflowY: "auto" }}>
            {items.length === 0 ? (
              <p style={{ padding: 18, color: "var(--muted)", fontSize: 13, textAlign: "center" }}>You're all caught up.</p>
            ) : (
              items.slice(0, 12).map((n) => {
                const { Icon, color } = notificationIcon(n.message);
                return (
                  <div key={n.id} style={{
                    display: "flex", gap: 10, alignItems: "flex-start",
                    padding: "10px 14px", borderBottom: "1px solid var(--border)",
                    background: n.read ? "transparent" : "var(--accent-soft)",
                  }}>
                    <span style={{
                      width: 28, height: 28, borderRadius: 8, flexShrink: 0, marginTop: 1,
                      display: "grid", placeItems: "center",
                      background: "var(--surface-2)", color,
                    }}><Icon size={15} /></span>
                    <div style={{ minWidth: 0 }}>
                      <p style={{ fontSize: 13.5 }}>{n.message}</p>
                      <p style={{ fontSize: 11, color: "var(--muted)", marginTop: 3 }}>
                        {new Date(n.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
          <Link href="/notifications" onClick={() => setOpen(false)} style={{ display: "block", textAlign: "center", padding: "10px", fontSize: 13, color: "var(--accent)" }}>
            View all
          </Link>
        </div>
      )}
    </div>
  );
}

function UserMenu({ name, email, onLogout }: { name: string; email: string; onLogout: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useOutsideClose(open, () => setOpen(false));

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button onClick={() => setOpen((o) => !o)} style={{ background: "none", border: "none", padding: 2, borderRadius: "50%" }}>
        <Avatar name={name} size={32} />
      </button>
      {open && (
        <div className="menu" style={{ position: "absolute", right: 0, top: "calc(100% + 8px)" }}>
          <div style={{ padding: "8px 10px 10px", borderBottom: "1px solid var(--border)", marginBottom: 6 }}>
            <p style={{ fontSize: 14, fontWeight: 600 }}>{name}</p>
            <p style={{ fontSize: 12, color: "var(--muted)" }}>{email}</p>
          </div>
          <Link href="/dashboard" onClick={() => setOpen(false)} className="menu-item"><LayoutDashboard size={16} /> Dashboard</Link>
          <Link href="/notifications" onClick={() => setOpen(false)} className="menu-item"><Bell size={16} /> Notifications</Link>
          <button className="menu-item danger" onClick={onLogout}><LogOut size={16} /> Log out</button>
        </div>
      )}
    </div>
  );
}
