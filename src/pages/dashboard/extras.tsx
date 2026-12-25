import { useMemo, useState } from "react";
import { useData } from "@/components/DataProvider";
import { Kit } from "@/components/site/Kit";
import { PageLoader } from "@/components/site/PageLoader";
import { standings, playerStats, topScorers } from "@/lib/compute";
import { lineupIndex, teamById } from "@/lib/dataset";
import { kickoffDay, kickoffTime } from "@/lib/format";
import { byKickoff } from "@/lib/views";
import { DashPage, DashCard, Table, Th, Td, Chip, PrimaryBtn, GhostBtn, Banner } from "./dash";

const isoDay = (iso: string) => new Date(iso).toLocaleDateString("en-CA");
const dayLabel = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

/* ---------- Schedule: nights and what is played ---------- */
export function DashSchedule() {
  const { dataset: d } = useData();
  const nights = useMemo(() => {
    if (!d) return [];
    const all = [...d.matches].sort(byKickoff);
    const map = new Map<string, typeof all>();
    for (const m of all) { const k = isoDay(m.kickoff); (map.get(k) ?? map.set(k, []).get(k)!).push(m); }
    return [...map.entries()].map(([day, ms]) => ({ day, ms }));
  }, [d]);
  if (!d) return <PageLoader />;
  return (
    <DashPage title="Schedule" subtitle={`${d.matches.length} matches across ${nights.length} nights.`} actions={<PrimaryBtn to="/dashboard/settings">Change dates</PrimaryBtn>}>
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
    </DashPage>
  );
}

/* ---------- Registrations: squads waiting for approval ---------- */
export function DashRegistrations() {
  const { dataset: d } = useData();
  if (!d) return <PageLoader />;
  const rows = d.teams.map((team) => {
    const squad = d.players.filter((p) => p.teamId === team.id).length;
    const cap = team.captainPlayerId ? d.players.find((p) => p.id === team.captainPlayerId) : null;
    const ready = squad >= d.tournament.rules.minPlayersToStart;
    return { team, squad, cap, ready };
  });
  return (
    <DashPage title="Registrations" subtitle="Squads sent by captains, waiting for approval.">
      <Table head={<><Th>Team</Th><Th className="hidden sm:table-cell">Captain</Th><Th>Players</Th><Th>Status</Th><Th>Action</Th></>}>
        {rows.map(({ team, squad, cap, ready }) => (
          <tr key={team.id}>
            <Td><div className="flex items-center gap-2"><Kit team={team} size={20} /><span className="font-semibold">{team.name}</span></div></Td>
            <Td className="hidden sm:table-cell">{cap?.displayName ?? "—"}</Td>
            <Td>{squad} of {d.tournament.rules.squadSize}</Td>
            <Td>{ready ? <Chip tone="good">Approved</Chip> : <Chip tone="warn">Too few</Chip>}</Td>
            <Td><GhostBtn>Review</GhostBtn></Td>
          </tr>
        ))}
      </Table>
      <p className="m-0 text-xs" style={{ color: "var(--muted-on-navy)" }}>Approving a squad and asking for changes write back once the registrations table is connected.</p>
    </DashPage>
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

/* ---------- Import: bulk add teams/players ---------- */
export function DashImport() {
  const [text, setText] = useState("");
  const rows = text.trim() ? text.trim().split("\n").length : 0;
  return (
    <DashPage title="Import" subtitle="Paste a CSV of teams and players, or upload a file.">
      <DashCard>
        <label className="mb-2 block text-sm font-semibold">Paste CSV (team, player, number, position)</label>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={8} className="w-full rounded-[14px] p-3 text-sm" style={{ background: "var(--raised)", color: "var(--text)", border: "1px solid var(--navy-line)" }} placeholder={"Rehab, Omar S., 9, Forward\nRehab, Tarek F., 1, Goalkeeper"} />
        <div className="mt-3 flex items-center gap-3">
          <PrimaryBtn disabled={rows === 0}>Preview {rows > 0 ? `(${rows} rows)` : ""}</PrimaryBtn>
          <GhostBtn>Upload a file</GhostBtn>
        </div>
      </DashCard>
      <p className="m-0 text-xs" style={{ color: "var(--muted-on-navy)" }}>Importing writes to the teams and players tables once connected; preview checks the rows first.</p>
    </DashPage>
  );
}

/* ---------- Settings: tournament rules ---------- */
export function DashSettings() {
  const { dataset: d } = useData();
  if (!d) return <PageLoader />;
  const r = d.tournament.rules;
  const Field = ({ label, value }: { label: string; value: string | number }) => (
    <label className="flex flex-col gap-1.5 text-sm font-semibold">{label}
      <input defaultValue={String(value)} className="rounded-[14px] px-3 text-base font-normal" style={{ minHeight: 46, background: "var(--raised)", color: "var(--text)", border: "1px solid var(--navy-line)" }} />
    </label>
  );
  return (
    <DashPage title="Tournament settings" subtitle="Owner only. Rules lock when the first match starts." actions={<PrimaryBtn disabled>Save settings</PrimaryBtn>}>
      <div className="grid gap-4 lg:grid-cols-2">
        <DashCard>
          <h2 className="m-0 mb-3 text-lg font-black">Match rules</h2>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Win" value={r.winPoints} /><Field label="Draw" value={r.drawPoints} /><Field label="Loss" value={r.lossPoints} />
            <Field label="Squad size" value={r.squadSize} /><Field label="On the pitch" value={r.startersOnPitch} /><Field label="Least to start" value={r.minPlayersToStart} />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Field label="Yellows before a ban" value={r.yellowsForSuspension} /><Field label="Walkover score" value={`${r.walkoverScore[0]}-${r.walkoverScore[1]}`} />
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
      <p className="m-0 text-xs" style={{ color: "var(--muted-on-navy)" }}>Saving settings writes to the tournament row once connected.</p>
    </DashPage>
  );
}

/* ---------- Sponsors: slots across the tournament ---------- */
const SPONSOR_SLOTS = ["Main sponsor", "Match ball", "Team kits", "Referee shirts", "Gate", "Backdrop", "Centre banner", "Trophy stage"];
export function DashSponsors() {
  return (
    <DashPage title="Sponsors" subtitle="Where sponsor logos appear. Dashed slots are empty.">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SPONSOR_SLOTS.map((s) => (
          <DashCard key={s}>
            <b className="block">{s}</b>
            <div className="mt-2 grid place-items-center text-xs font-bold" style={{ minHeight: 72, border: "2px dashed var(--sky)", borderRadius: 14, color: "var(--sky)" }}>Add a logo</div>
          </DashCard>
        ))}
      </div>
      <p className="m-0 text-xs" style={{ color: "var(--muted-on-navy)" }}>Use one-colour logos in paper or ink. Uploading writes to the sponsors table once connected.</p>
    </DashPage>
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

/* ---------- Accounts: staff ---------- */
const STAFF = [
  { name: "Kareem R.", role: "Owner" },
  { name: "Official 1", role: "Referee" },
  { name: "Official 2", role: "Referee" },
];
export function DashAccounts() {
  return (
    <DashPage title="Accounts" subtitle="Organizers and match officials." actions={<PrimaryBtn disabled>Invite staff</PrimaryBtn>}>
      <Table head={<><Th>Name</Th><Th>Role</Th><Th>Action</Th></>}>
        {STAFF.map((s) => (
          <tr key={s.name}><Td className="font-semibold">{s.name}</Td><Td><Chip tone={s.role === "Owner" ? "warn" : "mute"}>{s.role}</Chip></Td><Td><GhostBtn>Manage</GhostBtn></Td></tr>
        ))}
      </Table>
      <p className="m-0 text-xs" style={{ color: "var(--muted-on-navy)" }}>Inviting and role changes write to the profiles table once connected. Personal accounts only.</p>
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

/* ---------- Alerts: broadcast ---------- */
export function DashAlerts() {
  const [msg, setMsg] = useState("");
  return (
    <DashPage title="Alerts" subtitle="Match alerts go out automatically; send a one-off here.">
      <Banner>Goal, kick-off and result alerts already go out from the events referees record.</Banner>
      <DashCard>
        <label className="mb-2 block text-sm font-semibold">Message to all fans</label>
        <textarea value={msg} onChange={(e) => setMsg(e.target.value)} rows={4} className="w-full rounded-[14px] p-3 text-sm" style={{ background: "var(--raised)", color: "var(--text)", border: "1px solid var(--navy-line)" }} placeholder="Tonight's matches move to Pitch 2." />
        <div className="mt-3"><PrimaryBtn disabled={!msg.trim()}>Send alert</PrimaryBtn></div>
      </DashCard>
      <p className="m-0 text-xs" style={{ color: "var(--muted-on-navy)" }}>Broadcasts send once the alerts channel is connected.</p>
    </DashPage>
  );
}
