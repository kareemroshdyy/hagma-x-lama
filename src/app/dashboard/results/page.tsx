import { getDataset, teamById } from "@/lib/data";
import { matchScore } from "@/lib/compute";
import { byKickoff } from "@/lib/views";
import { ResultsList, type ResultRow } from "@/components/dashboard/ResultsList";

export const dynamic = "force-dynamic";

export default async function ResultsPage() {
  const d = await getDataset();
  const played = d.matches
    .filter((m) => m.status === "finished" || m.status === "live" || m.status === "walkover")
    .sort((a, b) => -byKickoff(a, b));

  const rows: ResultRow[] = played.map((m) => {
    const home = teamById(d, m.homeTeamId)!;
    const away = teamById(d, m.awayTeamId)!;
    const s = matchScore(m, d.events, d.tournament.rules);
    return {
      matchId: m.id,
      label: m.label,
      group: m.group,
      status: m.status,
      home: { name: home.name, shortName: home.shortName, colors: home.colors, logo: home.logo },
      away: { name: away.name, shortName: away.shortName, colors: away.colors, logo: away.logo },
      homeScore: s.home,
      awayScore: s.away,
    };
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">Results</h1>
        <p className="mt-1 text-sm text-text-muted">
          Reopen a final match to correct it — tables, stats and fan points all
          recalculate from the events automatically.
        </p>
      </div>
      <ResultsList rows={rows} />
    </div>
  );
}
