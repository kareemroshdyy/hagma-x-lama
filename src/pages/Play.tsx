import { useData } from "@/components/DataProvider";
import { TeamCrest } from "@/components/crest";
import { Jersey } from "@/components/site/Jersey";
import { PageShell } from "@/components/site/PageShell";
import { Card } from "@/components/ui";
import { PageLoader } from "@/components/site/PageLoader";
import { teamById } from "@/lib/dataset";
import { kickoffDay, kickoffTime } from "@/lib/format";
import { byKickoff } from "@/lib/views";
import { useLang } from "@/lib/i18n";

const POINTS = [
  { label: "Exact score", pts: "5" },
  { label: "Right winner & goal difference", pts: "3" },
  { label: "Right winner only", pts: "2" },
  { label: "Wrong result", pts: "0" },
];

export default function Play() {
  const { dataset: d } = useData();
  const { t } = useLang();
  if (!d) return <PageLoader />;

  const open = d.matches.filter((m) => m.status === "scheduled").sort(byKickoff).slice(0, 4);

  return (
    <PageShell color="orange" width="reading" title="Play" eyebrow="Free to play · no stakes">
      <section>
        <div className="mb-3 flex items-center gap-2">
          <h2 className="hx-h">{t("Score predictions")}</h2>
          <SoonPill />
        </div>

        <div className="hx-panel hx-panel-mustard" style={{ marginBottom: 14 }}>
          <div style={{ font: "900 24px/28px var(--font-sans)", color: "var(--brick)" }}>{t("Call the score, soon.")}</div>
          <p style={{ fontWeight: 600, marginTop: 4 }}>
            {t("Predict every scoreline and climb the fan leaderboard. Predictions open this Ramadan — here's a peek at the fixtures.")}
          </p>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {open.length === 0 ? (
            <Card className="px-5 py-8 text-center text-sm text-text-muted sm:col-span-2">
              No open fixtures right now. Check back before the next round.
            </Card>
          ) : (
            open.map((m) => {
              const home = teamById(d, m.homeTeamId)!;
              const away = teamById(d, m.awayTeamId)!;
              return (
                <Card key={m.id} className="p-3">
                  <div className="u-label mb-2 flex items-center justify-between text-[10px] text-text-muted">
                    <span>{m.label}{m.group ? ` · Grp ${m.group}` : ""}</span>
                    <span>{kickoffDay(m.kickoff)} {kickoffTime(m.kickoff)}</span>
                  </div>
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                    <div className="flex items-center gap-2"><TeamCrest team={home} size={26} /><span className="truncate text-sm font-bold">{home.shortName}</span></div>
                    <span className="text-xs font-bold text-text-faint">vs</span>
                    <div className="flex items-center justify-end gap-2"><span className="truncate text-sm font-bold">{away.shortName}</span><TeamCrest team={away} size={26} /></div>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </section>

      {/* Fantasy teaser — kits */}
      <section>
        <div className="mb-3 flex items-center gap-2">
          <h2 className="hx-h">{t("Knockout fantasy")}</h2>
          <SoonPill />
        </div>
        <Card className="p-4">
          <p className="text-sm text-text-muted">Pick six players within a budget for the knockouts — jerseys shown by team. Opens before the first knockout match.</p>
          <div className="mt-3 flex flex-wrap gap-3">
            {d.teams.slice(0, 8).map((t) => (
              <div key={t.id} className="flex flex-col items-center gap-1">
                <Jersey primary={t.colors.primary} secondary={t.colors.secondary} size={44} />
                <span className="text-[10px] text-text-muted">{t.shortName}</span>
              </div>
            ))}
          </div>
        </Card>
      </section>

      <section>
        <h2 className="hx-h mb-3">{t("How points will work")}</h2>
        <Card className="overflow-hidden">
          <table className="w-full text-sm">
            <tbody>
              {POINTS.map((p) => (
                <tr key={p.label} className="border-b border-border last:border-0">
                  <td className="px-3 py-2.5 text-text-muted">{p.label}</td>
                  <td className="tnum px-3 py-2.5 text-right text-lg font-bold">{p.pts}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </section>
    </PageShell>
  );
}

function SoonPill() {
  const { t } = useLang();
  return (
    <span className="rounded-full px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wide"
      style={{ background: "var(--mustard)", color: "var(--ink)", border: "2px solid var(--ink)" }}>
      {t("Coming soon")}
    </span>
  );
}
