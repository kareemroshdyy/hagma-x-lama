import { Link } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { Kit } from "@/components/site/Kit";
import { WebPage, Panel } from "@/components/site/web";
import { PageLoader } from "@/components/site/PageLoader";
import { playerStats, standings } from "@/lib/compute";
import { lineupIndex, playerById, teamById } from "@/lib/dataset";
import { allRated } from "@/lib/insights";
import { useLang } from "@/lib/i18n";
import type { Team } from "@/lib/types";

interface Row { playerId?: string; teamId: string; value: string; }

export default function Awards() {
  const { dataset: d } = useData();
  const { t } = useLang();
  if (!d) return <PageLoader />;

  const stats = playerStats(d.players, d.matches, d.events, lineupIndex(d));
  const lines = [...stats.values()];
  const byPlayer = (pid: string) => { const p = playerById(d, pid)!; return { playerId: pid, teamId: p.teamId }; };

  const boot: Row[] = lines.filter((l) => l.goals > 0).sort((a, b) => b.goals - a.goals || b.assists - a.assists).slice(0, 3)
    .map((l) => ({ ...byPlayer(l.playerId), value: `${l.goals}` }));
  const assist: Row[] = lines.filter((l) => l.assists > 0).sort((a, b) => b.assists - a.assists).slice(0, 3)
    .map((l) => ({ ...byPlayer(l.playerId), value: `${l.assists}` }));

  const rated = allRated(d);
  const gk: Row[] = rated.filter((r) => r.player.position === "GK").sort((a, b) => b.rating - a.rating).slice(0, 2)
    .map((r) => ({ playerId: r.player.id, teamId: r.player.teamId, value: r.rating.toFixed(1) }));
  const best: Row[] = [...rated].sort((a, b) => b.rating - a.rating).slice(0, 3)
    .map((r) => ({ playerId: r.player.id, teamId: r.player.teamId, value: r.rating.toFixed(1) }));

  const fairRows = [
    ...(d.teams.some((x) => x.group === "A") ? standings("A", d.teams, d.matches, d.events, d.tournament.rules) : []),
    ...(d.teams.some((x) => x.group === "B") ? standings("B", d.teams, d.matches, d.events, d.tournament.rules) : []),
  ].sort((a, b) => a.cardPoints - b.cardPoints).slice(0, 2);
  const fair: Row[] = fairRows.map((r) => ({ teamId: r.teamId, value: `${r.cardPoints} ${t("card points")}` }));

  return (
    <WebPage title="Awards race" wide>
      <div className="grid gap-4 lg:grid-cols-2">
        <AwardBlock d={d} title={t("Golden boot")} rows={boot} />
        <AwardBlock d={d} title={t("Top assister")} rows={assist} />
        <AwardBlock d={d} title={t("Best goalkeeper")} rows={gk} />
        <AwardBlock d={d} title={t("Best player")} rows={best} />
        <AwardBlock d={d} title={t("Fair play team")} rows={fair} />
      </div>
      <p className="m-0 text-[12px]" style={{ color: "var(--muted-on-navy)" }}>{t("Golden boot ties: most assists, then fewer matches. Fair play counts card points: yellow 1, red 3.")}</p>
    </WebPage>
  );
}

function AwardBlock({ d, title, rows }: { d: ReturnType<typeof useData>["dataset"]; title: string; rows: Row[] }) {
  if (!d || rows.length === 0) return null;
  return (
    <Panel pad={false}>
      <h2 className="m-0 px-4 pt-4 font-black" style={{ fontSize: 16 }}>{title}</h2>
      <div className="mt-2">
        {rows.map((r, i) => {
          const team = teamById(d, r.teamId) as Team;
          const p = r.playerId ? playerById(d, r.playerId) : null;
          const body = (
            <>
              <span className="tnum w-4 text-center text-xs font-black" style={{ color: i === 0 ? "var(--orange)" : "var(--muted-on-navy)" }}>{i + 1}</span>
              <Kit team={team} size={28} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{p ? p.displayName : team.name}</span>
                {p && <span className="block truncate text-xs" style={{ color: "var(--muted-on-navy)" }}>{team.name}</span>}
              </span>
              <b className="tnum text-base" style={{ color: "var(--orange)" }}>{r.value}</b>
            </>
          );
          return p
            ? <Link key={r.playerId} to={`/player/${p.slug}`} className="flex items-center gap-2.5 px-4" style={{ minHeight: 56, borderTop: "1px solid var(--navy-line)", color: "var(--text)" }}>{body}</Link>
            : <Link key={r.teamId} to={`/team/${team.slug}`} className="flex items-center gap-2.5 px-4" style={{ minHeight: 56, borderTop: "1px solid var(--navy-line)", color: "var(--text)" }}>{body}</Link>;
        })}
      </div>
    </Panel>
  );
}
