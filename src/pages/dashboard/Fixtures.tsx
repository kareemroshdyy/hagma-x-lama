import { useEffect, useState } from "react";
import { TeamCrest } from "@/components/crest";
import { PageLoader } from "@/components/site/PageLoader";
import { kickoffDay, kickoffTime } from "@/lib/format";
import { assignOfficial } from "@/lib/dashboard-actions";
import { fetchFixtures, fetchOfficials, type FixtureRow, type Official } from "@/lib/dashboard-queries";

export function Fixtures() {
  const [fixtures, setFixtures] = useState<FixtureRow[] | null>(null);
  const [officials, setOfficials] = useState<Official[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = () => { Promise.all([fetchFixtures(), fetchOfficials()]).then(([f, o]) => { setFixtures(f); setOfficials(o); }); };
  useEffect(load, []);
  if (!fixtures) return <PageLoader />;
  const conflicts = fixtures.filter((f) => f.conflict).length;

  const onAssign = async (matchId: string, value: string) => {
    setErr(null); setBusy(true);
    const r = await assignOfficial(matchId, value || null);
    setBusy(false);
    if (!r.ok) setErr(r.error ?? "Failed"); else load();
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="display text-3xl uppercase text-accent">Fixtures</h1>
        <p className="mt-1 text-sm text-text-muted">Assign an official to each match. {conflicts > 0 && <span className="text-warn">{conflicts} double-booking{conflicts === 1 ? "" : "s"} to resolve.</span>}</p>
      </div>
      {err && <div className="rounded-md bg-loss/15 px-3 py-2 text-xs text-loss">{err}</div>}
      <div className="space-y-2">
        {fixtures.map(({ match, home, away, conflict }) => (
          <div key={match.id} className={`rounded-[var(--radius)] border bg-surface p-3 ${conflict ? "border-warn/50" : "border-border"}`}>
            <div className="u-label mb-2 flex items-center justify-between text-[10px] text-text-faint">
              <span>{match.label}{match.group ? ` · Group ${match.group}` : ""} · {match.pitch}</span>
              <span>{kickoffDay(match.kickoff)} {kickoffTime(match.kickoff)}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex flex-1 items-center gap-2"><TeamCrest team={home} size={24} /><span className="truncate text-sm font-medium">{home.name}</span></div>
              <span className="text-xs text-text-faint">vs</span>
              <div className="flex flex-1 items-center justify-end gap-2"><span className="truncate text-sm font-medium">{away.name}</span><TeamCrest team={away} size={24} /></div>
            </div>
            <div className="mt-2.5 flex items-center justify-between gap-2">
              <label className="text-[11px] font-semibold text-text-muted">Official</label>
              <select defaultValue={match.officialId ?? ""} onChange={(e) => onAssign(match.id, e.target.value)} disabled={busy || match.status !== "scheduled"}
                className="rounded-md border border-line-strong bg-surface-2 px-2.5 py-1.5 text-sm outline-none disabled:opacity-60">
                <option value="">— Unassigned —</option>
                {officials.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
            </div>
            {conflict && <p className="mt-2 rounded bg-warn/10 px-2 py-1 text-[11px] text-warn">⚠ Double-booked: a team, pitch or official clashes at this kick-off.</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
