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

  const seed = new Map<string, string>();
  (["A", "B"] as const).forEach((g) =>
    standings(g, d.teams, d.matches, d.events, d.tournament.rules, 8).forEach((s, i) => seed.set(s.teamId, `${g}${i + 1}`)),
  );

  return (
    <WebPage title="Road to the final" subtitle="Top 8 of each group. Fills in by itself as teams qualify." wide>
      <div className="flex flex-col gap-6">
        {hasBracket ? (
          <>
            {/* Laptop: full horizontal bracket */}
            <div className="hidden overflow-x-auto lg:block">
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

            {/* Mobile: stacked bracket (R16 grouped by the QF they feed, then QF → SF, then final) */}
            <div className="flex flex-col gap-6 lg:hidden">
              <section className="flex flex-col gap-3">
                <h2 className="m-0 text-xl font-black">{t("Round of 16")}</h2>
                <div className="text-sm" style={{ color: "var(--muted-on-navy)" }}>{r16.length} {t("matches")}</div>
                {[0, 1, 2, 3].map((q) => (
                  <div key={q} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 20px 80px", alignItems: "center" }}>
                    <div className="flex flex-col gap-2.5">
                      {r16[q * 2] && <R16Card m={r16[q * 2]} d={d} seed={seed} full />}
                      {r16[q * 2 + 1] && <R16Card m={r16[q * 2 + 1]} d={d} seed={seed} full />}
                    </div>
                    <div aria-hidden style={{ height: "55%", width: 14, boxSizing: "border-box", border: "2px solid var(--sky)", borderInlineStart: 0 }} />
                    <div className="text-sm font-bold" style={{ color: "var(--orange)" }}>{t("Quarter-final")} {q + 1}</div>
                  </div>
                ))}
              </section>

              <section className="flex flex-col gap-3">
                <h2 className="m-0 text-xl font-black">{t("Quarter-finals")}</h2>
                <div className="rounded-[20px]" style={{ background: "var(--panel)", padding: "2px 16px" }}>
                  {qf.map((m, i) => (
                    <Link key={m.id} to={`/match/${m.id}`} className="flex items-center gap-3" style={{ minHeight: 56, padding: "8px 0", borderBottom: i < qf.length - 1 ? "1px solid var(--navy-line)" : undefined, color: "var(--text)" }}>
                      <b>{t("Quarter-final")} {i + 1}</b>
                      <span style={{ marginInlineStart: "auto", color: "var(--muted-on-navy)" }}>{t("Semi-final")} {i < 2 ? 1 : 2}</span>
                    </Link>
                  ))}
                </div>
              </section>

              <section className="flex flex-col gap-3">
                <h2 className="m-0 text-xl font-black">{t("Semi-finals")}</h2>
                {semis.map((m, i) => <FutureCard key={m.id} m={m} d={d} title={`${t("Semi-final")} ${i + 1}`} />)}
              </section>

              {final && <MobileFinal match={final} d={d} />}
            </div>
          </>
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

function R16Card({ m, d, seed, full }: { m: Match; d: Dataset; seed: Map<string, string>; full?: boolean }) {
  const home = teamById(d, m.homeTeamId);
  const away = teamById(d, m.awayTeamId);
  const score = decided(m) ? matchScore(m, d.events, d.tournament.rules) : null;
  return (
    <Link to={`/match/${m.id}`} className="block rounded-[20px]" style={{ background: "var(--panel)", color: "var(--text)", padding: full ? "12px 14px" : "8px 12px" }}>
      <SeedRow team={home} label={seed.get(m.homeTeamId)} score={score?.home} full={full} />
      <SeedRow team={away} label={seed.get(m.awayTeamId)} score={score?.away} full={full} />
    </Link>
  );
}

function SeedRow({ team, label, score, full }: { team: Team | null | undefined; label?: string; score?: number; full?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 py-0.5">
      {team ? <Kit team={team} size={full ? 28 : 24} /> : <span style={{ width: 24, height: 24 }} />}
      <span className="min-w-0 flex-1 truncate font-semibold">{(full ? team?.name : team?.shortName) ?? "—"}</span>
      {score != null && <span className="tnum text-sm font-black" style={{ color: "var(--orange)" }}>{score}</span>}
      {label && <span className="text-[13px]" style={{ color: "var(--muted-on-navy)" }}>{label}</span>}
    </div>
  );
}

function FutureCard({ m, d, title }: { m: Match; d: Dataset; title: string }) {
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

function MobileFinal({ match, d }: { match: Match; d: Dataset }) {
  const { t } = useLang();
  const show = decided(match);
  const home = teamById(d, match.homeTeamId);
  const away = teamById(d, match.awayTeamId);
  const score = show ? matchScore(match, d.events, d.tournament.rules) : null;
  return (
    <Link to={`/match/${match.id}`} className="block rounded-[24px] text-center" style={{ background: "var(--orange)", color: "var(--ink)", padding: "20px 24px" }}>
      <div className="text-sm font-bold">{t("Final")}, {kickoffDay(match.kickoff)} {kickoffTime(match.kickoff)}</div>
      <div className="mt-3 grid grid-cols-2 justify-items-center gap-3">
        <FinalSlot team={show ? home : null} score={score?.home} label={t("Winner 1")} />
        <FinalSlot team={show ? away : null} score={score?.away} label={t("Winner 2")} />
      </div>
      <img src={asset("brand/graphics/ball.svg")} alt="" className="mx-auto mt-4" style={{ width: 56, height: 56 }} />
    </Link>
  );
}

function FinalSlot({ team, score, label }: { team: Team | null | undefined; score?: number; label?: string }) {
  return team ? (
    <div className="flex flex-col items-center gap-1 font-bold">
      <span className="grid place-items-center" style={{ width: 52, height: 52, borderRadius: "50%", background: "rgba(0,0,0,.1)" }}><Kit team={team} size={36} /></span>
      <span className="text-sm">{team.shortName}{score != null ? ` · ${score}` : ""}</span>
    </div>
  ) : (
    <div className="flex flex-col items-center gap-2 font-bold">
      <span aria-hidden style={{ width: 52, height: 52, border: "3px dashed var(--ink)", boxSizing: "border-box" }} />
      {label && <span className="text-sm">{label}</span>}
    </div>
  );
}
