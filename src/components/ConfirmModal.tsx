"use client";
import { useState } from "react";
import { Modal } from "./Modal";

interface Props {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => Promise<void> | void;
  onClose: () => void;
}

export function ConfirmModal({
  title,
  message,
  confirmLabel = "Confirm",
  danger = false,
  onConfirm,
  onClose,
}: Props) {
  const [loading, setLoading] = useState(false);

  async function confirm() {
    setLoading(true);
    try {
      await onConfirm();
      onClose();
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal title={title} onClose={loading ? () => {} : onClose}>
      <p style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.6 }}>{message}</p>
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 20 }}>
        <button className="btn ghost" onClick={onClose} disabled={loading}>
          Cancel
        </button>
        <button
          className={`btn ${danger ? "danger" : ""}`}
          onClick={confirm}
          disabled={loading}
        >
          {loading ? "Working…" : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
