import { Link } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { TeamCrest } from "@/components/crest";
import { Card } from "@/components/ui";
import { WebPage } from "@/components/site/web";
import { PageLoader } from "@/components/site/PageLoader";
import { matchScore, shootoutWinner } from "@/lib/compute";
import { teamById, type Dataset } from "@/lib/dataset";
import { kickoffDay, kickoffTime } from "@/lib/format";
import type { Match } from "@/lib/types";

export default function Bracket() {
  const { dataset: d } = useData();
  if (!d) return <PageLoader />;
  const semis = d.matches.filter((m) => m.stage === "semi");
  const final = d.matches.find((m) => m.stage === "final");
  const third = d.matches.find((m) => m.stage === "third_place");

  return (
    <WebPage title="Knockouts">
      <p className="text-sm text-text-muted">The path to the final. Fixtures fill in as teams qualify.</p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
        <div className="space-y-3">
          <ColTitle>Semi-finals</ColTitle>
          {semis.map((m) => <BracketMatch key={m.id} match={m} d={d} />)}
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
          <div className="mt-2"><BracketMatch match={third} d={d} /></div>
        </section>
      )}
    </WebPage>
  );
}

function ColTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="u-label px-1 text-xs text-text-faint">{children}</h2>;
}

function BracketMatch({ match, d, highlight }: { match: Match; d: Dataset; highlight?: boolean }) {
  const home = teamById(d, match.homeTeamId);
  const away = teamById(d, match.awayTeamId);
  const played = match.status === "finished" || match.status === "live";
  const score = played ? matchScore(match, d.events, d.tournament.rules) : null;
  const soWin = played ? shootoutWinner(match, d.events) : null;
  const homeWon = score && (score.home > score.away || soWin === match.homeTeamId);
  const awayWon = score && (score.away > score.home || soWin === match.awayTeamId);

  return (
    <Link to={`/match/${match.id}`}>
      <Card className={`p-2.5 transition-colors hover:bg-surface-2/60 ${highlight ? "border-accent/40" : ""}`}>
        <div className="u-label mb-1.5 flex items-center justify-between text-[10px] text-text-faint">
          <span>{match.label}</span>
          <span>{match.status === "finished" ? "FT" : `${kickoffDay(match.kickoff)} ${kickoffTime(match.kickoff)}`}</span>
        </div>
        <Side team={home} score={score?.home} won={!!homeWon} />
        <Side team={away} score={score?.away} won={!!awayWon} />
      </Card>
    </Link>
  );
}

function Side({ team, score, won }: { team: ReturnType<typeof teamById>; score?: number; won: boolean }) {
  return (
    <div className="flex items-center gap-2 py-0.5">
      {team ? (
        <>
          <TeamCrest team={team} size={20} />
          <span className={`flex-1 truncate text-sm ${won ? "font-semibold" : "text-text-muted"}`}>{team.name}</span>
        </>
      ) : (
        <span className="flex-1 text-sm text-text-faint">To be decided</span>
      )}
      {score != null && <span className={`tnum text-sm font-bold ${won ? "text-text" : "text-text-muted"}`}>{score}</span>}
    </div>
  );
}
