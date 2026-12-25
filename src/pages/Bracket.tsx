import { Link } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { Kit } from "@/components/site/Kit";
import { WebPage } from "@/components/site/web";
import { PageLoader } from "@/components/site/PageLoader";
import { asset } from "@/lib/asset";
import { matchScore, shootoutWinner } from "@/lib/compute";
import { teamById, type Dataset } from "@/lib/dataset";
import { kickoffDay, kickoffTime } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import type { Match, Team } from "@/lib/types";

export default function Bracket() {
  const { dataset: d } = useData();
  const { t } = useLang();
  if (!d) return <PageLoader />;
  const semis = d.matches.filter((m) => m.stage === "semi");
  const final = d.matches.find((m) => m.stage === "final");
  const third = d.matches.find((m) => m.stage === "third_place");

  return (
    <WebPage title="Road to the final" subtitle="The path to the final. Fixtures fill in as teams qualify." wide>
      <div className="mx-auto flex w-full max-w-[720px] flex-col gap-6">
        {semis.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className="m-0 text-xl font-black">{t("Semi-finals")}</h2>
            {semis.map((m) => <BracketMatch key={m.id} match={m} d={d} />)}
          </section>
        )}

        {final && <FinalCard match={final} d={d} />}

        {third && (
          <section className="flex flex-col gap-3">
            <h2 className="m-0 text-xl font-black">{t("Third-place play-off")}</h2>
            <BracketMatch match={third} d={d} />
          </section>
        )}

        <section className="rounded-[20px] p-4" style={{ background: "var(--panel)" }}>
          <b className="font-bold">{t("If the score is level")}</b>
          <p className="m-0 mt-1 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Extra time, then a penalty shoot-out. Shoot-out goals do not count for the scorer rankings.")}</p>
        </section>

        <Link to="/play" className="inline-flex min-h-[50px] items-center justify-center rounded-full px-5 text-base font-bold" style={{ background: "var(--orange)", color: "var(--ink)" }}>{t("Predict the bracket")}</Link>
      </div>
    </WebPage>
  );
}

function FinalCard({ match, d }: { match: Match; d: Dataset }) {
  const { t } = useLang();
  const home = teamById(d, match.homeTeamId);
  const away = teamById(d, match.awayTeamId);
  const played = match.status === "finished" || match.status === "live";
  const score = played ? matchScore(match, d.events, d.tournament.rules) : null;
  return (
    <Link to={`/match/${match.id}`} className="block rounded-[24px] p-6 text-center" style={{ background: "var(--orange)", color: "var(--ink)" }}>
      <div className="font-bold">{t("Final")} · {kickoffDay(match.kickoff)} {kickoffTime(match.kickoff)}</div>
      <div className="mx-auto mt-4 grid max-w-[360px] grid-cols-2 gap-3">
        <FinalSide team={home} score={score?.home} label={t("Winner 1")} />
        <FinalSide team={away} score={score?.away} label={t("Winner 2")} />
      </div>
      <img src={asset("brand/graphics/ball.svg")} alt="" className="mx-auto mt-4" style={{ width: 64, height: 64 }} />
    </Link>
  );
}

function FinalSide({ team, score, label }: { team: Team | null | undefined; score?: number; label: string }) {
  return (
    <div className="flex flex-col items-center gap-2 font-bold">
      {team
        ? <span className="grid place-items-center" style={{ width: 58, height: 58, borderRadius: "50%", background: "rgba(0,0,0,.08)" }}><Kit team={team} size={40} /></span>
        : <span aria-hidden style={{ width: 58, height: 58, border: "3px dashed var(--ink)", boxSizing: "border-box" }} />}
      <span>{team ? team.name : label}{score != null ? ` · ${score}` : ""}</span>
    </div>
  );
}

function BracketMatch({ match, d }: { match: Match; d: Dataset }) {
  const { t } = useLang();
  const home = teamById(d, match.homeTeamId);
  const away = teamById(d, match.awayTeamId);
  const played = match.status === "finished" || match.status === "live";
  const score = played ? matchScore(match, d.events, d.tournament.rules) : null;
  const soWin = played ? shootoutWinner(match, d.events) : null;
  const homeWon = score && (score.home > score.away || soWin === match.homeTeamId);
  const awayWon = score && (score.away > score.home || soWin === match.awayTeamId);

  return (
    <Link to={`/match/${match.id}`} className="block rounded-[20px] p-4" style={{ background: "var(--panel)", color: "var(--text)" }}>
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
