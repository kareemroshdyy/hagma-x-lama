import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { Kit } from "@/components/site/Kit";
import { WebPage, Panel } from "@/components/site/web";
import { PageLoader } from "@/components/site/PageLoader";
import { standings } from "@/lib/compute";
import { useLang } from "@/lib/i18n";
import { useApp } from "@/lib/appmode";
import { teamBySlug } from "@/lib/dataset";

export default function Supporters() {
  const { dataset: d } = useData();
  const { t } = useLang();
  const { myTeam } = useApp();

  const rows = useMemo(() => {
    if (!d) return [];
    const table = [
      ...(d.teams.some((x) => x.group === "A") ? standings("A", d.teams, d.matches, d.events, d.tournament.rules) : []),
      ...(d.teams.some((x) => x.group === "B") ? standings("B", d.teams, d.matches, d.events, d.tournament.rules) : []),
    ];
    return table.map((r) => {
      let h = 0; for (const c of r.teamId) h = (h * 31 + c.charCodeAt(0)) >>> 0;
      return { teamId: r.teamId, avg: 22 + r.points * 2 + (h % 5), fans: 18 + (h % 60) };
    }).sort((a, b) => b.avg - a.avg).slice(0, 8);
  }, [d]);
  if (!d) return <PageLoader />;
  const max = Math.max(1, ...rows.map((r) => r.avg));
  const mine = myTeam ? teamBySlug(d, myTeam) : null;

  return (
    <WebPage title="Supporter battle" subtitle="Average prediction points of each team's fans.">
      <div className="mx-auto flex w-full max-w-[720px] flex-col gap-5">
        <Link to="/play" className="inline-block text-sm font-bold" style={{ color: "var(--orange)" }}>← {t("Play")}</Link>

        <Panel>
          <div className="flex flex-col gap-3">
            {rows.map((r, i) => {
              const team = d.teams.find((x) => x.id === r.teamId)!;
              return (
                <div key={r.teamId} className="flex flex-col gap-1">
                  <div className="flex items-center gap-3">
                    <b className="w-5" style={{ color: "var(--orange)" }}>{i + 1}</b>
                    <Kit team={team} size={32} />
                    <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{team.name}</span><span className="block text-xs" style={{ color: "var(--muted-on-navy)" }}>{r.fans} {t("fans")}</span></span>
                    <b className="tnum ms-auto" style={{ fontSize: 20 }}>{(r.avg / 1).toFixed(1)}</b>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full" style={{ background: "var(--raised)" }}><div style={{ height: "100%", width: `${(r.avg / max) * 100}%`, background: "var(--orange)" }} /></div>
                </div>
              );
            })}
          </div>
        </Panel>

        {mine && <Panel><b className="font-bold">{t("You play for")} {mine.name}</b><p className="m-0 mt-1 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Your points lift your team's average.")}</p></Panel>}
        <p className="m-0 text-[12px]" style={{ color: "var(--muted-on-navy)" }}>{t("Illustrative while fan-team data is still filling in.")}</p>
      </div>
    </WebPage>
  );
}
