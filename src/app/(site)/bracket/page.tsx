import Link from "next/link";
import { TeamCrest } from "@/components/crest";
import { Card } from "@/components/ui";
import { matchScore } from "@/lib/compute";
import { getDataset, teamById, type Dataset } from "@/lib/data";
import { kickoffDay, kickoffTime } from "@/lib/format";
import type { Match } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function BracketPage() {
  const d = await getDataset();
  const semis = d.matches.filter((m) => m.stage === "semi");
  const final = d.matches.find((m) => m.stage === "final");
  const third = d.matches.find((m) => m.stage === "third_place");

  return (
    <div className="space-y-4">
      <h1 className="px-1 pt-1 text-xl font-bold">Knockouts</h1>
      <p className="px-1 text-sm text-text-muted">
        The path to the final. Fixtures fill in as teams qualify from the groups.
      </p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
        <div className="space-y-3">
          <ColTitle>Semi-finals</ColTitle>
          {semis.map((m) => (
            <BracketMatch key={m.id} match={m} d={d} />
          ))}
        </div>

        <div className="hidden text-center text-text-faint sm:block">→</div>

        <div className="space-y-3">
          <ColTitle>Final</ColTitle>
          {final && <BracketMatch match={final} d={d} highlight />}
        </div>
      </div>

      {third && (
        <section>
          <ColTitle>Third-place play-off</ColTitle>
          <div className="mt-2">
            <BracketMatch match={third} d={d} />
          </div>
        </section>
      )}
    </div>
  );
}

function ColTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-text-faint">
      {children}
    </h2>
  );
}

function BracketMatch({
  match,
  d,
  highlight,
}: {
  match: Match;
  d: Dataset;
  highlight?: boolean;
}) {
  const home = teamById(d, match.homeTeamId);
  const away = teamById(d, match.awayTeamId);
  const played = match.status === "finished" || match.status === "live";
  const score = played ? matchScore(match, d.events, d.tournament.rules) : null;
  const homeWon = score && score.home > score.away;
  const awayWon = score && score.away > score.home;

  return (
    <Link href={`/match/${match.id}`}>
      <Card
        className={`p-2.5 transition-colors hover:bg-surface-2/60 ${
          highlight ? "border-accent/40" : ""
        }`}
      >
        <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wide text-text-faint">
          <span>{match.label}</span>
          <span>
            {match.status === "finished"
              ? "FT"
              : `${kickoffDay(match.kickoff)} ${kickoffTime(match.kickoff)}`}
          </span>
        </div>
        <Side team={home} score={score?.home} won={!!homeWon} />
        <Side team={away} score={score?.away} won={!!awayWon} />
      </Card>
    </Link>
  );
}

function Side({
  team,
  score,
  won,
}: {
  team: ReturnType<typeof teamById>;
  score?: number;
  won: boolean;
}) {
  return (
    <div className="flex items-center gap-2 py-0.5">
      {team ? (
        <>
          <TeamCrest team={team} size={20} />
          <span className={`flex-1 truncate text-sm ${won ? "font-semibold" : "text-text-muted"}`}>
            {team.name}
          </span>
        </>
      ) : (
        <span className="flex-1 text-sm text-text-faint">To be decided</span>
      )}
      {score != null && (
        <span className={`text-sm font-bold tnum ${won ? "text-text" : "text-text-muted"}`}>
          {score}
        </span>
      )}
    </div>
  );
}
