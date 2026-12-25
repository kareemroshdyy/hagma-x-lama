import { Link } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { Kit } from "@/components/site/Kit";
import { WebPage } from "@/components/site/web";
import { PageLoader } from "@/components/site/PageLoader";
import { matchScore, shootoutWinner } from "@/lib/compute";
import { teamById, type Dataset } from "@/lib/dataset";
import { kickoffDay, kickoffTime } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import type { Match } from "@/lib/types";

export default function Bracket() {
  const { dataset: d } = useData();
  const { t } = useLang();
  if (!d) return <PageLoader />;
  const semis = d.matches.filter((m) => m.stage === "semi");
  const final = d.matches.find((m) => m.stage === "final");
  const third = d.matches.find((m) => m.stage === "third_place");

  return (
    <WebPage title="Road to the final" subtitle="The path to the final. Fixtures fill in as teams qualify." wide>
      <div className="lg:grid lg:items-center lg:gap-6" style={{ gridTemplateColumns: "1fr auto 1fr" }}>
        <div className="flex flex-col gap-3">
          <ColTitle>{t("Semi-finals")}</ColTitle>
          {semis.map((m) => <BracketMatch key={m.id} match={m} d={d} />)}
        </div>
        <div className="hidden text-2xl lg:block" style={{ color: "var(--muted-on-navy)" }} aria-hidden>→</div>
        <div className="mt-3 flex flex-col gap-3 lg:mt-0">
          <ColTitle>{t("Final")}</ColTitle>
          {final && <BracketMatch match={final} d={d} highlight />}
          {third && (<><div className="mt-2"><ColTitle>{t("Third-place play-off")}</ColTitle></div><BracketMatch match={third} d={d} /></>)}
        </div>
      </div>
    </WebPage>
  );
}

function ColTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="m-0 px-1 text-xs font-black uppercase tracking-wide" style={{ color: "var(--muted-on-navy)" }}>{children}</h2>;
}

function BracketMatch({ match, d, highlight }: { match: Match; d: Dataset; highlight?: boolean }) {
  const { t } = useLang();
  const home = teamById(d, match.homeTeamId);
  const away = teamById(d, match.awayTeamId);
  const played = match.status === "finished" || match.status === "live";
  const score = played ? matchScore(match, d.events, d.tournament.rules) : null;
  const soWin = played ? shootoutWinner(match, d.events) : null;
  const homeWon = score && (score.home > score.away || soWin === match.homeTeamId);
  const awayWon = score && (score.away > score.home || soWin === match.awayTeamId);

  return (
    <Link to={`/match/${match.id}`} className="block rounded-[16px] p-3" style={{ background: "var(--panel)", color: "var(--text)", outline: highlight ? "2px solid var(--orange)" : "none" }}>
      <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold" style={{ color: "var(--muted-on-navy)" }}>
        <span>{match.label}</span>
        <span>{match.status === "finished" ? t("FT") : `${kickoffDay(match.kickoff)} ${kickoffTime(match.kickoff)}`}</span>
      </div>
      <Side team={home} score={score?.home} won={!!homeWon} />
      <Side team={away} score={score?.away} won={!!awayWon} />
    </Link>
  );
}

function Side({ team, score, won }: { team: ReturnType<typeof teamById>; score?: number; won: boolean }) {
  const { t } = useLang();
  return (
    <div className="flex items-center gap-2 py-1">
      {team ? (<><Kit team={team} size={22} /><span className="flex-1 truncate text-sm" style={{ fontWeight: won ? 800 : 500, color: won ? "var(--text)" : "var(--muted-on-navy)" }}>{team.name}</span></>)
        : <span className="flex-1 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("To be decided")}</span>}
      {score != null && <span className="tnum text-sm font-black" style={{ color: won ? "var(--orange)" : "var(--muted-on-navy)" }}>{score}</span>}
    </div>
  );
}
