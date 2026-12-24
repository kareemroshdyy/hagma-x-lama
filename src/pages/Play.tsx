import { useState } from "react";
import { Link } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { TeamCrest } from "@/components/crest";
import { Jersey } from "@/components/site/Jersey";
import { VenueBanner } from "@/components/site/VenueBanner";
import { Card } from "@/components/ui";
import { PageLoader } from "@/components/site/PageLoader";
import { teamById } from "@/lib/dataset";
import { kickoffDay, kickoffTime } from "@/lib/format";
import { byKickoff } from "@/lib/views";

const POINTS = [
  { label: "Exact score", pts: "5" },
  { label: "Right winner & goal difference", pts: "3" },
  { label: "Right winner only", pts: "2" },
  { label: "Wrong result", pts: "0" },
];

export default function Play() {
  const { dataset: d } = useData();
  const [picks, setPicks] = useState<Record<string, [number, number]>>({});
  if (!d) return <PageLoader />;

  const open = d.matches.filter((m) => m.status === "scheduled").sort(byKickoff).slice(0, 6);
  const made = Object.keys(picks).length;
  const step = (id: string, side: 0 | 1, delta: number) =>
    setPicks((p) => {
      const cur = p[id] ?? [0, 0];
      const next: [number, number] = [...cur] as [number, number];
      next[side] = Math.max(0, Math.min(20, next[side] + delta));
      return { ...p, [id]: next };
    });

  return (
    <div className="space-y-5 py-2">
      <VenueBanner pattern="mustard">
        <p className="u-label text-[11px] text-brand-cream">Free to play · no stakes</p>
        <h1 className="display mt-1 text-3xl text-brand-paper sm:text-4xl">Play along</h1>
      </VenueBanner>

      <section>
        <h2 className="u-label px-1 pb-1.5 text-xs text-text-faint">Score predictions</h2>
        <div className="space-y-2.5">
          {open.length === 0 ? (
            <Card className="px-5 py-8 text-center text-sm text-text-faint">No open fixtures right now. Check back before the next round.</Card>
          ) : (
            open.map((m) => {
              const home = teamById(d, m.homeTeamId)!, away = teamById(d, m.awayTeamId)!;
              const [h, a] = picks[m.id] ?? [0, 0];
              return (
                <Card key={m.id} className="p-3">
                  <div className="u-label mb-2 flex items-center justify-between text-[10px] text-text-faint">
                    <span>{m.label}{m.group ? ` · Grp ${m.group}` : ""}</span>
                    <span>{kickoffDay(m.kickoff)} {kickoffTime(m.kickoff)}</span>
                  </div>
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                    <div className="flex items-center gap-2"><TeamCrest team={home} size={26} /><span className="truncate text-sm font-medium">{home.shortName}</span></div>
                    <div className="flex items-center gap-2">
                      <Stepper value={h} onUp={() => step(m.id, 0, 1)} onDown={() => step(m.id, 0, -1)} />
                      <span className="text-text-faint">:</span>
                      <Stepper value={a} onUp={() => step(m.id, 1, 1)} onDown={() => step(m.id, 1, -1)} />
                    </div>
                    <div className="flex items-center justify-end gap-2"><span className="truncate text-sm font-medium">{away.shortName}</span><TeamCrest team={away} size={26} /></div>
                  </div>
                </Card>
              );
            })
          )}
        </div>
        <div className="mt-3 rounded-[var(--radius)] border border-accent/30 bg-accent/10 p-3 text-center">
          <p className="text-sm font-medium">{made} prediction{made === 1 ? "" : "s"} ready</p>
          <p className="mt-0.5 text-xs text-text-muted">Sign in to save your picks and climb the leaderboard.</p>
          <Link to="/account" className="mt-2 inline-block rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-ink">Sign in to play</Link>
        </div>
      </section>

      {/* Fantasy teaser — kits */}
      <section>
        <h2 className="u-label px-1 pb-1.5 text-xs text-text-faint">Knockout fantasy</h2>
        <Card className="p-4">
          <p className="text-sm text-text-muted">Pick six players within a budget for the knockouts — jerseys shown by team. Opens before the first knockout match.</p>
          <div className="mt-3 flex flex-wrap gap-3">
            {d.teams.slice(0, 8).map((t) => (
              <div key={t.id} className="flex flex-col items-center gap-1">
                <Jersey primary={t.colors.primary} secondary={t.colors.secondary} size={44} />
                <span className="text-[10px] text-text-faint">{t.shortName}</span>
              </div>
            ))}
          </div>
        </Card>
      </section>

      <section>
        <h2 className="u-label px-1 pb-1.5 text-xs text-text-faint">How points work</h2>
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
    </div>
  );
}

function Stepper({ value, onUp, onDown }: { value: number; onUp: () => void; onDown: () => void }) {
  return (
    <div className="flex flex-col items-center">
      <button onClick={onUp} aria-label="Increase" className="flex h-6 w-9 items-center justify-center rounded-t-md bg-surface-2 text-text-muted hover:text-text">+</button>
      <span className="tnum flex h-8 w-9 items-center justify-center bg-bg-elevated text-lg font-bold">{value}</span>
      <button onClick={onDown} aria-label="Decrease" className="flex h-6 w-9 items-center justify-center rounded-b-md bg-surface-2 text-text-muted hover:text-text">−</button>
    </div>
  );
}
