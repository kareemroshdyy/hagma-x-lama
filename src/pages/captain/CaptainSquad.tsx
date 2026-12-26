import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { asset } from "@/lib/asset";
import { PageLoader } from "@/components/site/PageLoader";
import { addPlayer, updatePlayer, removePlayer, setTeamCaptain, submitRegistration, fetchCaptainTeam, type CaptainTeam } from "@/lib/captain-actions";
import "@/components/team-registration.css";

const POSITIONS = ["GK", "DEF", "MID", "FWD"];
// Inline button styles — team-registration.css resets buttons inside .hxl-reg with
// unlayered rules that would otherwise override Tailwind's (layered) utilities.
const pill = (bg: string, fg: string): React.CSSProperties => ({ background: bg, color: fg, padding: "7px 16px", borderRadius: 9999, fontSize: 13, fontWeight: 800, lineHeight: 1.1, border: 0, cursor: "pointer" });
const STATUS: Record<string, { label: string; tone: string }> = {
  approved: { label: "Approved", tone: "#1f7a3d" },
  pending: { label: "Waiting for approval", tone: "#063e5e" },
  changes_requested: { label: "Changes asked", tone: "#a81f27" },
};

// The cover's night-sky background, with base-aware asset paths (the CSS hardcodes /footer/).
const coverBg = {
  background: `url(${asset("footer/lights.svg")}) top center / 265px 60px repeat-x, linear-gradient(#0a3247 0 0) top / 100% 64px no-repeat, url(${asset("footer/pattern.svg")}) center / 150px 150px, #0a3247`,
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

  const st = team ? STATUS[team.status] : undefined;

  return (
    <div className="hxl-reg" style={{ minHeight: "100vh" }}>
      <header className="sticky top-0 z-30" style={{ background: "var(--orange)" }}>
        <div className="mx-auto flex h-14 max-w-[1320px] items-center gap-3 px-4">
          <span className="text-sm font-black" style={{ color: "#0c2636" }}>Team area</span>
          <Link to="/" style={{ ...pill("rgba(12,38,54,.14)", "#0c2636"), fontSize: 11, padding: "5px 11px" }}>See the site</Link>
          <div className="ms-auto flex items-center gap-3">
            {user && <span className="hidden text-xs font-bold sm:inline" style={{ color: "#0c2636" }}>{user.displayName}</span>}
            <button onClick={async () => { await signOut(); navigate("/sign-in"); }} style={pill("#0c2636", "#fff")}>Sign out</button>
          </div>
        </div>
      </header>

      {loading ? (
        <div className="hxl-album"><PageLoader /></div>
      ) : !teamId || !team ? (
        <div className="hxl-cover" style={coverBg}>
          <div className="hxl-title-block">
            <h1>No team yet</h1>
            <p>Your account isn&apos;t linked to a team. Ask the organizers to invite you as a captain.</p>
          </div>
        </div>
      ) : (
        <>
          <div className="hxl-cover" style={coverBg}>
            <div className="hxl-title-block">
              <h1>{team.name}</h1>
              <p>Your squad — {team.players.length} player{team.players.length === 1 ? "" : "s"}. {st?.label ?? team.status}.</p>
            </div>
          </div>

          <div className="hxl-album">
            <div className="hxl-squad-title">
              <h2>The squad</h2>
              <span>{team.players.length} player{team.players.length === 1 ? "" : "s"}</span>
            </div>

            <ol className="hxl-slots">
              {team.players.map((p, i) => (
                <PlayerSlot key={p.id} p={p} index={i} isCaptain={team.captainId === p.id} onSaved={reload} onRemove={() => remove(p.id)} onCaptain={() => makeCaptain(p.id)} />
              ))}

              {/* Add a player */}
              <li className="hxl-empty" style={{ gridTemplateColumns: "minmax(0,1fr)" }}>
                <div style={{ display: "grid", gap: 10 }}>
                  <div className="hxl-slot-title"><h3 style={{ color: "#fff" }}>Add a player</h3></div>
                  <div className="hxl-role">
                    <div className="hxl-field"><label style={{ color: "#fff" }}>No.</label><input value={num} onChange={(e) => setNum(e.target.value.replace(/[^0-9]/g, ""))} inputMode="numeric" /></div>
                    <div className="hxl-field"><label style={{ color: "#fff" }}>Name</label><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Player name" /></div>
                  </div>
                  <div className="hxl-positions" style={{ gridTemplateColumns: "repeat(4,1fr)" }}>
                    {POSITIONS.map((x) => (
                      <label key={x}><input type="radio" name="add-pos" checked={pos === x} onChange={() => setPos(x)} /><span>{x}</span></label>
                    ))}
                  </div>
                  <button onClick={add} disabled={busy || !name.trim()} style={{ ...pill("var(--orange)", "#0c2636"), padding: "9px 20px", fontSize: 15, fontWeight: 900, justifySelf: "start", marginTop: 4, opacity: busy || !name.trim() ? 0.6 : 1 }}>Add player</button>
                </div>
              </li>
            </ol>

            {status && <p className="mt-4 text-sm font-bold" style={{ color: status.startsWith("Sent") ? "#6fd79a" : "#f59c24" }}>{status}</p>}

            <div className="mt-6 flex flex-col items-center gap-3">
              <button onClick={submit} disabled={busy || team.players.length === 0} className="hxl-send-button">Submit for approval</button>
              <Link to={`/team/${team.slug}`} className="text-sm font-bold" style={{ color: "var(--mustard)" }}>View our public page →</Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function PlayerSlot({ p, index, isCaptain, onSaved, onRemove, onCaptain }: {
  p: { id: string; displayName: string; shirtNumber: number | null; position: string };
  index: number; isCaptain: boolean; onSaved: () => void; onRemove: () => void; onCaptain: () => void;
}) {
  const [name, setName] = useState(p.displayName);
  const [num, setNum] = useState(p.shirtNumber?.toString() ?? "");
  const [pos, setPos] = useState(p.position);
  const dirty = name.trim() !== p.displayName || num !== (p.shirtNumber?.toString() ?? "") || pos !== p.position;
  const save = () => { if (!dirty || !name.trim()) return; updatePlayer(p.id, { displayName: name, shirtNumber: num ? Number(num) : null, position: pos }).then((r) => { if (r.ok) onSaved(); }); };
  const savePos = (x: string) => { setPos(x); updatePlayer(p.id, { displayName: name, shirtNumber: num ? Number(num) : null, position: x }).then((r) => { if (r.ok) onSaved(); }); };

  return (
    <li style={{ gridTemplateColumns: "minmax(0,1fr)" }}>
      <div className="hxl-slot-title">
        <h3>{isCaptain ? "Captain" : `Player ${index + 1}`}</h3>
        <button onClick={onRemove} style={{ color: "#a81f27" }}>Remove</button>
      </div>
      <div className="hxl-role">
        <div className="hxl-field"><label>No.</label><input value={num} onChange={(e) => setNum(e.target.value.replace(/[^0-9]/g, ""))} onBlur={save} inputMode="numeric" /></div>
        <div className="hxl-field"><label>Name</label><input value={name} onChange={(e) => setName(e.target.value)} onBlur={save} /></div>
      </div>
      <div className="hxl-positions" style={{ gridTemplateColumns: "repeat(4,1fr)" }}>
        {POSITIONS.map((x) => (
          <label key={x}><input type="radio" name={`pos-${p.id}`} checked={pos === x} onChange={() => savePos(x)} /><span>{x}</span></label>
        ))}
      </div>
      <button onClick={onCaptain} style={{ ...pill(isCaptain ? "var(--orange)" : "#063e5e", isCaptain ? "#0c2636" : "#fff"), justifySelf: "start", marginTop: 4 }}>
        {isCaptain ? "Captain ★" : "Make captain"}
      </button>
    </li>
  );
}
