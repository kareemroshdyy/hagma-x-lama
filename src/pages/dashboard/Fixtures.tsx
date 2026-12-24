import { useEffect, useState } from "react";
import { Kit } from "@/components/site/Kit";
import { PageLoader } from "@/components/site/PageLoader";
import { kickoffDay, kickoffTime } from "@/lib/format";
import { assignOfficial } from "@/lib/dashboard-actions";
import { fetchFixtures, fetchOfficials, type FixtureRow, type Official } from "@/lib/dashboard-queries";
import { DashPage, Banner, Table, Th, Td, Chip } from "./dash";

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
    <DashPage title="Fixtures" subtitle="Assign an official to each match.">
      {conflicts > 0 && <Banner>{conflicts} double-booking{conflicts === 1 ? "" : "s"} to resolve — a team, pitch or official clashes at a kick-off.</Banner>}
      {err && <Banner tone="error">{err}</Banner>}
      <Table head={<><Th>Match</Th><Th className="hidden sm:table-cell">Round</Th><Th>Date and time</Th><Th className="hidden md:table-cell">Pitch</Th><Th>Official</Th></>}>
        {fixtures.map(({ match, home, away, conflict }) => (
          <tr key={match.id} style={conflict ? { background: "rgba(245,156,36,.08)" } : undefined}>
            <Td>
              <div className="flex items-center gap-2"><Kit team={home} size={20} /><span className="truncate font-semibold">{home.shortName}</span>
                <span style={{ color: "var(--muted-on-navy)" }}>v</span>
                <Kit team={away} size={20} /><span className="truncate font-semibold">{away.shortName}</span></div>
              {conflict && <div className="mt-1"><Chip tone="warn">Clash</Chip></div>}
            </Td>
            <Td className="hidden whitespace-nowrap sm:table-cell" >{match.label}</Td>
            <Td className="whitespace-nowrap">{kickoffDay(match.kickoff)}, {kickoffTime(match.kickoff)}</Td>
            <Td className="hidden md:table-cell">{match.pitch}</Td>
            <Td>
              <select defaultValue={match.officialId ?? ""} onChange={(e) => onAssign(match.id, e.target.value)} disabled={busy || match.status !== "scheduled"}
                className="rounded-[10px] px-2.5 py-1.5 text-sm outline-none disabled:opacity-60" style={{ background: "var(--raised)", color: "var(--text)", border: "1px solid var(--navy-line)" }}>
                <option value="">— Nobody yet —</option>
                {officials.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
            </Td>
          </tr>
        ))}
      </Table>
    </DashPage>
  );
}
