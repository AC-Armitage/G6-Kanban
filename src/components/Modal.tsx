"use client";
import { useEffect, useState } from "react";
import { X } from "lucide-react";

/** Generic centered overlay dialog. Click-outside / Escape closes it. */
export function Modal({
  title,
  onClose,
  children,
  width = 420,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  width?: number;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="overlay" onClick={onClose}>
      <div
        className="modal"
        onClick={(e) => e.stopPropagation()}
        style={{ padding: 24, width, maxWidth: "100%" }}
      >
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="btn icon" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** A single-field creation dialog with built-in loading + error handling. */
export function InputModal({
  title,
  placeholder,
  submitLabel = "Create",
  onSubmit,
  onClose,
}: {
  title: string;
  placeholder: string;
  submitLabel?: string;
  onSubmit: (value: string) => Promise<void>;
  onClose: () => void;
}) {
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    if (!value.trim() || loading) return;
    setLoading(true);
    setError("");
    try {
      await onSubmit(value.trim());
      onClose();
    } catch (e: unknown) {
      setError((e as Error).message || "Something went wrong");
      setLoading(false);
    }
  }

  return (
    <Modal title={title} onClose={loading ? () => {} : onClose}>
      <input
        className="input"
        autoFocus
        placeholder={placeholder}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
        disabled={loading}
      />
      {error && (
        <p style={{ color: "var(--danger)", fontSize: 13, marginTop: 8 }}>{error}</p>
      )}
      <div className="modal-foot">
        <button className="btn ghost" onClick={onClose} disabled={loading}>
          Cancel
        </button>
        <button
          className="btn"
          onClick={submit}
          disabled={loading}
          style={{ opacity: loading ? 0.7 : 1 }}
        >
          {loading ? "Saving…" : submitLabel}
        </button>
      </div>
    </Modal>
  );
}
