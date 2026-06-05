"use client";
import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAppDispatch } from "@/store";
import { fetchMe } from "@/store/slices/authSlice";
import { api } from "@/lib/api";

type Status = "loading" | "success" | "error" | "unauthenticated";

export default function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const dispatch = useAppDispatch();
  const router = useRouter();
  const [status, setStatus] = useState<Status>("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function accept() {
      try {
        // Confirm the user is logged in before accepting.
        const me = await dispatch(fetchMe());
        if (!fetchMe.fulfilled.match(me)) {
          setStatus("unauthenticated");
          return;
        }

        await api("/api/invitations/accept", {
          method: "POST",
          body: JSON.stringify({ token }),
        });
        setStatus("success");
        setMessage("You've joined the team!");
        setTimeout(() => router.push("/dashboard"), 2000);
      } catch (err: unknown) {
        setStatus("error");
        setMessage((err as Error).message || "Invalid or expired invitation.");
      }
    }
    accept();
  }, [token, dispatch, router]);

  return (
    <div
      style={{
        display: "grid",
        placeItems: "center",
        minHeight: "100vh",
        padding: 20,
      }}
    >
      <div className="card" style={{ padding: 32, width: 380, textAlign: "center" }}>
        <h1 style={{ fontSize: 24, marginBottom: 16 }}>Team Invitation</h1>

        {status === "loading" && (
          <p style={{ color: "var(--muted)" }}>Processing your invitation…</p>
        )}

        {status === "success" && (
          <p style={{ color: "var(--accent-2)" }}>
            {message} Redirecting to dashboard…
          </p>
        )}

        {status === "error" && (
          <>
            <p style={{ color: "var(--accent)" }}>{message}</p>
            <button
              className="btn ghost"
              style={{ marginTop: 16 }}
              onClick={() => router.push("/dashboard")}
            >
              Go to dashboard
            </button>
          </>
        )}

        {status === "unauthenticated" && (
          <>
            <p style={{ color: "var(--muted)", marginBottom: 16 }}>
              Please sign in to accept this invitation.
            </p>
            <button
              className="btn"
              onClick={() => router.push(`/login?redirect=/invite/${token}`)}
            >
              Sign in
            </button>
          </>
        )}
      </div>
    </div>
  );
}
