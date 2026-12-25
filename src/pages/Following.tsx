import { Link } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { Kit } from "@/components/site/Kit";
import { WebPage, Panel } from "@/components/site/web";
import { PageLoader } from "@/components/site/PageLoader";
import { useApp } from "@/lib/appmode";
import { teamBySlug, teamById, playerById } from "@/lib/dataset";
import { useLang } from "@/lib/i18n";

export default function Following() {
  const { dataset: d } = useData();
  const { myTeam, setMyTeam } = useApp();
  const { t } = useLang();
  if (!d) return <PageLoader />;

  const team = myTeam ? teamBySlug(d, myTeam) : null;

  // Latest events for the followed team, newest first.
  const feed = team
    ? d.events
        .filter((e) => !e.cancelled && (e.type === "goal" || e.type === "red_card") && d.matches.some((m) => m.id === e.matchId && (m.homeTeamId === team.id || m.awayTeamId === team.id)))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 8)
    : [];

  return (
    <WebPage title="Following">
      {!team ? (
        <Panel>
          <p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Follow a team to get its matches and alerts.")}</p>
          <Link to="/my-team" className="mt-3 inline-block rounded-full px-5 py-2.5 text-sm font-black" style={{ background: "var(--orange)", color: "var(--ink)" }}>{t("Pick a team")}</Link>
        </Panel>
      ) : (
        <>
          <Panel pad={false}>
            <h2 className="m-0 px-4 pt-4 font-black" style={{ fontSize: 16 }}>{t("Your teams")}</h2>
            <div className="mt-2 flex items-center gap-3 px-4" style={{ minHeight: 56, borderTop: "1px solid var(--navy-line)" }}>
              <Kit team={team} size={30} />
              <Link to={`/team/${team.slug}`} className="flex-1 truncate font-bold" style={{ color: "var(--text)" }}>{team.name}</Link>
              <button onClick={() => setMyTeam(null)} className="rounded-full px-3.5 py-1.5 text-xs font-bold" style={{ background: "var(--orange)", color: "var(--ink)" }}>{t("Following")}</button>
            </div>
            <Link to="/my-team" className="block px-4 py-3 text-sm font-bold" style={{ borderTop: "1px solid var(--navy-line)", color: "var(--orange)" }}>{t("Change team")} →</Link>
          </Panel>

          <Panel>
            <div className="flex items-center justify-between">
              <h2 className="m-0 font-black" style={{ fontSize: 16 }}>{t("Alerts")}</h2>
              <Link to="/alerts" className="text-sm font-bold" style={{ color: "var(--orange)" }}>{t("Manage your alerts")} →</Link>
            </div>
            <p className="m-0 mt-1 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Choose which alerts your team sends you.")}</p>
          </Panel>

          <Panel pad={false}>
            <h2 className="m-0 px-4 pt-4 font-black" style={{ fontSize: 16 }}>{t("Latest")}</h2>
            {feed.length === 0 ? (
              <p className="px-4 pb-4 pt-2 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Nothing yet. Updates about your team appear here.")}</p>
            ) : (
              <div className="mt-1">
                {feed.map((e) => {
                  const m = d.matches.find((x) => x.id === e.matchId)!;
                  const home = teamById(d, m.homeTeamId)!, away = teamById(d, m.awayTeamId)!;
                  const who = e.playerId ? playerById(d, e.playerId)?.displayName : "";
                  return (
                    <Link key={e.id} to={`/match/${m.id}`} className="block px-4 py-2.5" style={{ borderTop: "1px solid var(--navy-line)", color: "var(--text)" }}>
                      <span className="text-sm font-semibold">{e.type === "goal" ? <span style={{ color: "var(--orange)" }}>{t("Goal")}</span> : <span style={{ color: "var(--live)" }}>{t("Red card")}</span>}, {home.shortName} v {away.shortName}</span>
                      <span className="block text-xs" style={{ color: "var(--muted-on-navy)" }}>{who}{who && e.minute != null ? ", " : ""}{e.minute != null ? `${t("minute")} ${e.minute}` : ""}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </Panel>
        </>
      )}
    </WebPage>
  );
}
