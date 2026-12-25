import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { PageLoader } from "@/components/site/PageLoader";
import { addPlayer, updatePlayer, removePlayer, setTeamCaptain, submitRegistration, fetchCaptainTeam, type CaptainTeam } from "@/lib/captain-actions";

const POSITIONS = ["GK", "DEF", "MID", "FWD"];
const field = "rounded-[10px] px-2.5 py-2 text-sm outline-none";
const fieldStyle = { background: "var(--raised)", color: "var(--text)", border: "1px solid var(--navy-line)" } as const;
const STATUS: Record<string, { label: string; tone: string }> = {
  approved: { label: "Approved", tone: "#5fbf6a" }, pending: { label: "Waiting for approval", tone: "var(--orange)" }, changes_requested: { label: "Changes asked", tone: "var(--live)" },
};

export default function CaptainSquad() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const teamId = user?.teamId ?? null;
  const [team, setTeam] = useState<CaptainTeam | null>(null);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [num, setNum] = useState("");
  const [pos, setPos] = useState("MID");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const reload = () => { if (teamId) fetchCaptainTeam(teamId).then((t) => { setTeam(t); setLoading(false); }); else setLoading(false); };
  useEffect(reload, [teamId]);

  const add = async () => {
    if (!teamId || !name.trim()) return;
    setBusy(true); setStatus(null);
    const r = await addPlayer(teamId, { displayName: name, shirtNumber: num ? Number(num) : null, position: pos });
    setBusy(false);
    if (r.ok) { setName(""); setNum(""); reload(); } else setStatus(r.error ?? "Could not add the player.");
  };
  const remove = async (id: string) => { const r = await removePlayer(id); if (r.ok) reload(); else setStatus(r.error ?? "Could not remove."); };
  const makeCaptain = async (id: string) => { if (!teamId) return; const r = await setTeamCaptain(teamId, id); if (r.ok) reload(); };
  const submit = async () => {
    if (!teamId) return;
    setBusy(true); setStatus(null);
    const r = await submitRegistration(teamId);
    setBusy(false);
    if (r.ok) { reload(); setStatus("Sent to the organizers for approval."); } else setStatus(r.error ?? "Could not submit.");
  };

  return (
    <div className="min-h-screen" style={{ background: "var(--ground)", color: "var(--text)" }}>
      <header className="sticky top-0 z-30" style={{ background: "var(--orange)" }}>
        <div className="mx-auto flex h-14 max-w-[820px] items-center gap-3 px-4">
          <span className="text-sm font-black" style={{ color: "var(--ink)" }}>Team area</span>
          <Link to="/" className="rounded-full px-2.5 py-1 text-[11px] font-bold" style={{ background: "rgba(28,52,71,.14)", color: "var(--ink)" }}>See the site</Link>
          <div className="ms-auto flex items-center gap-3">
            {user && <span className="hidden text-xs font-bold sm:inline" style={{ color: "var(--ink)" }}>{user.displayName}</span>}
            <button onClick={async () => { await signOut(); navigate("/sign-in"); }} className="rounded-full px-3 py-1.5 text-xs font-bold" style={{ background: "var(--ink)", color: "var(--text)" }}>Sign out</button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[820px] px-4 py-6">
        {loading ? <PageLoader /> : !teamId || !team ? (
          <div className="rounded-[18px] p-6" style={{ background: "var(--panel)" }}>
            <h1 className="m-0 text-xl font-black">No team linked yet</h1>
            <p className="mt-1 text-sm" style={{ color: "var(--muted-on-navy)" }}>Your account isn't linked to a team. Ask the organizers to invite you as a captain for your team.</p>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="m-0 text-2xl font-black">{team.name}</h1>
                <p className="mt-1 text-sm" style={{ color: "var(--muted-on-navy)" }}>Your squad, {team.players.length} player{team.players.length === 1 ? "" : "s"}.</p>
              </div>
              <span className="rounded-full px-3 py-1.5 text-xs font-black" style={{ background: "var(--panel)", color: STATUS[team.status]?.tone ?? "var(--text)" }}>{STATUS[team.status]?.label ?? team.status}</span>
            </div>

            {/* add a player */}
            <div className="mt-4 rounded-[18px] p-4" style={{ background: "var(--panel)" }}>
              <h2 className="m-0 mb-2 text-base font-black">Add a player</h2>
              <div className="flex flex-wrap items-end gap-2">
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Player name" className={field} style={{ ...fieldStyle, flex: "1 1 180px" }} />
                <input value={num} onChange={(e) => setNum(e.target.value.replace(/[^0-9]/g, ""))} inputMode="numeric" placeholder="#" className={field} style={{ ...fieldStyle, width: 64 }} />
                <select value={pos} onChange={(e) => setPos(e.target.value)} className={field} style={fieldStyle}>{POSITIONS.map((p) => <option key={p} value={p}>{p}</option>)}</select>
                <button onClick={add} disabled={busy || !name.trim()} className="rounded-full px-4 py-2 text-sm font-black disabled:opacity-60" style={{ background: "var(--orange)", color: "var(--ink)" }}>Add</button>
              </div>
            </div>

            {/* squad */}
            <div className="mt-4 overflow-hidden rounded-[18px]" style={{ background: "var(--panel)" }}>
              {team.players.length === 0 ? (
                <p className="m-0 p-5 text-sm" style={{ color: "var(--muted-on-navy)" }}>No players yet. Add your squad above.</p>
              ) : team.players.map((p, i) => (
                <PlayerRow key={p.id} p={p} isCaptain={team.captainId === p.id} top={i > 0} onSaved={reload} onRemove={() => remove(p.id)} onCaptain={() => makeCaptain(p.id)} />
              ))}
            </div>

            {status && <p className="mt-3 text-sm font-semibold" style={{ color: status.startsWith("Sent") ? "#5fbf6a" : "var(--live)" }}>{status}</p>}

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button onClick={submit} disabled={busy || team.players.length === 0} className="rounded-full px-5 py-2.5 text-sm font-black disabled:opacity-60" style={{ background: "var(--orange)", color: "var(--ink)" }}>Submit for approval</button>
              <Link to={`/team/${team.slug}`} className="text-sm font-bold" style={{ color: "var(--muted-on-navy)" }}>View our public page →</Link>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

function PlayerRow({ p, isCaptain, top, onSaved, onRemove, onCaptain }: {
  p: { id: string; displayName: string; shirtNumber: number | null; position: string };
  isCaptain: boolean; top: boolean; onSaved: () => void; onRemove: () => void; onCaptain: () => void;
}) {
  const [name, setName] = useState(p.displayName);
  const [num, setNum] = useState(p.shirtNumber?.toString() ?? "");
  const [pos, setPos] = useState(p.position);
  const dirty = name.trim() !== p.displayName || num !== (p.shirtNumber?.toString() ?? "") || pos !== p.position;
  const save = async () => { if (!dirty || !name.trim()) return; const r = await updatePlayer(p.id, { displayName: name, shirtNumber: num ? Number(num) : null, position: pos }); if (r.ok) onSaved(); };
  return (
    <div className="flex flex-wrap items-center gap-2 p-3" style={{ borderTop: top ? "1px solid var(--navy-line)" : undefined }}>
      <input value={num} onChange={(e) => setNum(e.target.value.replace(/[^0-9]/g, ""))} onBlur={save} inputMode="numeric" className={field} style={{ ...fieldStyle, width: 52, textAlign: "center" }} />
      <input value={name} onChange={(e) => setName(e.target.value)} onBlur={save} className={field} style={{ ...fieldStyle, flex: "1 1 160px" }} />
      <select value={pos} onChange={(e) => setPos(e.target.value)} onBlur={save} className={field} style={fieldStyle}>{POSITIONS.map((x) => <option key={x} value={x}>{x}</option>)}</select>
      <button onClick={onCaptain} className="rounded-full px-3 py-1.5 text-xs font-bold" style={{ background: isCaptain ? "var(--orange)" : "var(--raised)", color: isCaptain ? "var(--ink)" : "var(--muted-on-navy)" }}>{isCaptain ? "Captain" : "Make captain"}</button>
      <button onClick={onRemove} className="rounded-full px-3 py-1.5 text-xs font-bold" style={{ background: "var(--raised)", color: "var(--live)" }}>Remove</button>
    </div>
  );
}
