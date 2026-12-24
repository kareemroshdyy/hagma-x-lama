import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { TeamCrest } from "@/components/crest";
import { PageLoader } from "@/components/site/PageLoader";
import { matchScore } from "@/lib/compute";
import { getDataset } from "@/lib/queries";
import { teamById } from "@/lib/dataset";
import { byKickoff } from "@/lib/views";
import { reopenMatch } from "@/lib/dashboard-actions";

interface Row {
  matchId: string; label: string; group: string | null; status: string;
  home: ReturnType<typeof teamById>; away: ReturnType<typeof teamById>; hs: number; as: number;
}

export function Results() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    getDataset().then((d) => {
      const played = d.matches.filter((m) => ["finished", "live", "walkover"].includes(m.status)).sort((a, b) => -byKickoff(a, b));
      setRows(played.map((m) => {
        const s = matchScore(m, d.events, d.tournament.rules);
        return { matchId: m.id, label: m.label, group: m.group, status: m.status, home: teamById(d, m.homeTeamId), away: teamById(d, m.awayTeamId), hs: s.home, as: s.away };
      }));
    });
  }, []);

  if (!rows) return <PageLoader />;

  const reopen = async (matchId: string) => {
    setErr(null); setBusy(true);
    const r = await reopenMatch(matchId);
    setBusy(false);
    if (!r.ok) setErr(r.error ?? "Failed"); else navigate(`/console/match/${matchId}`);
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="display text-3xl uppercase text-accent">Results</h1>
        <p className="mt-1 text-sm text-text-muted">Reopen a final match to correct it — tables, stats and fan points recalculate from the events automatically.</p>
      </div>
      {err && <div className="rounded-md bg-loss/15 px-3 py-2 text-xs text-loss">{err}</div>}
      {rows.length === 0 ? (
        <p className="rounded-md border border-dashed border-border px-3 py-6 text-center text-sm text-text-faint">No played matches yet.</p>
      ) : (
        <div className="space-y-2">
          {rows.map((r) => (
            <div key={r.matchId} className="rounded-[var(--radius)] border border-border bg-surface p-3">
              <div className="u-label mb-2 flex items-center justify-between text-[10px] text-text-faint">
                <span>{r.label}{r.group ? ` · Grp ${r.group}` : ""}</span>
                <span className={r.status === "live" ? "text-live" : ""}>{r.status === "live" ? "LIVE" : "Full time"}</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex flex-1 items-center gap-2">{r.home && <TeamCrest team={r.home} size={24} />}<span className="truncate text-sm font-medium">{r.home?.name}</span></div>
                <span className="tnum text-lg font-bold">{r.hs}-{r.as}</span>
                <div className="flex flex-1 items-center justify-end gap-2"><span className="truncate text-sm font-medium">{r.away?.name}</span>{r.away && <TeamCrest team={r.away} size={24} />}</div>
              </div>
              <div className="mt-2.5 flex justify-end gap-2">
                <Link to={`/console/match/${r.matchId}`} className="rounded-full border border-line-strong bg-surface-2 px-3 py-1.5 text-xs font-semibold">Open in console</Link>
                {r.status === "finished" && <button onClick={() => reopen(r.matchId)} disabled={busy} className="rounded-full border-2 border-ink bg-accent px-3 py-1.5 text-xs font-black text-ink disabled:opacity-60">Reopen to correct</button>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
