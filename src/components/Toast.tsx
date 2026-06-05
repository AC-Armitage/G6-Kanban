"use client";
import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/store";
import { dismissToast, Toast as ToastT } from "@/store/slices/uiSlice";
import { CheckCircle2, XCircle, Info, X, type LucideIcon } from "lucide-react";

const ICONS: Record<string, LucideIcon> = { success: CheckCircle2, error: XCircle, info: Info };

function ToastItem({ toast }: { toast: ToastT }) {
  const dispatch = useAppDispatch();
  useEffect(() => {
    const t = setTimeout(() => dispatch(dismissToast(toast.id)), 4000);
    return () => clearTimeout(t);
  }, [toast.id, dispatch]);

  const color =
    toast.kind === "success" ? "var(--success)" :
    toast.kind === "error" ? "var(--danger)" : "var(--accent)";
  const Icon = ICONS[toast.kind];

  return (
    <div className={`toast ${toast.kind}`}>
      <span style={{ color, flexShrink: 0, marginTop: 1, display: "inline-flex" }}>
        <Icon size={18} />
      </span>
      <span style={{ flex: 1 }}>{toast.message}</span>
      <button
        onClick={() => dispatch(dismissToast(toast.id))}
        aria-label="Dismiss"
        style={{ background: "none", border: "none", color: "var(--muted)", lineHeight: 1, display: "inline-flex" }}
      >
        <X size={16} />
      </button>
    </div>
  );
}

export function ToastViewport() {
  const toasts = useAppSelector((s) => s.ui.toasts);
  if (toasts.length === 0) return null;
  return (
    <div className="toast-viewport">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </div>
  );
}
