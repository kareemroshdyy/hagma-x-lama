import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { WebPage, Panel } from "@/components/site/web";
import { useAuth } from "@/lib/auth";
import { useLang } from "@/lib/i18n";
import { fetchLeaderboard, type LeaderRow } from "@/lib/fan-queries";

export default function Leaderboard() {
  const { user } = useAuth();
  const { t } = useLang();
  const [rows, setRows] = useState<LeaderRow[] | null>(null);

  useEffect(() => { fetchLeaderboard().then(setRows); }, []);

  return (
    <WebPage title="Leaderboard" subtitle={t("Points from score predictions across the tournament.")}>
      {rows === null ? (
        <Panel><p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Loading…")}</p></Panel>
      ) : rows.length === 0 ? (
        <Panel>
          <p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("No scores yet. Predictions are scored once matches finish.")}</p>
          <Link to="/play" className="mt-3 inline-block rounded-full px-5 py-2.5 text-sm font-black" style={{ background: "var(--orange)", color: "var(--ink)" }}>{t("Make a prediction")}</Link>
        </Panel>
      ) : (
        <Panel pad={false}>
          <div className="grid px-4 py-2.5 text-[11px] font-black uppercase tracking-wide" style={{ gridTemplateColumns: "28px 1fr auto auto", gap: 12, color: "var(--muted-on-navy)" }}>
            <span>#</span><span>{t("Fan")}</span><span className="text-center">{t("Exact")}</span><span className="text-end">{t("Points")}</span>
          </div>
          {rows.map((r, i) => {
            const me = user?.id === r.userId;
            return (
              <div key={r.userId} className="grid items-center px-4 py-2.5 text-sm" style={{ gridTemplateColumns: "28px 1fr auto auto", gap: 12, borderTop: "1px solid var(--navy-line)", background: me ? "rgba(245,156,36,.08)" : undefined }}>
                <span className="tnum font-black" style={{ color: i < 3 ? "var(--orange)" : "var(--muted-on-navy)" }}>{i + 1}</span>
                <span className="truncate font-semibold">{r.name}{me && <span style={{ color: "var(--muted-on-navy)" }}> · {t("you")}</span>}</span>
                <span className="tnum text-center" style={{ color: "var(--muted-on-navy)" }}>{r.exacts}</span>
                <span className="tnum text-end text-base font-black">{r.points}</span>
              </div>
            );
          })}
        </Panel>
      )}
    </WebPage>
  );
}
