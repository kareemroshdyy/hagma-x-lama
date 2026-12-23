import { Card } from "@/components/ui";
import { Predictor, type PredictFixture } from "@/components/predictor";
import { getDataset, teamById } from "@/lib/data";
import { kickoffDay, kickoffTime } from "@/lib/format";
import { byKickoff } from "@/lib/views";

export const dynamic = "force-dynamic";

const POINTS = [
  { label: "Exact score", pts: "5" },
  { label: "Right winner & goal difference", pts: "3" },
  { label: "Right winner only", pts: "2" },
  { label: "Wrong result", pts: "0" },
];

export default async function PlayPage() {
  const d = await getDataset();

  // Open fixtures: not yet kicked off. Predictions lock at kick-off.
  const open = d.matches
    .filter((m) => m.status === "scheduled")
    .sort(byKickoff)
    .slice(0, 6);

  const fixtures: PredictFixture[] = open.map((m) => ({
    id: m.id,
    label: m.label,
    group: m.group,
    kickoffLabel: `${kickoffDay(m.kickoff)} ${kickoffTime(m.kickoff)}`,
    home: teamById(d, m.homeTeamId)!,
    away: teamById(d, m.awayTeamId)!,
  }));

  return (
    <div className="space-y-4">
      <div className="px-1 pt-1">
        <h1 className="text-xl font-bold">Play</h1>
        <p className="mt-1 text-sm text-text-muted">
          Predict the scores and climb the leaderboard. Free to play — no money,
          no stakes.
        </p>
      </div>

      <section>
        <h2 className="px-1 pb-1.5 text-xs font-semibold uppercase tracking-wide text-text-faint">
          Score predictions
        </h2>
        <Predictor fixtures={fixtures} />
      </section>

      <section>
        <h2 className="px-1 pb-1.5 text-xs font-semibold uppercase tracking-wide text-text-faint">
          How points work
        </h2>
        <Card className="overflow-hidden">
          <table className="w-full text-sm">
            <tbody>
              {POINTS.map((p) => (
                <tr key={p.label} className="border-b border-border last:border-0">
                  <td className="px-3 py-2.5 text-text-muted">{p.label}</td>
                  <td className="px-3 py-2.5 text-right text-lg font-bold tnum">
                    {p.pts}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <p className="px-1 pt-2 text-xs text-text-faint">
          Pick one banker each round to double its points. Predictions lock at
          kick-off and stay hidden from other fans until then.
        </p>
      </section>
    </div>
  );
}
