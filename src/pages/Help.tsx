import { Link } from "react-router-dom";
import { WebPage, Panel } from "@/components/site/web";
import { useLang } from "@/lib/i18n";

export default function Help() {
  const { t } = useLang();
  const links = [
    { to: "/play", label: "How points work" },
    { to: "/rating-rules", label: "How ratings work" },
    { to: "/rules", label: "Game rules" },
    { to: "/privacy", label: "Privacy" },
  ];
  return (
    <WebPage title="Help">
      <Panel>
        <h2 className="m-0 mb-1 font-black" style={{ fontSize: 16 }}>{t("Scores look stale?")}</h2>
        <p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("New scores appear on their own as referees record them. If something looks stuck, reload the page.")}</p>
        <button onClick={() => window.location.reload()} className="mt-3 rounded-full px-5 py-2.5 text-sm font-black" style={{ background: "var(--orange)", color: "var(--ink)" }}>{t("Reload")}</button>
      </Panel>

      <Panel pad={false}>
        <h2 className="m-0 px-4 pt-4 font-black" style={{ fontSize: 16 }}>{t("How it works")}</h2>
        <div className="mt-2">
          {links.map((l) => (
            <Link key={l.to} to={l.to} className="flex items-center gap-3 px-4" style={{ minHeight: 50, borderTop: "1px solid var(--navy-line)", color: "var(--text)" }}>
              <span className="flex-1 font-semibold">{t(l.label)}</span>
              <span style={{ color: "var(--muted-on-navy)" }}>›</span>
            </Link>
          ))}
        </div>
      </Panel>

      <Panel>
        <h2 className="m-0 mb-1 font-black" style={{ fontSize: 16 }}>{t("Still need a hand?")}</h2>
        <p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Message the organizers on Instagram")} <a href="https://instagram.com/hagmaxlama" target="_blank" rel="noreferrer" className="font-bold" style={{ color: "var(--orange)" }}>@hagmaxlama</a>.</p>
      </Panel>
    </WebPage>
  );
}
