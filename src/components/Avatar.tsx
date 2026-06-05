"use client";

const PALETTE = [
  "#6366f1", "#0ea5e9", "#14b8a6", "#10b981", "#f59e0b",
  "#ef4444", "#ec4899", "#8b5cf6", "#f97316", "#06b6d4",
];

function colorFor(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

interface Props {
  name: string;
  seed?: string;
  size?: number;
  title?: string;
}

export function Avatar({ name, seed, size = 28, title }: Props) {
  return (
    <span
      className="avatar"
      title={title ?? name}
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.4),
        background: colorFor(seed ?? name),
      }}
    >
      {initials(name)}
    </span>
  );
}
