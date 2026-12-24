import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Kit } from "@/components/site/Kit";
import { PageLoader } from "@/components/site/PageLoader";
import { matchScore } from "@/lib/compute";
import { getDataset } from "@/lib/queries";
import { teamById } from "@/lib/dataset";
import { byKickoff } from "@/lib/views";
import { reopenMatch } from "@/lib/dashboard-actions";
import { DashPage, Banner, Table, Th, Td, Chip, GhostBtn, PrimaryBtn } from "./dash";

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
    <DashPage title="Results" subtitle="Reopen a final match to correct it — tables, stats and fan points recalculate from the events automatically.">
      {err && <Banner tone="error">{err}</Banner>}
      {rows.length === 0 ? (
        <p className="rounded-[16px] px-3 py-6 text-center text-sm" style={{ background: "var(--panel)", color: "var(--muted-on-navy)" }}>No played matches yet.</p>
      ) : (
        <Table head={<><Th>Match</Th><Th>Score</Th><Th className="hidden sm:table-cell">Status</Th><Th className="text-end">Action</Th></>}>
          {rows.map((r) => (
            <tr key={r.matchId}>
              <Td>
                <div className="flex items-center gap-2">{r.home && <Kit team={r.home} size={20} />}<span className="truncate font-semibold">{r.home?.shortName}</span>
                  <span style={{ color: "var(--muted-on-navy)" }}>v</span>
                  {r.away && <Kit team={r.away} size={20} />}<span className="truncate font-semibold">{r.away?.shortName}</span></div>
              </Td>
              <Td className="tnum whitespace-nowrap text-base font-black">{r.hs}-{r.as}</Td>
              <Td className="hidden sm:table-cell">{r.status === "live" ? <Chip tone="live">Live</Chip> : <Chip tone="mute">Final</Chip>}</Td>
              <Td>
                <div className="flex justify-end gap-2">
                  <GhostBtn to={`/console/match/${r.matchId}`}>Open in console</GhostBtn>
                  {r.status === "finished" && <PrimaryBtn onClick={() => reopen(r.matchId)} disabled={busy}>Reopen</PrimaryBtn>}
                </div>
              </Td>
            </tr>
          ))}
        </Table>
      )}
    </DashPage>
  );
}
