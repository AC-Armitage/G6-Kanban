"use client";
import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { getSocket, SOCKET_EVENTS } from "@/lib/socket";
import { useAppDispatch, useAppSelector } from "@/store";
import { fetchMe } from "@/store/slices/authSlice";
import { addToast } from "@/store/slices/uiSlice";
import { InputModal } from "@/components/Modal";
import {
  Users, LayoutGrid, Crown, Plus, Mail, KanbanSquare,
  ChevronRight, ShieldCheck, FolderPlus,
} from "lucide-react";

interface Team { id: string; name: string; role: string }
interface Board { id: string; title: string; teamId: string }

export default function Dashboard() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const user = useAppSelector((s) => s.auth.user);
  const [teams, setTeams] = useState<Team[]>([]);
  const [boardsByTeam, setBoardsByTeam] = useState<Record<string, Board[]>>({});
  const [loading, setLoading] = useState(true);
  const [showTeamModal, setShowTeamModal] = useState(false);
  const [boardModalTeam, setBoardModalTeam] = useState<string | null>(null);
  const [inviteEmail, setInviteEmail] = useState<Record<string, string>>({});
  const [inviting, setInviting] = useState<Record<string, boolean>>({});

  const load = useCallback(async () => {
    const me = await dispatch(fetchMe());
    if (!fetchMe.fulfilled.match(me)) { router.push("/login"); return; }
    try {
      const { teams } = await api<{ teams: Team[] }>("/api/teams");
      setTeams(teams);
      // Fetch every team's boards in parallel so we can show real totals.
      const entries = await Promise.all(
        teams.map(async (t) => {
          try {
            const { boards } = await api<{ boards: Board[] }>(`/api/teams/${t.id}/boards`);
            return [t.id, boards] as const;
          } catch {
            return [t.id, [] as Board[]] as const;
          }
        })
      );
      setBoardsByTeam(Object.fromEntries(entries));
    } finally {
      setLoading(false);
    }
  }, [dispatch, router]);

  useEffect(() => { load(); }, [load]);

  // Live-update the team list when this user is added to a team elsewhere.
  useEffect(() => {
    const socket = getSocket();
    const onTeamAdded = (team: Team) =>
      setTeams((prev) => (prev.some((t) => t.id === team.id) ? prev : [...prev, team]));
    socket.on(SOCKET_EVENTS.TEAM_ADDED, onTeamAdded);
    return () => {
      socket.off(SOCKET_EVENTS.TEAM_ADDED, onTeamAdded);
    };
  }, []);

  async function createTeam(name: string) {
    await api("/api/teams", { method: "POST", body: JSON.stringify({ name }) });
    await load();
  }

  async function createBoard(teamId: string, title: string) {
    const { board } = await api<{ board: Board }>("/api/boards", {
      method: "POST", body: JSON.stringify({ teamId, title }),
    });
    router.push(`/board/${board.id}`);
  }

  async function invite(teamId: string) {
    const email = inviteEmail[teamId];
    if (!email) return;
    setInviting((p) => ({ ...p, [teamId]: true }));
    try {
      await api("/api/invitations", {
        method: "POST", body: JSON.stringify({ teamId, email }),
      });
      dispatch(addToast(`Invitation sent to ${email}`, "success"));
      setInviteEmail((p) => ({ ...p, [teamId]: "" }));
    } catch (err: unknown) {
      dispatch(addToast((err as Error).message ?? "Failed to send invite", "error"));
    } finally {
      setInviting((p) => ({ ...p, [teamId]: false }));
    }
  }

  const totalBoards = Object.values(boardsByTeam).reduce((sum, b) => sum + b.length, 0);
  const ownedTeams = teams.filter((t) => t.role === "owner" || t.role === "admin").length;
  const greeting = (() => {
    const h = new Date().getHours();
    return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  })();

  return (
    <div style={{ maxWidth: 960, margin: "0 auto", padding: "32px 20px" }}>
      <header style={{ marginBottom: 24, display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 16, flexWrap: "wrap" }}>
        <div>
          <p style={{ color: "var(--muted)", fontSize: 14 }}>{greeting}{user ? `, ${user.name.split(" ")[0]}` : ""}</p>
          <h1 style={{ fontSize: 28, marginTop: 2 }}>Your workspace</h1>
        </div>
        <button className="btn" onClick={() => setShowTeamModal(true)} style={{ whiteSpace: "nowrap", gap: 6 }}>
          <Plus size={16} /> New team
        </button>
      </header>

      {/* ---- Stats ---- */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14, marginBottom: 28 }}>
        <StatCard icon={<Users size={20} />} value={loading ? "—" : teams.length} label="Teams" />
        <StatCard icon={<LayoutGrid size={20} />} value={loading ? "—" : totalBoards} label="Boards" />
        <StatCard icon={<Crown size={20} />} value={loading ? "—" : ownedTeams} label="Managed teams" />
      </div>

      {loading ? (
        <div style={{ display: "grid", gap: 16 }}>
          {[0, 1].map((i) => (
            <div key={i} className="skeleton" style={{ height: 150 }} />
          ))}
        </div>
      ) : teams.length === 0 ? (
        <div className="card" style={{ padding: 48, textAlign: "center" }}>
          <div style={{ width: 56, height: 56, borderRadius: 14, margin: "0 auto 16px", display: "grid", placeItems: "center", background: "var(--accent-soft)", color: "var(--accent)" }}>
            <FolderPlus size={26} />
          </div>
          <h2 style={{ fontSize: 18, marginBottom: 6 }}>Create your first team</h2>
          <p style={{ color: "var(--muted)", marginBottom: 18, fontSize: 14 }}>
            Teams group your boards and the people you collaborate with.
          </p>
          <button className="btn" onClick={() => setShowTeamModal(true)} style={{ margin: "0 auto", gap: 6 }}>
            <Plus size={16} /> New team
          </button>
        </div>
      ) : (
        <div style={{ display: "grid", gap: 18 }}>
          {teams.map((team) => {
            const boards = boardsByTeam[team.id] ?? [];
            const canManage = team.role !== "member";
            return (
              <div key={team.id} className="card" style={{ padding: 0, overflow: "hidden" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 20px", borderBottom: "1px solid var(--border)" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
                    <span style={{ width: 38, height: 38, borderRadius: 10, flexShrink: 0, display: "grid", placeItems: "center", background: "linear-gradient(135deg, var(--accent), var(--accent-2))", color: "#fff", fontWeight: 700 }}>
                      {team.name.charAt(0).toUpperCase()}
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <h2 style={{ fontSize: 18, lineHeight: 1.2 }}>{team.name}</h2>
                      <RoleBadge role={team.role} />
                    </div>
                  </div>
                  <button className="btn" onClick={() => setBoardModalTeam(team.id)} style={{ gap: 6, whiteSpace: "nowrap" }}>
                    <Plus size={16} /> Board
                  </button>
                </div>

                <div style={{ padding: 20 }}>
                  {boards.length === 0 ? (
                    <button
                      onClick={() => setBoardModalTeam(team.id)}
                      className="lift"
                      style={{
                        width: "100%", textAlign: "left", display: "flex", alignItems: "center", gap: 12,
                        padding: 16, border: "1px dashed var(--border-strong)", borderRadius: "var(--radius)",
                        background: "transparent", color: "var(--muted)",
                      }}
                    >
                      <Plus size={18} /> No boards yet — create your first one
                    </button>
                  ) : (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 12 }}>
                      {boards.map((b) => (
                        <button
                          key={b.id}
                          className="card lift"
                          onClick={() => router.push(`/board/${b.id}`)}
                          style={{ display: "flex", alignItems: "center", gap: 11, padding: "13px 14px", textAlign: "left", cursor: "pointer", background: "var(--surface-2)" }}
                        >
                          <span style={{ width: 34, height: 34, borderRadius: 9, flexShrink: 0, display: "grid", placeItems: "center", background: "var(--accent-soft)", color: "var(--accent)" }}>
                            <KanbanSquare size={18} />
                          </span>
                          <span style={{ flex: 1, fontWeight: 600, fontSize: 14, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {b.title}
                          </span>
                          <ChevronRight size={16} style={{ color: "var(--faint)" }} />
                        </button>
                      ))}
                    </div>
                  )}

                  {canManage && (
                    <div style={{ display: "flex", gap: 8, marginTop: 16, alignItems: "center" }}>
                      <Mail size={16} style={{ color: "var(--faint)", flexShrink: 0 }} />
                      <input className="input" placeholder="Invite teammate by email"
                        value={inviteEmail[team.id] || ""}
                        onChange={(e) => setInviteEmail((p) => ({ ...p, [team.id]: e.target.value }))}
                        onKeyDown={(e) => e.key === "Enter" && invite(team.id)} />
                      <button
                        className="btn ghost"
                        onClick={() => invite(team.id)}
                        disabled={inviting[team.id]}
                        style={{ opacity: inviting[team.id] ? 0.7 : 1, whiteSpace: "nowrap" }}
                      >
                        {inviting[team.id] ? "Sending…" : "Invite"}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showTeamModal && (
        <InputModal
          title="Create a team"
          placeholder="Team name"
          onSubmit={createTeam}
          onClose={() => setShowTeamModal(false)}
        />
      )}

      {boardModalTeam && (
        <InputModal
          title="Create a board"
          placeholder="Board title"
          onSubmit={(title) => createBoard(boardModalTeam, title)}
          onClose={() => setBoardModalTeam(null)}
        />
      )}
    </div>
  );
}

function StatCard({ icon, value, label }: { icon: React.ReactNode; value: React.ReactNode; label: string }) {
  return (
    <div className="stat">
      <span className="stat-ico">{icon}</span>
      <div>
        <div className="stat-num">{value}</div>
        <div className="stat-label">{label}</div>
      </div>
    </div>
  );
}

function RoleBadge({ role }: { role: string }) {
  const isOwner = role === "owner";
  const isAdmin = role === "admin";
  const color = isOwner ? "var(--warning)" : isAdmin ? "var(--accent)" : "var(--muted)";
  const Icon = isOwner ? Crown : isAdmin ? ShieldCheck : Users;
  return (
    <span className="badge" style={{ color, background: "var(--surface-2)", border: "1px solid var(--border)", marginTop: 4, textTransform: "capitalize" }}>
      <Icon size={12} /> {role}
    </span>
  );
}
