import { Link, useParams } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { TeamCrest } from "@/components/crest";
import { MatchCard } from "@/components/site/MatchCard";
import { PageShell } from "@/components/site/PageShell";
import { PatternBand } from "@/components/site/PatternBand";
import { PageLoader } from "@/components/site/PageLoader";
import { Placeholder } from "@/components/site/Placeholder";
import { EmptyState } from "@/components/ui";
import { matchScore, standings } from "@/lib/compute";
import { teamBySlug } from "@/lib/dataset";
import { buildMatchViews, byKickoff } from "@/lib/views";
import { useLang } from "@/lib/i18n";

export default function Team() {
  const { slug = "" } = useParams();
  const { dataset: d } = useData();
  const { t } = useLang();
  if (!d) return <PageLoader />;
  const team = teamBySlug(d, slug);
  if (!team) return <Placeholder title="Team not found" />;
  const rules = d.tournament.rules;

  const squad = d.players.filter((p) => p.teamId === team.id).sort((a, b) => (a.shirtNumber ?? 99) - (b.shirtNumber ?? 99));
  const fixtures = d.matches.filter((m) => m.homeTeamId === team.id || m.awayTeamId === team.id).sort(byKickoff);
  const upcoming = fixtures.filter((m) => m.status === "scheduled");
  const played = fixtures.filter((m) => m.status === "finished" || m.status === "live");
  const row = team.group ? standings(team.group, d.teams, d.matches, d.events, rules).find((r) => r.teamId === team.id) : undefined;

  let cleanSheets = 0;
  for (const m of played) {
    if (m.status !== "finished") continue;
    const s = matchScore(m, d.events, rules);
    const conceded = m.homeTeamId === team.id ? s.away : s.home;
    if (conceded === 0) cleanSheets++;
  }

  const ink = readableOn(team.colors.primary);
  const eyebrow = `${team.group ? `${t("Group")} ${team.group}` : t("Knockouts")}${row ? ` · #${row.rank}` : ""}`;

  return (
    <PageShell
      width="reading"
      coverColor={team.colors.primary}
      coverInk={ink}
      footer={<PatternBand pattern="navy" />}
      cover={
        <div style={{ padding: "8px 0 34px" }}>
          <div className="flex items-center gap-3">
            <TeamCrest team={team} size={54} />
            <div className="u-label" style={{ fontSize: 13, opacity: 0.9 }}>{eyebrow}</div>
            <Link to="/account" className="ms-auto rounded-full border-[3px] border-ink bg-paper px-4 py-2 text-sm font-black text-ink">
              {t("Follow")}
            </Link>
          </div>
          <h1 className="display" style={{ margin: "10px 0 0", textTransform: "uppercase", fontSize: "clamp(34px, 12vw, 60px)", lineHeight: 0.95 }}>
            {team.name}
          </h1>
        </div>
      }
    >
      {/* Stat tiles */}
      <div className="grid grid-cols-4 gap-2">
        <StatTile value={row?.won ?? 0} label={t("Wins")} />
        <StatTile value={row?.goalsFor ?? 0} label={t("Goals")} />
        <StatTile value={row?.goalsAgainst ?? 0} label={t("Against")} />
        <StatTile value={cleanSheets} label={t("Clean sheet")} />
      </div>

      {upcoming.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="hx-h">{t("Next")}</h2>
          {buildMatchViews(d, upcoming).map((v) => <MatchCard key={v.match.id} view={v} />)}
        </section>
      )}

      {played.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="hx-h">{t("Played")}</h2>
          {buildMatchViews(d, played).map((v) => <MatchCard key={v.match.id} view={v} />)}
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="hx-h">{t("Squad")}</h2>
        {squad.length === 0 ? (
          <EmptyState title="Squad not announced yet" />
        ) : (
          <div className="overflow-hidden rounded-[24px] border-2 border-navy-line">
            {squad.map((p, i) => (
              <Link key={p.id} to={`/player/${p.slug}`}
                className={`flex items-center gap-3 px-3.5 py-2.5 hover:bg-surface-2/60 ${i ? "border-t-2 border-navy-line" : ""}`}>
                <span className="tnum grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-navy-line text-sm font-black">
                  {p.shirtNumber}
                </span>
                <span className="flex-1 truncate text-sm font-bold">{p.displayName}</span>
                <span className="text-xs text-text-muted">{p.position}</span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </PageShell>
  );
}

function StatTile({ value, label }: { value: number | string; label: string }) {
  return (
    <div className="rounded-[18px] border-2 border-navy-line px-1 py-3 text-center">
      <div className="tnum text-2xl font-black">{value}</div>
      <div className="u-label mt-0.5 text-[10px] text-text-muted">{label}</div>
    </div>
  );
}

/** Pick ink or paper text for a solid background by luminance. */
function readableOn(hex: string): string {
  const h = hex.replace("#", "");
  if (h.length < 6) return "#fffef2";
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6 ? "#1c3447" : "#fffef2";
}
