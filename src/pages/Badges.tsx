import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { WebPage, Panel } from "@/components/site/web";
import { useAuth } from "@/lib/auth";
import { useLang } from "@/lib/i18n";
import { fetchMyPredictions, type PredictionRow } from "@/lib/fan-queries";
import { loadFan } from "@/lib/fan-games";

const COLORS = ["var(--mustard)", "var(--orange)", "var(--live)", "var(--win)"];

export default function Badges() {
  const { user } = useAuth();
  const { t } = useLang();
  const [preds, setPreds] = useState<PredictionRow[]>([]);
  useEffect(() => { if (user) fetchMyPredictions(user.id).then((p) => setPreds(Object.values(p))); }, [user]);

  const fan = loadFan();
  const settled = preds.filter((p) => p.points != null);
  const fives = settled.filter((p) => p.points === 5).length;
  const correct = settled.filter((p) => (p.points ?? 0) > 0).length;

  const badges: { label: string; earned: boolean }[] = [
    { label: "First pick", earned: preds.length > 0 },
    { label: "Exact score", earned: fives >= 1 },
    { label: "Three exact in a row", earned: fives >= 3 },
    { label: "Banker pays off", earned: settled.filter((p) => (p.points ?? 0) >= 3).length >= 2 },
    { label: "League founder", earned: fan.leagues.some((l) => l.founder) },
    { label: "Every match predicted", earned: preds.length >= 12 },
    { label: "Upset caller", earned: correct >= 1 },
    { label: "Perfect round", earned: false },
    { label: "Champion called", earned: Object.keys(fan.bracket).length >= 1 },
  ];
  const earnedCount = badges.filter((b) => b.earned).length;

  return (
    <WebPage title="Badges" subtitle={`${earnedCount} ${t("of")} ${badges.length} ${t("earned")}`}>
      <div className="mx-auto flex w-full max-w-[720px] flex-col gap-5">
        <Link to="/play" className="inline-block text-sm font-bold" style={{ color: "var(--orange)" }}>← {t("Play")}</Link>

        <div className="rounded-[24px] p-6" style={{ background: "var(--brick)", color: "var(--text)" }}>
          <div className="font-semibold">{t("Your streak")}</div>
          <div className="font-black" style={{ fontSize: 30, lineHeight: "40px" }}>{correct} {t("right results so far")}</div>
        </div>

        <Panel>
          <div className="grid grid-cols-3 gap-x-4 gap-y-6">
            {badges.map((b, i) => (
              <div key={b.label} className="flex flex-col items-center gap-1.5 text-center">
                <span aria-hidden style={{ width: 14, height: 14, background: "var(--sky)", clipPath: "polygon(25% 0, 75% 0, 100% 100%, 0 100%)" }} />
                <span aria-hidden style={{ width: 64, height: 64, marginTop: -8, borderRadius: "50%", background: b.earned ? COLORS[i % COLORS.length] : "transparent", border: b.earned ? "none" : "3px solid var(--sky)" }} />
                <b className="text-sm leading-tight">{t(b.label)}</b>
                <span className="text-sm" style={{ color: "var(--muted-on-navy)" }}>{b.earned ? t("Earned") : t("Not yet")}</span>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </WebPage>
  );
}
