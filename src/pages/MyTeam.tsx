import { useState } from "react";
import { useData } from "@/components/DataProvider";
import { Kit } from "@/components/site/Kit";
import { WebPage } from "@/components/site/web";
import { PageLoader } from "@/components/site/PageLoader";
import { TeamView } from "@/pages/Team";
import { useApp } from "@/lib/appmode";
import { teamBySlug } from "@/lib/dataset";
import { useLang } from "@/lib/i18n";

export default function MyTeam() {
  const { dataset: d } = useData();
  const { myTeam, setMyTeam } = useApp();
  const { t } = useLang();
  const [changing, setChanging] = useState(false);
  if (!d) return <PageLoader />;

  const team = myTeam ? teamBySlug(d, myTeam) : null;

  if (!team || changing) {
    const teams = [...d.teams].sort((a, b) => a.name.localeCompare(b.name));
    return (
      <WebPage title="My team">
        <p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Pick a team to follow. Its matches come first, and it sends your alerts.")}</p>
        <div className="grid grid-cols-2 gap-2.5">
          {teams.map((tm) => (
            <button key={tm.id} onClick={() => { setMyTeam(tm.slug); setChanging(false); }} className="flex items-center gap-2.5 rounded-[16px] p-3 text-start"
              style={{ background: tm.slug === myTeam ? "var(--orange)" : "var(--panel)", color: tm.slug === myTeam ? "var(--ink)" : "var(--text)" }}>
              <Kit team={tm} size={28} /><span className="truncate text-sm font-bold">{tm.name}</span>
            </button>
          ))}
        </div>
        {changing && <button onClick={() => setChanging(false)} className="text-sm font-bold" style={{ color: "var(--muted-on-navy)" }}>{t("Cancel")}</button>}
      </WebPage>
    );
  }

  return (
    <WebPage>
      <TeamView d={d} team={team}
        headerActions={<button onClick={() => setChanging(true)} className="rounded-full px-4 py-2 text-sm font-bold" style={{ background: "var(--raised)", color: "var(--text)" }}>{t("Change")}</button>} />
    </WebPage>
  );
}
