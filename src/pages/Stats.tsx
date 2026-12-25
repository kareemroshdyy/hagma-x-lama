import { Link } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { Kit } from "@/components/site/Kit";
import { WebPage, Panel, PanelHead } from "@/components/site/web";
import { PageLoader } from "@/components/site/PageLoader";
import { EmptyState } from "@/components/ui";
import { playerStats, type PlayerStatLine } from "@/lib/compute";
import { lineupIndex, playerById, teamById, type Dataset } from "@/lib/dataset";
import { useLang } from "@/lib/i18n";

export default function Stats() {
  const { dataset: d } = useData();
  if (!d) return <PageLoader />;

  const stats = playerStats(d.players, d.matches, d.events, lineupIndex(d));
  const lines = [...stats.values()];
  const anyPlayed = d.matches.some((m) => m.status === "finished" || m.status === "live");
  const rank = (get: (s: PlayerStatLine) => number, n = 5) =>
    lines.map((s) => ({ s, v: get(s) })).filter((r) => r.v > 0).sort((a, b) => b.v - a.v || b.s.goals - a.s.goals).slice(0, n);

  const goals = rank((s) => s.goals);
  const star = goals[0];

  if (!anyPlayed || goals.length === 0) {
    return (
      <WebPage title="Player stats">
        <EmptyState title="Rankings start after kick-off" hint="As soon as matches are played, the leaders appear here." />
      </WebPage>
    );
  }

  return (
    <WebPage title="Player stats" subtitle="Updated live.">
      <InsightLinks />
      {star && <MostGoals d={d} line={star.s} value={star.v} />}
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-5">
        <RankPanel d={d} title="Goals" rows={goals} />
        <RankPanel d={d} title="Assists" rows={rank((s) => s.assists)} />
        <RankPanel d={d} title="Goals + assists" rows={rank((s) => s.goalsPlusAssists)} />
        <RankPanel d={d} title="Clean sheets" rows={rank((s) => s.cleanSheets)} />
        <CardsPanel d={d} lines={lines} />
      </div>
    </WebPage>
  );
}

function InsightLinks() {
  const { t } = useLang();
  const links = [
    { to: "/awards", label: "Awards race" },
    { to: "/team-of-the-round", label: "Team of the round" },
    { to: "/insights", label: "Insights" },
    { to: "/compare", label: "Compare" },
    { to: "/rating-rules", label: "How ratings work" },
  ];
  return (
    <div className="flex flex-wrap gap-2">
      {links.map((l) => (
        <Link key={l.to} to={l.to} className="rounded-full px-3.5 py-1.5 text-xs font-bold" style={{ background: "var(--raised)", color: "var(--text)" }}>{t(l.label)}</Link>
      ))}
    </div>
  );
}

function MostGoals({ d, line, value }: { d: Dataset; line: PlayerStatLine; value: number }) {
  const { t } = useLang();
  const p = playerById(d, line.playerId)!;
  const team = teamById(d, p.teamId)!;
  return (
    <Link to={`/player/${p.slug}`}>
      <Panel>
        <PanelHead title="Most goals" />
        <div className="flex items-center gap-3">
          <span className="grid place-items-center" style={{ width: 64, height: 64, borderRadius: "50%", background: "var(--paper)", flex: "none" }}>
            <Kit team={team} size={46} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-lg font-black" style={{ color: "var(--text)" }}>{p.displayName}</div>
            <div className="text-sm" style={{ color: "var(--muted-on-navy)" }}>{team.name}{p.shirtNumber ? `, ${t("number")} ${p.shirtNumber}` : ""}</div>
          </div>
          <div className="text-center">
            <div className="font-black" style={{ fontSize: 40, lineHeight: 1, color: "var(--orange)" }}>{value}</div>
            <div className="text-[11px]" style={{ color: "var(--muted-on-navy)" }}>{t("Goals")}</div>
          </div>
        </div>
      </Panel>
    </Link>
  );
}

function RankPanel({ d, title, rows }: { d: Dataset; title: string; rows: { s: PlayerStatLine; v: number }[] }) {
  if (rows.length === 0) return null;
  return (
    <Panel pad={false}>
      <h3 className="m-0 font-bold" style={{ padding: "14px 16px 10px", fontSize: 16 }}><Title title={title} /></h3>
      {rows.map((r, i) => {
        const p = playerById(d, r.s.playerId)!;
        const team = teamById(d, p.teamId)!;
        return (
          <Link key={r.s.playerId} to={`/player/${p.slug}`} className="flex items-center gap-2.5 px-4" style={{ minHeight: 48, borderTop: "1px solid var(--navy-line)", color: "var(--text)" }}>
            <span className="tnum w-4 text-center text-xs font-bold" style={{ color: "var(--muted-on-navy)" }}>{i + 1}</span>
            <Kit team={team} size={26} />
            <span className="min-w-0 flex-1 truncate font-semibold">{p.displayName}
              <span className="text-[13px] font-normal" style={{ color: "var(--muted-on-navy)" }}> · {team.shortName}</span>
            </span>
            <b className="text-lg font-black">{r.v}</b>
          </Link>
        );
      })}
    </Panel>
  );
}

function CardsPanel({ d, lines }: { d: Dataset; lines: PlayerStatLine[] }) {
  const { t } = useLang();
  const carded = lines.filter((s) => s.yellowCards + s.redCards > 0)
    .sort((a, b) => (b.redCards * 2 + b.yellowCards) - (a.redCards * 2 + a.yellowCards)).slice(0, 6);
  if (carded.length === 0) return null;
  return (
    <Panel pad={false}>
      <h3 className="m-0 font-bold" style={{ padding: "14px 16px 10px", fontSize: 16 }}>{t("Cards")}</h3>
      {carded.map((s) => {
        const p = playerById(d, s.playerId)!;
        const team = teamById(d, p.teamId)!;
        return (
          <Link key={s.playerId} to={`/player/${p.slug}`} className="flex items-center gap-2.5 px-4" style={{ minHeight: 48, borderTop: "1px solid var(--navy-line)", color: "var(--text)" }}>
            <Kit team={team} size={26} />
            <span className="min-w-0 flex-1 truncate font-semibold">{p.displayName}
              <span className="text-[13px] font-normal" style={{ color: "var(--muted-on-navy)" }}> · {team.shortName}</span>
            </span>
            <span className="flex items-center gap-1.5 text-xs" style={{ color: "var(--muted-on-navy)" }}>
              {s.redCards > 0 && <span className="inline-block" style={{ width: 11, height: 15, borderRadius: 2, background: "var(--loss)" }} />}
              {s.yellowCards > 0 && <span className="inline-block" style={{ width: 11, height: 15, borderRadius: 2, background: "var(--draw)" }} />}
            </span>
          </Link>
        );
      })}
    </Panel>
  );
}

function Title({ title }: { title: string }) {
  const { t } = useLang();
  return <>{t(title)}</>;
}
