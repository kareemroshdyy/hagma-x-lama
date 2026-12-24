import { useState } from "react";
import { Link } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { TeamCrest } from "@/components/crest";
import { FormDots } from "@/components/ui";
import { PageShell } from "@/components/site/PageShell";
import { PatternBand } from "@/components/site/PatternBand";
import { PageLoader } from "@/components/site/PageLoader";
import { standings } from "@/lib/compute";
import { teamById } from "@/lib/dataset";
import { useLang } from "@/lib/i18n";

type Status = "through" | "draw" | "win" | "out";
const META: Record<Status, { label: string; reason: string; color: string }> = {
  through: { label: "Through", reason: "Sure of a top-eight place.", color: "var(--win)" },
  draw: { label: "A draw will do", reason: "A win or a draw is enough.", color: "var(--mustard)" },
  win: { label: "Must win", reason: "Win, and hope a team above drops points.", color: "var(--orange)" },
  out: { label: "Out", reason: "Cannot reach the top eight.", color: "var(--loss)" },
};

export default function Scenarios() {
  const { dataset: d } = useData();
  const { t } = useLang();
  const [group, setGroup] = useState<"A" | "B">("A");
  if (!d) return <PageLoader />;
  const rules = d.tournament.rules;

  const rows = standings(group, d.teams, d.matches, d.events, rules);
  const qualifyCount = rows.filter((r) => r.qualifies).length || 8;

  // remaining scheduled matches per team in this group
  const remaining = new Map<string, number>();
  for (const r of rows) remaining.set(r.teamId, 0);
  for (const m of d.matches) {
    if (m.group !== group || m.status !== "scheduled") continue;
    for (const id of [m.homeTeamId, m.awayTeamId]) if (remaining.has(id)) remaining.set(id, (remaining.get(id) ?? 0) + 1);
  }
  const maxRemaining = Math.max(0, ...[...remaining.values()]);
  const lastRound = maxRemaining <= 1;

  const statusFor = (teamId: string, cur: number): Status => {
    const left = remaining.get(teamId) ?? 0;
    const best = cur + (left > 0 ? 3 : 0);
    const floor = cur;
    const draw = cur + (left > 0 ? 1 : 0);
    const rivals = rows.filter((r) => r.teamId !== teamId).map((r) => ({ cur: r.points, left: remaining.get(r.teamId) ?? 0 }));
    const canExceed = (threshold: number) => rivals.filter((r) => r.cur + (r.left > 0 ? 3 : 0) > threshold).length;
    const guaranteedAbove = rivals.filter((r) => r.cur > best).length;
    if (guaranteedAbove >= qualifyCount) return "out";
    if (canExceed(floor) < qualifyCount) return "through";
    if (canExceed(draw) < qualifyCount) return "draw";
    return "win";
  };

  const ord = (n: number) => `${n}${["th", "st", "nd", "rd"][(n % 100 >> 3 ^ 1) && n % 10] || "th"}`;

  return (
    <PageShell color="sky" titleBig title="What teams need" footer={<PatternBand pattern="sky" />}>
      <div className="flex gap-2" role="tablist" aria-label={t("Group")}>
        {(["A", "B"] as const).map((g) => {
          const on = g === group;
          return (
            <button key={g} role="tab" aria-selected={on} onClick={() => setGroup(g)}
              className={`flex-1 rounded-full border-[3px] py-2.5 text-sm font-black uppercase ${on ? "border-ink bg-orange text-ink" : "border-navy-line bg-transparent text-text-muted"}`}>
              {t("Group")} {g}
            </button>
          );
        })}
      </div>

      <p className="text-sm text-text-muted">
        {lastRound
          ? t("One match left. The top 8 go through.")
          : t("Scenarios appear before each group's last round. Here is where things stand.")}
      </p>

      <div className="flex flex-col gap-3">
        {rows.map((r) => {
          const team = teamById(d, r.teamId)!;
          const s = statusFor(r.teamId, r.points);
          const m = META[s];
          return (
            <div key={r.teamId} className="rounded-[24px] border-2 border-navy-line p-4">
              <div className="flex items-center gap-3">
                <TeamCrest team={team} size={34} />
                <Link to={`/team/${team.slug}`} className="font-bold">{team.name}</Link>
                <span className="text-xs text-text-muted">{ord(r.rank)}</span>
                <span className="ms-auto"><FormDots form={r.form.slice(-3)} /></span>
              </div>
              <div className="mt-2.5 font-black uppercase" style={{ fontSize: 22, lineHeight: 1.05, color: m.color }}>
                {t(m.label)}
              </div>
              <div className="text-sm text-text-muted">{t(m.reason)}</div>
            </div>
          );
        })}
      </div>

      <p className="text-[11px] text-text-muted">{t("Based on the current table — not a prediction.")}</p>
    </PageShell>
  );
}
