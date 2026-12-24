import { type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { Kit } from "@/components/site/Kit";
import { FormDots } from "@/components/ui";
import { WebPage, Panel } from "@/components/site/web";
import { PageLoader } from "@/components/site/PageLoader";
import { Placeholder } from "@/components/site/Placeholder";
import { matchScore, standings } from "@/lib/compute";
import { teamBySlug } from "@/lib/dataset";
import { kickoffTime } from "@/lib/format";
import { buildMatchView, byKickoff } from "@/lib/views";
import { useLang } from "@/lib/i18n";
import type { MatchView } from "@/lib/views";
import type { Team as TeamType } from "@/lib/types";
import type { Dataset } from "@/lib/dataset";

export default function Team() {
  const { slug = "" } = useParams();
  const { dataset: d } = useData();
  if (!d) return <PageLoader />;
  const team = teamBySlug(d, slug);
  if (!team) return <Placeholder title="Team not found" />;
  return <WebPage><TeamView d={d} team={team} /></WebPage>;
}

export function TeamView({ d, team, headerActions }: { d: Dataset; team: TeamType; headerActions?: ReactNode }) {
  const { t } = useLang();
  const rules = d.tournament.rules;

  const squad = d.players.filter((p) => p.teamId === team.id).sort((a, b) => (a.shirtNumber ?? 99) - (b.shirtNumber ?? 99));
  const fixtures = d.matches.filter((m) => m.homeTeamId === team.id || m.awayTeamId === team.id).sort(byKickoff);
  const played = fixtures.filter((m) => ["finished", "live", "walkover"].includes(m.status));
  const upcoming = fixtures.filter((m) => m.status === "scheduled");
  const row = team.group ? standings(team.group, d.teams, d.matches, d.events, rules).find((r) => r.teamId === team.id) : undefined;
  let cleanSheets = 0;
  for (const m of played) { if (m.status !== "finished") continue; const s = matchScore(m, d.events, rules); if ((m.homeTeamId === team.id ? s.away : s.home) === 0) cleanSheets++; }

  return (
    <>
      <Panel>
        <div className="flex items-center gap-3">
          <span className="grid place-items-center" style={{ width: 56, height: 56, borderRadius: "50%", background: "var(--paper)", flex: "none" }}><Kit team={team} size={40} /></span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xl font-black">{team.name}</div>
            <div className="text-sm" style={{ color: "var(--muted-on-navy)" }}>{team.group ? `#${row?.rank ?? "-"} · ${t("Group")} ${team.group}` : t("Knockouts")}</div>
          </div>
          {headerActions ?? <Link to="/account" className="rounded-full px-4 py-2 text-sm font-bold" style={{ background: "var(--raised)", color: "var(--text)" }}>{t("Follow")}</Link>}
        </div>
        {row && (
          <>
            <div className="mt-3 flex items-center gap-2 text-sm"><span style={{ color: "var(--muted-on-navy)" }}>{t("Form")}</span><FormDots form={row.form.slice(-5)} /></div>
            <div className="mt-3 grid grid-cols-4 gap-2">
              <Tile v={row.points} l={t("Points")} /><Tile v={row.goalsFor} l={t("Goals")} /><Tile v={row.goalsAgainst} l={t("Conceded")} /><Tile v={cleanSheets} l={t("Clean sheet")} />
            </div>
          </>
        )}
      </Panel>

      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-5">
      {(played.length > 0 || upcoming.length > 0) && (
        <Panel pad={false}>
          <h3 className="m-0 font-bold" style={{ padding: "14px 16px", fontSize: 16 }}>{t("Matches")}</h3>
          {[...played, ...upcoming].map((m) => { const v = buildMatchView(d, m); return v ? <TeamMatchRow key={m.id} view={v} /> : null; })}
        </Panel>
      )}

      <Panel pad={false}>
        <h3 className="m-0 font-bold" style={{ padding: "14px 16px", fontSize: 16 }}>{t("Squad")}</h3>
        {squad.map((p) => (
          <Link key={p.id} to={`/player/${p.slug}`} className="flex items-center gap-3 px-4" style={{ minHeight: 48, borderTop: "1px solid var(--navy-line)", color: "var(--text)" }}>
            <span className="tnum w-6 text-center text-sm font-black" style={{ color: "var(--muted-on-navy)" }}>{p.shirtNumber}</span>
            <span className="flex-1 truncate font-semibold">{p.displayName}</span>
            <span className="text-xs" style={{ color: "var(--muted-on-navy)" }}>{p.position}</span>
          </Link>
        ))}
      </Panel>
      </div>

      <div className="grid place-items-center text-sm font-bold" style={{ minHeight: 96, border: "2px dashed var(--sky)", borderRadius: 20, color: "var(--sky)" }}>{t("MAIN SPONSOR")}</div>
    </>
  );
}

function Tile({ v, l }: { v: number | string; l: string }) {
  return <div className="rounded-[14px] py-2.5 text-center" style={{ background: "var(--raised)" }}><div className="tnum text-xl font-black">{v}</div><div className="text-[10px]" style={{ color: "var(--muted-on-navy)" }}>{l}</div></div>;
}

function TeamMatchRow({ view }: { view: MatchView }) {
  const { t } = useLang();
  const { match, home, away, score, statusLabel, isLive, showScore } = view;
  return (
    <Link to={`/match/${match.id}`} className="flex items-center gap-3" style={{ padding: "8px 14px", borderTop: "1px solid var(--navy-line)", color: "var(--text)", fontWeight: 600 }}>
      <span style={{ width: 58, flex: "none", fontSize: 13, fontWeight: 700 }}>{isLive ? <span style={{ background: "var(--live)", color: "var(--text)", borderRadius: 13, padding: "3px 8px", fontSize: 12 }}>{t("Live")}</span> : showScore ? "" : statusLabel}{isLive ? "" : showScore ? kickoffTime(match.kickoff) : ""}</span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2.5" style={{ minHeight: 32 }}><Kit team={home} size={24} /><span className="truncate">{home.name}</span>{showScore && score && <b className="ms-auto font-black" style={{ color: "var(--orange)" }}>{score.home}</b>}</span>
        <span className="flex items-center gap-2.5" style={{ minHeight: 32 }}><Kit team={away} size={24} /><span className="truncate">{away.name}</span>{showScore && score && <b className="ms-auto font-black" style={{ color: "var(--orange)" }}>{score.away}</b>}</span>
      </span>
    </Link>
  );
}
