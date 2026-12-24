import { useState } from "react";
import { Link } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { WebPage, Panel } from "@/components/site/web";
import { PageLoader } from "@/components/site/PageLoader";
import { useApp } from "@/lib/appmode";
import { teamById, playerById } from "@/lib/dataset";
import { useLang } from "@/lib/i18n";

const SETTINGS = [
  { key: "goals", label: "Goals", hint: "Both teams", on: true },
  { key: "kickoff", label: "Kick-off", hint: "10 minutes before", on: true },
  { key: "lineup", label: "Lineup", hint: "When it is confirmed", on: true },
  { key: "fulltime", label: "Full time", hint: "Final score", on: false },
  { key: "potm", label: "Player of the match", hint: "When voting opens", on: true },
];

function isToday(iso: string) {
  return new Date(iso).toLocaleDateString("en-CA") === new Date().toLocaleDateString("en-CA");
}

export default function Alerts() {
  const { dataset: d } = useData();
  const { myTeam } = useApp();
  const { t } = useLang();
  const [on, setOn] = useState<Record<string, boolean>>(() => Object.fromEntries(SETTINGS.map((s) => [s.key, s.on])));
  if (!d) return <PageLoader />;

  const team = myTeam ? d.teams.find((x) => x.slug === myTeam) ?? null : null;
  const todays = d.matches.filter((m) => isToday(m.kickoff) && (m.status === "live" || m.status === "finished")
    && (!team || m.homeTeamId === team.id || m.awayTeamId === team.id));
  const feed = d.events
    .filter((e) => e.type === "goal" && !e.cancelled && todays.some((m) => m.id === e.matchId))
    .sort((a, b) => (b.minute ?? 0) - (a.minute ?? 0))
    .slice(0, 12);

  const scoreAt = (matchId: string, minute: number) => {
    const m = d.matches.find((x) => x.id === matchId)!;
    let h = 0, a = 0;
    for (const e of d.events) {
      if (e.matchId !== matchId || e.type !== "goal" || e.cancelled || (e.minute ?? 0) > minute) continue;
      if (e.teamId === m.homeTeamId) h++;
      else if (e.teamId === m.awayTeamId) a++;
    }
    return { m, h, a };
  };

  return (
    <WebPage title="Alerts">
      {feed.length > 0 && (
        <Panel pad={false}>
          <h3 className="m-0 font-bold" style={{ padding: "14px 16px 8px", fontSize: 16 }}>{t("Tonight")}</h3>
          {feed.map((e) => {
            const { m, h, a } = scoreAt(e.matchId, e.minute ?? 0);
            const home = teamById(d, m.homeTeamId)!, away = teamById(d, m.awayTeamId)!;
            const scorer = e.playerId ? playerById(d, e.playerId)?.displayName : "";
            return (
              <Link key={e.id} to={`/match/${m.id}`} className="block px-4 py-2.5" style={{ borderTop: "1px solid var(--navy-line)", color: "var(--text)" }}>
                <div className="text-sm font-bold"><span style={{ color: "var(--orange)" }}>{t("Goal!")}</span> {home.shortName} {h} - {a} {away.shortName}</div>
                <div className="text-xs" style={{ color: "var(--muted-on-navy)" }}>{scorer}{scorer && e.minute != null ? ", " : ""}{e.minute != null ? `${e.minute}'` : ""}</div>
              </Link>
            );
          })}
        </Panel>
      )}

      <Panel pad={false}>
        <h3 className="m-0 font-bold" style={{ padding: "14px 16px 8px", fontSize: 16 }}>{team ? `${team.name} ${t("alerts")}` : t("Alerts")}</h3>
        {SETTINGS.map((s) => (
          <div key={s.key} className="flex items-center gap-3 px-4" style={{ minHeight: 56, borderTop: "1px solid var(--navy-line)" }}>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold">{t(s.label)}</div>
              <div className="text-xs" style={{ color: "var(--muted-on-navy)" }}>{t(s.hint)}</div>
            </div>
            <button role="switch" aria-checked={on[s.key]} aria-label={t(s.label)} onClick={() => setOn((p) => ({ ...p, [s.key]: !p[s.key] }))}
              className="relative shrink-0" style={{ width: 46, height: 28, borderRadius: 14, background: on[s.key] ? "var(--orange)" : "var(--raised)", transition: "background .15s" }}>
              <span className="absolute top-[3px]" style={{ width: 22, height: 22, borderRadius: "50%", background: on[s.key] ? "var(--ink)" : "var(--muted-on-navy)", insetInlineStart: on[s.key] ? 21 : 3, transition: "inset-inline-start .15s" }} />
            </button>
          </div>
        ))}
      </Panel>

      {!team && <p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Pick your team to get its alerts.")} <Link to="/my-team" className="font-bold" style={{ color: "var(--orange)" }}>{t("My team")}</Link></p>}
      <p className="m-0 text-[12px]" style={{ color: "var(--muted-on-navy)" }}>{t("Install the app to get these as notifications.")}</p>
    </WebPage>
  );
}
