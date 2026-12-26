import { useEffect, useMemo, useState } from "react";
import { useData } from "@/components/DataProvider";
import { Kit } from "@/components/site/Kit";
import { PageLoader } from "@/components/site/PageLoader";
import { standings, playerStats, topScorers } from "@/lib/compute";
import { lineupIndex, teamById } from "@/lib/dataset";
import { kickoffDay, kickoffTime } from "@/lib/format";
import { byKickoff } from "@/lib/views";
import { useAuth } from "@/lib/auth";
import { ROLE_LABEL, type AppRole } from "@/lib/roles";
import type { TournamentRules } from "@/lib/types";
import { saveTournamentRules, setProfileRole, importRoster, type RosterRow, setRegistrationStatus, setTeamRegistrationStatus, saveSponsor, clearSponsor, sendAlert, deleteAlert, shiftSchedule, addInvite, removeInvite } from "@/lib/dashboard-actions";
import { fetchStaff, type StaffProfile, fetchRegistrations, type RegistrationRow, fetchTeamRegistrations, type SignupRow, fetchSponsors, type SponsorRow, fetchAlerts, type AlertRow, fetchInvites, type InviteRow } from "@/lib/dashboard-queries";
import { ImageUpload } from "@/components/site/ImageUpload";
import { DashPage, DashCard, Table, Th, Td, Chip, PrimaryBtn, GhostBtn, Banner } from "./dash";

const isoDay = (iso: string) => new Date(iso).toLocaleDateString("en-CA");
const dayLabel = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

/* ---------- Schedule: nights and what is played ---------- */
export function DashSchedule() {
  const { dataset: d } = useData();
  const { user } = useAuth();
  const canEdit = user?.role === "organizer" || user?.role === "owner";
  const [open, setOpen] = useState(false);
  const [start, setStart] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const nights = useMemo(() => {
    if (!d) return [];
    const all = [...d.matches].sort(byKickoff);
    const map = new Map<string, typeof all>();
    for (const m of all) { const k = isoDay(m.kickoff); (map.get(k) ?? map.set(k, []).get(k)!).push(m); }
    return [...map.entries()].map(([day, ms]) => ({ day, ms }));
  }, [d]);
  if (!d) return <PageLoader />;
  const firstDay = nights[0]?.day ?? "";
  const openEditor = () => { setStart(firstDay); setErr(null); setOpen(true); };
  const save = async () => {
    setBusy(true); setErr(null);
    const res = await shiftSchedule(start);
    setBusy(false);
    if (res.ok) window.location.reload();
    else setErr(res.error ?? "Could not move the schedule.");
  };
  return (
    <DashPage title="Schedule" subtitle={`${d.matches.length} matches across ${nights.length} nights.`} actions={canEdit ? <PrimaryBtn onClick={openEditor}>Change dates</PrimaryBtn> : undefined}>
      <Table head={<><Th>Night</Th><Th>Date</Th><Th>What is played</Th><Th>Matches</Th></>}>
        {nights.map((n, i) => (
          <tr key={n.day}>
            <Td className="text-center">{i + 1}</Td>
            <Td className="whitespace-nowrap font-semibold">{dayLabel(n.day)}</Td>
            <Td>{Array.from(new Set(n.ms.map((m) => m.label))).join(", ")}</Td>
            <Td><div className="flex flex-wrap gap-1">{n.ms.map((m) => <span key={m.id} style={{ width: 12, height: 12, borderRadius: "50%", background: "var(--mustard)" }} />)}</div></Td>
          </tr>
        ))}
      </Table>
      <DashCard><b>Why the groups take turns</b><p className="m-0 mt-1 text-sm" style={{ color: "var(--muted-on-navy)" }}>Every team gets a night off between its group matches.</p></DashCard>

      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4" style={{ background: "rgba(0,0,0,.55)" }} onClick={() => setOpen(false)}>
          <div className="w-full max-w-sm rounded-[18px] p-5" style={{ background: "var(--panel)", border: "1px solid var(--navy-line)" }} onClick={(e) => e.stopPropagation()}>
            <h2 className="m-0 text-lg font-black">Change the start date</h2>
            <p className="m-0 mt-1 text-sm" style={{ color: "var(--muted-on-navy)" }}>The whole schedule moves so the first match lands on this day — kick-off times and the gaps between nights stay the same.</p>
            <label className="mt-3 block text-xs font-bold uppercase tracking-wide" style={{ color: "var(--muted-on-navy)" }}>First match day</label>
            <input type="date" value={start} onChange={(e) => setStart(e.target.value)} className="mt-1 w-full rounded-[12px] px-3 py-2.5 text-sm" style={{ background: "var(--raised)", color: "var(--text)", border: "1px solid var(--navy-line)" }} />
            {err && <p className="m-0 mt-2 text-sm font-semibold" style={{ color: "var(--live)" }}>{err}</p>}
            <div className="mt-4 flex justify-end gap-2">
              <GhostBtn onClick={() => setOpen(false)}>Cancel</GhostBtn>
              <PrimaryBtn onClick={save} disabled={busy || !start}>{busy ? "Moving…" : "Move schedule"}</PrimaryBtn>
            </div>
          </div>
        </div>
      )}
    </DashPage>
  );
}

/* ---------- Registrations: approve squads / ask for changes (teams.registration_status) ---------- */
const REG_TONE: Record<string, "good" | "warn" | "live" | "mute"> = { approved: "good", pending: "warn", changes_requested: "live" };
const REG_LABEL: Record<string, string> = { approved: "Approved", pending: "Pending", changes_requested: "Changes asked" };
export function DashRegistrations() {
  const { user } = useAuth();
  const canManage = user?.role === "organizer" || user?.role === "owner";
  const [rows, setRows] = useState<RegistrationRow[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => { fetchRegistrations().then(setRows); }, []);
  if (!rows) return <PageLoader />;
  const set = async (teamId: string, status: "approved" | "pending" | "changes_requested") => {
    setBusy(teamId);
    const res = await setRegistrationStatus(teamId, status);
    setBusy(null);
    if (res.ok) setRows((rs) => rs?.map((r) => (r.teamId === teamId ? { ...r, status } : r)) ?? rs);
  };
  return (
    <DashPage title="Registrations" subtitle="Squads sent by captains. Approve them or ask for changes.">
      {rows.length === 0 ? (
        <DashCard><p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>No teams registered yet.</p></DashCard>
      ) : (
        <Table head={<><Th>Team</Th><Th className="hidden sm:table-cell">Captain</Th><Th>Players</Th><Th>Status</Th>{canManage && <Th className="text-end">Action</Th>}</>}>
          {rows.map((r) => (
            <tr key={r.teamId}>
              <Td><div className="flex items-center gap-2"><Kit team={{ id: r.teamId, slug: r.slug }} size={20} /><span className="font-semibold">{r.name}</span></div></Td>
              <Td className="hidden sm:table-cell">{r.captain ?? "—"}</Td>
              <Td>{r.squad}</Td>
              <Td><Chip tone={REG_TONE[r.status] ?? "mute"}>{REG_LABEL[r.status] ?? r.status}</Chip></Td>
              {canManage && (
                <Td>
                  <div className="flex justify-end gap-2">
                    {r.status !== "approved" && <GhostBtn disabled={busy === r.teamId} onClick={() => set(r.teamId, "approved")}>Approve</GhostBtn>}
                    {r.status !== "changes_requested" && <GhostBtn danger disabled={busy === r.teamId} onClick={() => set(r.teamId, "changes_requested")}>Ask for changes</GhostBtn>}
                  </div>
                </Td>
              )}
            </tr>
          ))}
        </Table>
      )}
    </DashPage>
  );
}

/* ---------- Sign-ups: review public team registrations ---------- */
const SIGNUP_TONE: Record<string, "warn" | "good" | "mute" | "live"> = { waiting: "warn", approved: "good", changes: "mute", rejected: "live" };
const SIGNUP_LABEL: Record<string, string> = { waiting: "Waiting", approved: "Approved", changes: "Changes asked", rejected: "Rejected" };
const POS_SHORT: Record<string, string> = { goalkeeper: "GK", defender: "DF", midfielder: "MF", winger: "WG", forward: "FW" };

export function DashSignups() {
  const { user } = useAuth();
  const canManage = user?.role === "organizer" || user?.role === "owner";
  const [rows, setRows] = useState<SignupRow[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => { fetchTeamRegistrations().then(setRows); }, []);
  if (!rows) return <PageLoader />;
  const set = async (id: string, status: "approved" | "changes" | "rejected", message?: string) => {
    setBusy(id);
    const res = await setTeamRegistrationStatus(id, status, message);
    setBusy(null);
    if (res.ok) setRows((rs) => rs?.map((r) => (r.id === id ? { ...r, status, message: message ?? r.message } : r)) ?? rs);
  };
  const waiting = rows.filter((r) => r.status === "waiting").length;
  return (
    <DashPage title="Sign-ups" subtitle={`Teams that registered through the public form.${waiting ? ` ${waiting} waiting.` : ""}`}>
      {rows.length === 0 ? (
        <DashCard><p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>No teams have signed up yet.</p></DashCard>
      ) : (
        rows.map((r) => <SignupCard key={r.id} r={r} canManage={canManage} busy={busy === r.id} onSet={set} />)
      )}
    </DashPage>
  );
}

function SignupCard({ r, canManage, busy, onSet }: {
  r: SignupRow; canManage: boolean; busy: boolean;
  onSet: (id: string, status: "approved" | "changes" | "rejected", message?: string) => void;
}) {
  const [note, setNote] = useState(r.message ?? "");
  return (
    <DashCard>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="m-0 text-lg font-black">{r.nameEn}</h2>
            <Chip tone={SIGNUP_TONE[r.status] ?? "mute"}>{SIGNUP_LABEL[r.status] ?? r.status}</Chip>
          </div>
          <p className="m-0 text-sm" dir="rtl" style={{ color: "var(--muted-on-navy)" }}>{r.nameAr}</p>
        </div>
        <div className="text-end text-[11px]" style={{ color: "var(--muted-on-navy)" }}>
          <div className="font-black" style={{ color: "var(--text)" }}>{r.reference}</div>
          <div>{new Date(r.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</div>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold">
        <a href={`tel:${r.phone}`} style={{ color: "var(--orange)" }}>{r.phone}</a>
        <a href={`mailto:${r.email}`} style={{ color: "var(--orange)" }}>{r.email}</a>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {r.players.map((p) => (
          <div key={p.slot} className="rounded-[12px] p-2" style={{ background: "var(--raised)" }}>
            <div className="aspect-[4/5] overflow-hidden rounded-[8px]" style={{ background: "var(--ground)" }}>
              {p.photoUrl && <img src={p.photoUrl} alt={p.nameEn} className="h-full w-full object-cover" loading="lazy" />}
            </div>
            <div className="mt-1 flex items-center gap-1.5">
              <span className="text-xs font-black">#{p.number}</span>
              <span className="text-[10px] font-bold" style={{ color: "var(--orange)" }}>{POS_SHORT[p.position] ?? p.position}</span>
              {p.isCaptain && <span className="ms-auto text-[10px] font-black" style={{ color: "var(--mustard)" }}>CAPTAIN</span>}
            </div>
            <div className="truncate text-xs font-semibold" title={p.nameEn}>{p.nameEn}</div>
            <div dir="rtl" className="truncate text-[11px]" style={{ color: "var(--muted-on-navy)" }} title={p.nameAr}>{p.nameAr}</div>
          </div>
        ))}
      </div>
      {canManage ? (
        <div className="mt-3 flex flex-col gap-2">
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2}
            placeholder="Note to the captain (optional — sent with Ask for changes or Reject)"
            className="no-scrollbar w-full rounded-[12px] px-3 py-2 text-sm" style={{ background: "var(--raised)", color: "var(--text)", border: "1px solid var(--navy-line)" }} />
          <div className="flex flex-wrap gap-2">
            {r.status !== "approved" && <PrimaryBtn disabled={busy} onClick={() => onSet(r.id, "approved")}>Approve</PrimaryBtn>}
            {r.status !== "changes" && <GhostBtn disabled={busy} onClick={() => onSet(r.id, "changes", note.trim() || undefined)}>Ask for changes</GhostBtn>}
            {r.status !== "rejected" && <GhostBtn danger disabled={busy} onClick={() => onSet(r.id, "rejected", note.trim() || undefined)}>Reject</GhostBtn>}
          </div>
        </div>
      ) : (
        r.message && <p className="mt-3 text-xs" style={{ color: "var(--muted-on-navy)" }}>{r.message}</p>
      )}
    </DashCard>
  );
}

/* ---------- Squads: view a team's squad ---------- */
export function DashSquad() {
  const { dataset: d } = useData();
  const [teamId, setTeamId] = useState<string>("");
  if (!d) return <PageLoader />;
  const team = teamId ? teamById(d, teamId) : teamById(d, d.teams[0]?.id);
  const squad = team ? d.players.filter((p) => p.teamId === team.id).sort((a, b) => (a.shirtNumber ?? 99) - (b.shirtNumber ?? 99)) : [];
  return (
    <DashPage title="Squads" subtitle="Every team's registered players."
      actions={<select value={teamId || team?.id || ""} onChange={(e) => setTeamId(e.target.value)} className="rounded-[12px] px-3 py-2 text-sm" style={{ background: "var(--raised)", color: "var(--text)", border: "1px solid var(--navy-line)" }}>{d.teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>}>
      <Table head={<><Th>#</Th><Th>Player</Th><Th>Position</Th><Th>Role</Th></>}>
        {squad.map((p) => (
          <tr key={p.id}>
            <Td className="text-center">{p.shirtNumber}</Td>
            <Td><div className="flex items-center gap-2">{team && <Kit team={team} size={20} />}<span className="font-semibold">{p.displayName}</span></div></Td>
            <Td>{p.position}</Td>
            <Td>{team?.captainPlayerId === p.id ? <Chip tone="warn">Captain</Chip> : ""}</Td>
          </tr>
        ))}
      </Table>
    </DashPage>
  );
}

/* ---------- Draw: the knockout bracket as it stands ---------- */
export function DashDraw() {
  const { dataset: d } = useData();
  if (!d) return <PageLoader />;
  const ko = d.matches.filter((m) => ["r16", "quarter", "semi", "final", "third_place"].includes(m.stage)).sort(byKickoff);
  return (
    <DashPage title="Knockout draw" subtitle="The draw runs automatically once the groups finish.">
      {ko.length === 0 ? <DashCard><p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>No knockout ties yet. They appear when the group stage is complete.</p></DashCard> : (
        <Table head={<><Th>Stage</Th><Th>Tie</Th><Th>Date</Th></>}>
          {ko.map((m) => { const h = teamById(d, m.homeTeamId), a = teamById(d, m.awayTeamId); return (
            <tr key={m.id}>
              <Td className="whitespace-nowrap font-semibold">{m.label}</Td>
              <Td><div className="flex items-center gap-2">{h && <Kit team={h} size={18} />}<span>{h?.shortName ?? "TBD"}</span><span style={{ color: "var(--muted-on-navy)" }}>v</span>{a && <Kit team={a} size={18} />}<span>{a?.shortName ?? "TBD"}</span></div></Td>
              <Td className="whitespace-nowrap">{kickoffDay(m.kickoff)}, {kickoffTime(m.kickoff)}</Td>
            </tr>
          ); })}
        </Table>
      )}
    </DashPage>
  );
}

/* ---------- Import: bulk add teams/players (organizer writes teams+players) ---------- */
export function DashImport() {
  const { dataset: d } = useData();
  const { user } = useAuth();
  const canImport = user?.role === "organizer" || user?.role === "owner";
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const parsed = useMemo<RosterRow[]>(() =>
    text.trim().split("\n").map((line) => line.split(",").map((c) => c.trim())).filter((c) => c[0])
      .map((c) => ({ team: c[0] ?? "", player: c[1] ?? "", number: c[2] ? Number(c[2]) : null, position: c[3] ?? "" })),
  [text]);
  const rows = parsed.length;
  const run = async () => {
    if (!d) return;
    setBusy(true); setStatus(null);
    const res = await importRoster(d.tournament.id, parsed);
    setBusy(false);
    setStatus(res.ok ? `Added ${res.teams} team(s) and ${res.players} player(s).` : res.error ?? "Import failed.");
    if (res.ok) setText("");
  };
  return (
    <DashPage title="Import" subtitle="Paste a CSV of teams and players, or upload a file.">
      <DashCard>
        <label className="mb-2 block text-sm font-semibold">Paste CSV (team, player, number, position)</label>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={8} className="w-full rounded-[14px] p-3 text-sm" style={{ background: "var(--raised)", color: "var(--text)", border: "1px solid var(--navy-line)" }} placeholder={"Rehab, Omar S., 9, Forward\nRehab, Tarek F., 1, Goalkeeper"} />
        <div className="mt-3 flex items-center gap-3">
          <PrimaryBtn onClick={run} disabled={rows === 0 || busy || !canImport}>{busy ? "Importing…" : `Import${rows > 0 ? ` ${rows} row${rows > 1 ? "s" : ""}` : ""}`}</PrimaryBtn>
          <GhostBtn disabled>Upload a file</GhostBtn>
        </div>
        {!canImport && <p className="m-0 mt-2 text-xs" style={{ color: "var(--muted-on-navy)" }}>Organizers only.</p>}
        {status && <p className="m-0 mt-2 text-sm font-semibold" style={{ color: status.startsWith("Added") ? "#5fbf6a" : "var(--live)" }}>{status}</p>}
      </DashCard>
      <p className="m-0 text-xs" style={{ color: "var(--muted-on-navy)" }}>Teams are matched by name and created when missing; players are added to their team. Positions understand GK, defender, midfielder and forward.</p>
    </DashPage>
  );
}

/* ---------- Settings: tournament rules (owner writes to tournaments.rules) ---------- */
export function DashSettings() {
  const { dataset: d } = useData();
  const { user } = useAuth();
  const isOwner = user?.role === "owner";
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  useEffect(() => {
    if (!d) return;
    const r = d.tournament.rules;
    setForm({
      winPoints: String(r.winPoints), drawPoints: String(r.drawPoints), lossPoints: String(r.lossPoints),
      squadSize: String(r.squadSize), startersOnPitch: String(r.startersOnPitch), minPlayersToStart: String(r.minPlayersToStart),
      yellowsForSuspension: String(r.yellowsForSuspension), walkoverHome: String(r.walkoverScore[0]), walkoverAway: String(r.walkoverScore[1]),
    });
  }, [d]);
  if (!d) return <PageLoader />;
  const r = d.tournament.rules;
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const num = (k: string, fb: number) => { const n = Number(form[k]); return Number.isFinite(n) && form[k] !== "" ? n : fb; };
  const field = (label: string, k: string) => (
    <label className="flex flex-col gap-1.5 text-sm font-semibold">{label}
      <input value={form[k] ?? ""} inputMode="numeric" disabled={!isOwner} onChange={(e) => set(k, e.target.value)} className="rounded-[14px] px-3 text-base font-normal" style={{ minHeight: 46, background: "var(--raised)", color: "var(--text)", border: "1px solid var(--navy-line)", opacity: isOwner ? 1 : 0.6 }} />
    </label>
  );
  const save = async () => {
    setSaving(true); setStatus(null);
    const rules: TournamentRules = {
      ...r,
      winPoints: num("winPoints", r.winPoints), drawPoints: num("drawPoints", r.drawPoints), lossPoints: num("lossPoints", r.lossPoints),
      squadSize: num("squadSize", r.squadSize), startersOnPitch: num("startersOnPitch", r.startersOnPitch), minPlayersToStart: num("minPlayersToStart", r.minPlayersToStart),
      yellowsForSuspension: num("yellowsForSuspension", r.yellowsForSuspension),
      walkoverScore: [num("walkoverHome", r.walkoverScore[0]), num("walkoverAway", r.walkoverScore[1])],
    };
    const res = await saveTournamentRules(d.tournament.id, rules);
    setSaving(false);
    setStatus(res.ok ? "Saved." : res.error ?? "Could not save.");
  };
  return (
    <DashPage title="Tournament settings" subtitle="Owner only. Rules lock when the first match starts." actions={<PrimaryBtn onClick={save} disabled={!isOwner || saving}>{saving ? "Saving…" : "Save settings"}</PrimaryBtn>}>
      {!isOwner && <Banner>Only the owner can change the rules — you can review them here.</Banner>}
      <div className="grid gap-4 lg:grid-cols-2">
        <DashCard>
          <h2 className="m-0 mb-3 text-lg font-black">Match rules</h2>
          <div className="grid grid-cols-3 gap-3">
            {field("Win", "winPoints")}{field("Draw", "drawPoints")}{field("Loss", "lossPoints")}
            {field("Squad size", "squadSize")}{field("On the pitch", "startersOnPitch")}{field("Least to start", "minPlayersToStart")}
          </div>
          <div className="mt-3 grid grid-cols-3 gap-3">
            {field("Yellows before a ban", "yellowsForSuspension")}{field("Walkover home", "walkoverHome")}{field("Walkover away", "walkoverAway")}
          </div>
        </DashCard>
        <DashCard>
          <h2 className="m-0 mb-3 text-lg font-black">Level on points, in order</h2>
          {r.tieBreakers.map((tb, i) => (
            <div key={tb} className="flex items-center gap-3" style={{ minHeight: 48, borderTop: i ? "1px solid var(--navy-line)" : undefined }}>
              <b className="w-5" style={{ color: "var(--orange)" }}>{i + 1}</b><span className="capitalize">{tb.replace(/_/g, " ")}</span>
            </div>
          ))}
        </DashCard>
      </div>
      {status && <p className="m-0 text-sm font-semibold" style={{ color: status === "Saved." ? "#5fbf6a" : "var(--live)" }}>{status}</p>}
    </DashPage>
  );
}

/* ---------- Sponsors: a named sponsor + logo per slot (sponsors table) ---------- */
const SPONSOR_SLOTS = ["Main sponsor", "Match ball", "Team kits", "Referee shirts", "Gate", "Backdrop", "Centre banner", "Trophy stage"];
export function DashSponsors() {
  const { dataset: d } = useData();
  const { user } = useAuth();
  const canEdit = user?.role === "organizer" || user?.role === "owner";
  const [sponsors, setSponsors] = useState<SponsorRow[] | null>(null);
  useEffect(() => { fetchSponsors().then(setSponsors); }, []);
  if (!sponsors) return <PageLoader />;
  const bySlot = new Map(sponsors.map((s) => [s.slot, s]));
  const upsert = (slot: string, row: SponsorRow | null) =>
    setSponsors((ss) => { const rest = (ss ?? []).filter((x) => x.slot !== slot); return row ? [...rest, row] : rest; });
  return (
    <DashPage title="Sponsors" subtitle="A name and logo for each slot. Empty slots are dashed.">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SPONSOR_SLOTS.map((slot) => (
          <SponsorSlot key={slot} slot={slot} current={bySlot.get(slot) ?? null} canEdit={canEdit} tournamentId={d?.tournament.id} onChange={(row) => upsert(slot, row)} />
        ))}
      </div>
      <p className="m-0 text-xs" style={{ color: "var(--muted-on-navy)" }}>Use a clear logo on a plain background. Name and logo save to the sponsors table.</p>
    </DashPage>
  );
}

function SponsorSlot({ slot, current, canEdit, tournamentId, onChange }: { slot: string; current: SponsorRow | null; canEdit: boolean; tournamentId?: string; onChange: (row: SponsorRow | null) => void }) {
  const [name, setName] = useState(current?.name ?? "");
  const [logo, setLogo] = useState<string | null>(current?.logo ?? null);
  const [busy, setBusy] = useState(false);
  const dirty = name.trim() !== (current?.name ?? "") || logo !== (current?.logo ?? null);
  // Persist name + logo. Name falls back to the slot label so uploading a logo
  // alone still saves (the sponsors table needs a name).
  const persist = async (nextName: string, nextLogo: string | null) => {
    if (!tournamentId) return;
    const nm = nextName.trim() || slot;
    setBusy(true);
    const res = await saveSponsor(tournamentId, slot, nm, nextLogo);
    setBusy(false);
    if (res.ok) onChange({ slot, name: nm, logo: nextLogo });
  };
  const onLogo = (url: string | null) => { setLogo(url); persist(name, url); };
  const save = () => persist(name, logo);
  const remove = async () => {
    if (!tournamentId) return;
    setBusy(true);
    const res = await clearSponsor(tournamentId, slot);
    setBusy(false);
    if (res.ok) { onChange(null); setName(""); setLogo(null); }
  };
  if (!canEdit) {
    return (
      <DashCard>
        <b className="block">{slot}</b>
        {current ? (
          <div className="mt-2 flex items-center gap-3 rounded-[14px] p-2" style={{ background: "var(--raised)" }}>
            {current.logo && <img src={current.logo} alt="" className="h-10 w-10 rounded-[8px]" style={{ objectFit: "cover" }} />}
            <span className="truncate font-semibold">{current.name}</span>
          </div>
        ) : <div className="mt-2 grid place-items-center text-xs font-bold" style={{ minHeight: 56, border: "2px dashed var(--sky)", borderRadius: 14, color: "var(--sky)" }}>Empty</div>}
      </DashCard>
    );
  }
  return (
    <DashCard>
      <b className="block">{slot}</b>
      <div className="mt-2 flex flex-col gap-2">
        <div style={{ maxWidth: 150 }}><ImageUpload value={logo} onChange={onLogo} folder="sponsors" aspect="1 / 1" label="Upload logo" /></div>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Sponsor name (optional)" className="rounded-[12px] px-3 py-2 text-sm" style={{ background: "var(--raised)", color: "var(--text)", border: "1px solid var(--navy-line)" }} />
        <div className="flex gap-2">
          <PrimaryBtn disabled={busy || !dirty} onClick={save}>{busy ? "Saving…" : current ? "Save" : "Add"}</PrimaryBtn>
          {current && <GhostBtn danger disabled={busy} onClick={remove}>Remove</GhostBtn>}
        </div>
      </div>
    </DashCard>
  );
}

/* ---------- Reports: export CSVs from the live data ---------- */
function download(name: string, rows: (string | number)[][]) {
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const a = document.createElement("a"); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url);
}
export function DashReports() {
  const { dataset: d } = useData();
  if (!d) return <PageLoader />;
  const standingsCsv = () => {
    const rows: (string | number)[][] = [["Group", "Rank", "Team", "P", "W", "D", "L", "GF", "GA", "Pts"]];
    for (const g of ["A", "B"] as const) for (const s of standings(g, d.teams, d.matches, d.events, d.tournament.rules)) {
      const t = teamById(d, s.teamId); rows.push([g, s.rank ?? "", t?.name ?? "", s.played, s.won, s.drawn, s.lost, s.goalsFor, s.goalsAgainst, s.points]);
    }
    download("standings.csv", rows);
  };
  const scorersCsv = () => {
    const stats = playerStats(d.players, d.matches, d.events, lineupIndex(d));
    const rows: (string | number)[][] = [["Player", "Team", "Goals", "Assists"]];
    for (const s of topScorers(stats, d.players, d.teams, 100)) rows.push([s.player.displayName, s.teamName, s.goals, s.player ? (stats.get(s.playerId)?.assists ?? 0) : 0]);
    download("scorers.csv", rows);
  };
  const fixturesCsv = () => {
    const rows: (string | number)[][] = [["Stage", "Home", "Away", "Kickoff", "Pitch", "Status"]];
    for (const m of [...d.matches].sort(byKickoff)) rows.push([m.label, teamById(d, m.homeTeamId)?.name ?? "", teamById(d, m.awayTeamId)?.name ?? "", m.kickoff, m.pitch, m.status]);
    download("fixtures.csv", rows);
  };
  return (
    <DashPage title="Reports" subtitle="Download the tournament data as CSV.">
      <div className="grid gap-4 sm:grid-cols-3">
        <DashCard><b className="block">Standings</b><p className="mb-3 mt-1 text-sm" style={{ color: "var(--muted-on-navy)" }}>Both groups with points.</p><PrimaryBtn onClick={standingsCsv}>Download CSV</PrimaryBtn></DashCard>
        <DashCard><b className="block">Scorers</b><p className="mb-3 mt-1 text-sm" style={{ color: "var(--muted-on-navy)" }}>Goals and assists.</p><PrimaryBtn onClick={scorersCsv}>Download CSV</PrimaryBtn></DashCard>
        <DashCard><b className="block">Fixtures</b><p className="mb-3 mt-1 text-sm" style={{ color: "var(--muted-on-navy)" }}>Every match and result.</p><PrimaryBtn onClick={fixturesCsv}>Download CSV</PrimaryBtn></DashCard>
      </div>
    </DashPage>
  );
}

/* ---------- Accounts: invite by email (allowlist) + change roles ---------- */
const ROLE_OPTIONS: AppRole[] = ["match_official", "stats_tracker", "news_editor", "organizer", "owner"];
const INVITE_ROLES: AppRole[] = ["captain", "match_official", "stats_tracker", "news_editor", "organizer", "owner"];
const selectCls = "rounded-[12px] px-3 py-2 text-sm";
const selectStyle = { background: "var(--raised)", color: "var(--text)", border: "1px solid var(--navy-line)" } as const;

export function DashAccounts() {
  const { dataset: d } = useData();
  const { user } = useAuth();
  const isOwner = user?.role === "owner";
  const [staff, setStaff] = useState<StaffProfile[] | null>(null);
  const [invites, setInvites] = useState<InviteRow[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<AppRole>("captain");
  const [teamId, setTeamId] = useState("");
  useEffect(() => { fetchStaff().then(setStaff); fetchInvites().then(setInvites); }, []);

  const change = async (id: string, newRole: string) => {
    setBusy(id); setStatus(null);
    const res = await setProfileRole(id, newRole);
    setBusy(null);
    if (res.ok) setStaff((s) => s?.map((p) => (p.id === id ? { ...p, role: newRole } : p)) ?? s);
    else setStatus(res.error ?? "Could not change the role.");
  };
  const invite = async () => {
    setBusy("invite"); setStatus(null);
    const res = await addInvite(email, role, role === "captain" ? (teamId || null) : null);
    setBusy(null);
    if (res.ok) { setEmail(""); setStatus("Invite added — they get the role when they first sign in."); fetchInvites().then(setInvites); }
    else setStatus(res.error ?? "Could not add the invite.");
  };
  const unInvite = async (em: string) => { const res = await removeInvite(em); if (res.ok) setInvites((i) => i?.filter((x) => x.email !== em) ?? i); };
  const teamName = (id: string | null) => d?.teams.find((t) => t.id === id)?.name ?? "";

  if (!staff) return <PageLoader />;
  return (
    <DashPage title="Accounts" subtitle="Invite staff and captains by email, and change roles.">
      {!isOwner && <Banner>Only the owner can manage access — you can review it here.</Banner>}

      {isOwner && (
        <DashCard>
          <h2 className="m-0 text-base font-black">Invite by email</h2>
          <p className="m-0 mt-1 text-sm" style={{ color: "var(--muted-on-navy)" }}>Add an email and role; that person gets the role automatically the first time they sign in with it. Captains are linked to a team.</p>
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@email.com" className="rounded-[12px] px-3 py-2 text-sm" style={{ ...selectStyle, flex: "1 1 200px" }} />
            <select value={role} onChange={(e) => setRole(e.target.value as AppRole)} className={selectCls} style={selectStyle}>
              {INVITE_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
            </select>
            {role === "captain" && (
              <select value={teamId} onChange={(e) => setTeamId(e.target.value)} className={selectCls} style={selectStyle}>
                <option value="">Choose team…</option>
                {d?.teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            )}
            <PrimaryBtn onClick={invite} disabled={busy === "invite" || !email.trim() || (role === "captain" && !teamId)}>{busy === "invite" ? "Adding…" : "Add invite"}</PrimaryBtn>
          </div>
          {invites && invites.length > 0 && (
            <div className="mt-3">
              {invites.map((iv) => (
                <div key={iv.email} className="flex items-center gap-2 py-2" style={{ borderTop: "1px solid var(--navy-line)" }}>
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{iv.email}</span>
                  <Chip tone="mute">{ROLE_LABEL[iv.role as AppRole] ?? iv.role}{iv.teamId ? ` · ${teamName(iv.teamId)}` : ""}</Chip>
                  <GhostBtn danger onClick={() => unInvite(iv.email)}>Remove</GhostBtn>
                </div>
              ))}
            </div>
          )}
        </DashCard>
      )}

      {staff.length === 0 ? (
        <DashCard><p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>No staff accounts yet. People become staff when they sign in with an invited email, or when the owner gives them a role.</p></DashCard>
      ) : (
        <Table head={<><Th>Name</Th><Th>Role</Th></>}>
          {staff.map((s) => (
            <tr key={s.id}>
              <Td className="font-semibold">{s.name}</Td>
              <Td>
                {isOwner ? (
                  <select value={s.role} disabled={busy === s.id} onChange={(e) => change(s.id, e.target.value)} className={selectCls} style={selectStyle}>
                    {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                  </select>
                ) : <Chip tone={s.role === "owner" ? "warn" : "mute"}>{ROLE_LABEL[s.role as AppRole] ?? s.role}</Chip>}
              </Td>
            </tr>
          ))}
        </Table>
      )}
      {status && <p className="m-0 text-sm font-semibold" style={{ color: status.startsWith("Invite") ? "#5fbf6a" : "var(--live)" }}>{status}</p>}
      <p className="m-0 text-xs" style={{ color: "var(--muted-on-navy)" }}>Allowlist invites and role changes save to Supabase. Personal accounts only.</p>
    </DashPage>
  );
}

/* ---------- Audit: recent recorded events ---------- */
export function DashAudit() {
  const { dataset: d } = useData();
  if (!d) return <PageLoader />;
  const recent = [...d.events].filter((e) => e.createdAt).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 40);
  const label = (t: string) => t === "goal" ? "Goal recorded" : t === "yellow_card" ? "Yellow card" : t === "red_card" ? "Red card" : t === "second_yellow" ? "Second yellow" : t.replace(/_/g, " ");
  return (
    <DashPage title="Audit log" subtitle="Every recorded change, newest first.">
      <Table head={<><Th>Change</Th><Th className="hidden sm:table-cell">Match</Th><Th>When</Th></>}>
        {recent.map((e) => { const m = d.matches.find((x) => x.id === e.matchId); const h = m && teamById(d, m.homeTeamId); const a = m && teamById(d, m.awayTeamId); return (
          <tr key={e.id}>
            <Td className="font-semibold">{label(e.type)}</Td>
            <Td className="hidden whitespace-nowrap sm:table-cell">{h?.shortName} v {a?.shortName}</Td>
            <Td className="whitespace-nowrap">{new Date(e.createdAt).toLocaleString("en-GB")}</Td>
          </tr>
        ); })}
      </Table>
    </DashPage>
  );
}

/* ---------- Alerts: broadcast a one-off to fans (alerts table) ---------- */
export function DashAlerts() {
  const { dataset: d } = useData();
  const { user } = useAuth();
  const canSend = user?.role === "organizer" || user?.role === "owner";
  const [msg, setMsg] = useState("");
  const [alerts, setAlerts] = useState<AlertRow[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  useEffect(() => { fetchAlerts().then(setAlerts); }, []);
  const send = async () => {
    if (!d || !msg.trim()) return;
    setBusy(true); setStatus(null);
    const res = await sendAlert(d.tournament.id, msg.trim(), user?.id ?? null);
    setBusy(false);
    if (res.ok) { setMsg(""); setStatus("Sent."); fetchAlerts().then(setAlerts); }
    else setStatus(res.error ?? "Could not send.");
  };
  const remove = async (id: string) => {
    const res = await deleteAlert(id);
    if (res.ok) setAlerts((a) => a?.filter((x) => x.id !== id) ?? a);
  };
  return (
    <DashPage title="Alerts" subtitle="Match alerts go out automatically; send a one-off here.">
      <Banner>Goal, kick-off and result alerts already go out from the events referees record.</Banner>
      <DashCard>
        <label className="mb-2 block text-sm font-semibold">Message to all fans</label>
        <textarea value={msg} onChange={(e) => setMsg(e.target.value)} rows={4} className="w-full rounded-[14px] p-3 text-sm" style={{ background: "var(--raised)", color: "var(--text)", border: "1px solid var(--navy-line)" }} placeholder="Tonight's matches move to Pitch 2." />
        <div className="mt-3 flex items-center gap-3">
          <PrimaryBtn disabled={!msg.trim() || busy || !canSend} onClick={send}>{busy ? "Sending…" : "Send alert"}</PrimaryBtn>
          {status && <span className="text-sm font-semibold" style={{ color: status === "Sent." ? "#5fbf6a" : "var(--live)" }}>{status}</span>}
        </div>
        {!canSend && <p className="m-0 mt-2 text-xs" style={{ color: "var(--muted-on-navy)" }}>Organizers only.</p>}
      </DashCard>
      {alerts && alerts.length > 0 && (
        <DashCard>
          <h2 className="m-0 mb-1 text-lg font-black">Sent alerts</h2>
          {alerts.map((a) => (
            <div key={a.id} className="flex items-start justify-between gap-3 py-2" style={{ borderTop: "1px solid var(--navy-line)" }}>
              <div><div className="font-semibold">{a.message}</div><div className="text-xs" style={{ color: "var(--muted-on-navy)" }}>{new Date(a.createdAt).toLocaleString("en-GB")}</div></div>
              {canSend && <GhostBtn danger onClick={() => remove(a.id)}>Delete</GhostBtn>}
            </div>
          ))}
        </DashCard>
      )}
    </DashPage>
  );
}
