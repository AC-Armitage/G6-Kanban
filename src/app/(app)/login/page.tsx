"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAppDispatch, useAppSelector } from "@/store";
import { login } from "@/store/slices/authSlice";

export default function LoginPage() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const error = useAppSelector((s) => s.auth.error);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit() {
    setLoading(true);
    const res = await dispatch(login({ email, password }));
    if (login.fulfilled.match(res)) {
      router.push("/dashboard");
    } else {
      setLoading(false);
    }
  }

  return (
    <div style={{ display: "grid", placeItems: "center", minHeight: "100vh", padding: 20 }}>
      <div className="card" style={{ padding: 32, width: 380 }}>
        <h1 style={{ fontSize: 28, marginBottom: 6 }}>Welcome back</h1>
        <p style={{ color: "var(--muted)", marginBottom: 24 }}>Sign in to your workspace</p>
        <div style={{ display: "grid", gap: 12 }}>
          <input className="input" placeholder="Email" type="email"
            value={email} onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && onSubmit()} />
          <input className="input" placeholder="Password" type="password"
            value={password} onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && onSubmit()} />
          {error && <p style={{ color: "var(--accent)", fontSize: 14 }}>{error}</p>}
          <button className="btn" onClick={onSubmit} disabled={loading}
            style={{ opacity: loading ? 0.7 : 1 }}>
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </div>
        <p style={{ marginTop: 18, color: "var(--muted)", fontSize: 14 }}>
          No account? <Link href="/register" style={{ color: "var(--accent-2)" }}>Create one</Link>
        </p>
      </div>
    </div>
  );
}
