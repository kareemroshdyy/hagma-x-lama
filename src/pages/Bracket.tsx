import { Link } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { Kit } from "@/components/site/Kit";
import { WebPage, Panel } from "@/components/site/web";
import { PageLoader } from "@/components/site/PageLoader";
import { asset } from "@/lib/asset";
import { matchScore, shootoutWinner, standings } from "@/lib/compute";
import { teamById, type Dataset } from "@/lib/dataset";
import { kickoffDay, kickoffTime } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import type { Match, Team } from "@/lib/types";

const decided = (m: Match) => m.status === "finished" || m.status === "live";

export default function Bracket() {
  const { dataset: d } = useData();
  const { t } = useLang();
  if (!d) return <PageLoader />;

  const r16 = d.matches.filter((m) => m.stage === "r16");
  const qf = d.matches.filter((m) => m.stage === "quarter");
  const semis = d.matches.filter((m) => m.stage === "semi");
  const final = d.matches.find((m) => m.stage === "final");
  const third = d.matches.find((m) => m.stage === "third_place");
  const hasBracket = r16.length > 0 || qf.length > 0 || semis.length > 0;

  // Seed labels (A1..A8, B1..B8) for the qualifiers.
  const seed = new Map<string, string>();
  (["A", "B"] as const).forEach((g) =>
    standings(g, d.teams, d.matches, d.events, d.tournament.rules, 8).forEach((s, i) => seed.set(s.teamId, `${g}${i + 1}`)),
  );

  return (
    <WebPage title="Road to the final" subtitle="Top 8 of each group. Fills in by itself as teams qualify." wide>
      <div className="flex flex-col gap-6">
        {hasBracket ? (
          <div className="overflow-x-auto">
            <div className="w-full" style={{ minWidth: 760, minHeight: 560, display: "grid", gridTemplateColumns: "1.15fr .9fr .9fr 1.15fr .9fr .9fr 1.15fr", gap: 10 }}>
              <Col title={t("Round of 16")}>{r16.slice(0, 4).map((m) => <R16Card key={m.id} m={m} d={d} seed={seed} />)}</Col>
              <Col title={t("Quarter-finals")}>{qf.slice(0, 2).map((m, i) => <FutureCard key={m.id} m={m} d={d} title={`${t("Quarter-final")} ${i + 1}`} />)}</Col>
              <Col title={t("Semi-finals")}>{semis[0] && <FutureCard m={semis[0]} d={d} title={`${t("Semi-final")} 1`} />}</Col>
              <Col title=""><FinalCol match={final} d={d} /></Col>
              <Col title={t("Semi-finals")}>{semis[1] && <FutureCard m={semis[1]} d={d} title={`${t("Semi-final")} 2`} />}</Col>
              <Col title={t("Quarter-finals")}>{qf.slice(2, 4).map((m, i) => <FutureCard key={m.id} m={m} d={d} title={`${t("Quarter-final")} ${i + 3}`} />)}</Col>
              <Col title={t("Round of 16")}>{r16.slice(4, 8).map((m) => <R16Card key={m.id} m={m} d={d} seed={seed} />)}</Col>
            </div>
          </div>
        ) : (
          <Panel><p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("The knockout draw appears once the group stage is complete.")}</p></Panel>
        )}

        <p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("A1 is first place in group A, B8 is eighth in group B, and so on.")}</p>

        {third && (
          <section className="flex flex-col gap-3">
            <h2 className="m-0 text-xl font-black">{t("Third-place play-off")}</h2>
            <FutureCard m={third} d={d} title={t("Third place")} />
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

function Col({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="text-center font-bold" style={{ minHeight: 30 }}>{title}</div>
      <div className="flex flex-1 flex-col justify-around gap-3.5">{children}</div>
    </div>
  );
}

function R16Card({ m, d, seed }: { m: Match; d: Dataset; seed: Map<string, string> }) {
  const home = teamById(d, m.homeTeamId);
  const away = teamById(d, m.awayTeamId);
  const score = decided(m) ? matchScore(m, d.events, d.tournament.rules) : null;
  return (
    <Link to={`/match/${m.id}`} className="block rounded-[20px]" style={{ background: "var(--panel)", color: "var(--text)", padding: "8px 12px" }}>
      <SeedRow team={home} label={seed.get(m.homeTeamId)} score={score?.home} />
      <SeedRow team={away} label={seed.get(m.awayTeamId)} score={score?.away} />
    </Link>
  );
}

function SeedRow({ team, label, score }: { team: Team | null | undefined; label?: string; score?: number }) {
  return (
    <div className="flex items-center gap-2.5 py-0.5">
      {team ? <Kit team={team} size={24} /> : <span style={{ width: 24, height: 24 }} />}
      <span className="min-w-0 flex-1 truncate font-semibold">{team?.shortName ?? "—"}</span>
      {score != null && <span className="tnum text-sm font-black" style={{ color: "var(--orange)" }}>{score}</span>}
      {label && <span className="text-[13px]" style={{ color: "var(--muted-on-navy)" }}>{label}</span>}
    </div>
  );
}

function FutureCard({ m, d, title }: { m: Match; d: Dataset; title: string }) {
  const { t } = useLang();
  const home = teamById(d, m.homeTeamId);
  const away = teamById(d, m.awayTeamId);
  const show = decided(m);
  const score = show ? matchScore(m, d.events, d.tournament.rules) : null;
  const soWin = show ? shootoutWinner(m, d.events) : null;
  const homeWon = score && (score.home > score.away || soWin === m.homeTeamId);
  const awayWon = score && (score.away > score.home || soWin === m.awayTeamId);
  return (
    <Link to={`/match/${m.id}`} className="block rounded-[20px]" style={{ background: "var(--panel)", color: "var(--text)", padding: "10px 12px" }}>
      <div className="text-[14px] font-bold" style={{ color: "var(--muted-on-navy)" }}>{title}</div>
      <div className="mt-1.5 flex flex-col gap-1.5">
        <WinnerRow team={show ? home : null} score={score?.home} won={!!homeWon} />
        <WinnerRow team={show ? away : null} score={score?.away} won={!!awayWon} />
      </div>
      {!show && <div className="mt-1 text-[11px]" style={{ color: "var(--muted-on-navy)" }}>{kickoffDay(m.kickoff)} {kickoffTime(m.kickoff)}</div>}
    </Link>
  );
}

function WinnerRow({ team, score, won }: { team: Team | null | undefined; score?: number; won: boolean }) {
  const { t } = useLang();
  return (
    <div className="flex items-center gap-2.5">
      {team ? <Kit team={team} size={22} /> : <span aria-hidden style={{ width: 22, height: 22, border: "3px dashed var(--sky)", boxSizing: "border-box" }} />}
      <span className="min-w-0 flex-1 truncate" style={{ fontWeight: won ? 800 : 600, color: team ? (won ? "var(--text)" : "var(--muted-on-navy)") : "var(--muted-on-navy)" }}>{team ? team.shortName : t("Winner")}</span>
      {score != null && <span className="tnum text-sm font-black" style={{ color: won ? "var(--orange)" : "var(--muted-on-navy)" }}>{score}</span>}
    </div>
  );
}

function FinalCol({ match, d }: { match?: Match; d: Dataset }) {
  const { t } = useLang();
  if (!match) return null;
  const show = decided(match);
  const home = teamById(d, match.homeTeamId);
  const away = teamById(d, match.awayTeamId);
  const score = show ? matchScore(match, d.events, d.tournament.rules) : null;
  return (
    <Link to={`/match/${match.id}`} className="block rounded-[24px] text-center" style={{ background: "var(--orange)", color: "var(--ink)", padding: "24px 14px" }}>
      <img src={asset("brand/graphics/ball.svg")} alt="" className="mx-auto" style={{ width: 56, height: 56 }} />
      <div className="mt-2 text-2xl font-black">{t("Final")}</div>
      <div className="mt-1 text-sm font-semibold">{kickoffDay(match.kickoff)} {kickoffTime(match.kickoff)}</div>
      <div className="mt-3 grid grid-cols-2 justify-items-center gap-2.5">
        <FinalSlot team={show ? home : null} score={score?.home} />
        <FinalSlot team={show ? away : null} score={score?.away} />
      </div>
    </Link>
  );
}

function FinalSlot({ team, score }: { team: Team | null | undefined; score?: number }) {
  return team ? (
    <div className="flex flex-col items-center gap-1 font-bold">
      <span className="grid place-items-center" style={{ width: 52, height: 52, borderRadius: "50%", background: "rgba(0,0,0,.1)" }}><Kit team={team} size={36} /></span>
      <span className="text-sm">{team.shortName}{score != null ? ` · ${score}` : ""}</span>
    </div>
  ) : (
    <span aria-hidden style={{ width: 50, height: 50, border: "3px dashed var(--ink)", boxSizing: "border-box" }} />
  );
}
