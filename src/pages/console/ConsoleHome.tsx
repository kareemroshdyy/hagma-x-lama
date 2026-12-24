import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Kit } from "@/components/site/Kit";
import { PageLoader } from "@/components/site/PageLoader";
import { useAuth } from "@/lib/auth";
import { isOrganizer } from "@/lib/roles";
import { fetchAssignedMatches } from "@/lib/console-queries";
import { kickoffDay, kickoffTime } from "@/lib/format";
import { useLang } from "@/lib/i18n";

type Row = Awaited<ReturnType<typeof fetchAssignedMatches>>[number];

export function ConsoleHome() {
  const { user } = useAuth();
  const { t } = useLang();
  const [rows, setRows] = useState<Row[] | null>(null);

  useEffect(() => {
    if (!user) return;
    fetchAssignedMatches(user.id, isOrganizer(user.role)).then(setRows);
  }, [user]);

  if (!rows) return <PageLoader />;
  const live = rows.filter((m) => m.match.status === "live");
  const upcoming = rows.filter((m) => m.match.status === "scheduled");
  const done = rows.filter((m) => ["finished", "walkover", "abandoned", "postponed"].includes(m.match.status));

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="m-0 text-2xl font-black">{t("My matches")}</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--muted-on-navy)" }}>
          {user && isOrganizer(user.role) ? t("Every match in the tournament.") : t("Only matches assigned to you.")}
        </p>
      </div>
      {rows.length === 0 && (
        <div className="rounded-[20px] px-5 py-10 text-center text-sm" style={{ background: "var(--panel)", color: "var(--muted-on-navy)" }}>{t("No matches assigned to you yet.")}</div>
      )}
      {live.length > 0 && <Section title={t("Live now")} items={live} />}
      {upcoming.length > 0 && <Section title={t("Tonight")} items={upcoming} />}
      {done.length > 0 && <Section title={t("Done")} items={done} dim />}
    </div>
  );
}

function Section({ title, items, dim }: { title: string; items: Row[]; dim?: boolean }) {
  const { t } = useLang();
  return (
    <section>
      <h2 className="mb-2 text-xs font-black uppercase tracking-wide" style={{ color: "var(--muted-on-navy)" }}>{title}</h2>
      <div className="flex flex-col gap-2.5">
        {items.map(({ match, home, away }) => {
          const live = match.status === "live";
          return (
            <Link key={match.id} to={`/console/match/${match.id}`} className="block rounded-[20px] p-4" style={{ background: "var(--panel)", opacity: dim ? 0.7 : 1 }}>
              <div className="mb-2.5 flex items-center justify-between text-[11px] font-bold" style={{ color: "var(--muted-on-navy)" }}>
                <span>{kickoffTime(match.kickoff)}{match.group ? ` · ${t("Group")} ${match.group}` : ""}</span>
                {live ? <span className="inline-flex items-center gap-1.5" style={{ color: "var(--orange)" }}><span style={{ width: 7, height: 7, borderRadius: "50%", background: "var(--live)" }} />{t("Live")}</span>
                  : <span>{kickoffDay(match.kickoff)}</span>}
              </div>
              <div className="flex items-center gap-2.5">
                <Kit team={home} size={26} /><span className="flex-1 truncate text-sm font-bold">{home.name}</span>
              </div>
              <div className="mt-1.5 flex items-center gap-2.5">
                <Kit team={away} size={26} /><span className="flex-1 truncate text-sm font-bold">{away.name}</span>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <StatusPill status={match.status} />
                {match.status === "scheduled" && <span className="text-xs font-bold" style={{ color: "var(--orange)" }}>{t("Check lineups")} →</span>}
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function StatusPill({ status }: { status: string }) {
  const { t } = useLang();
  const map: Record<string, { label: string; bg: string; fg: string }> = {
    scheduled: { label: t("Ready to start"), bg: "var(--orange)", fg: "var(--ink)" },
    live: { label: t("In progress"), bg: "var(--live)", fg: "var(--text)" },
    finished: { label: t("Submitted"), bg: "var(--raised)", fg: "var(--muted-on-navy)" },
    postponed: { label: t("Postponed"), bg: "var(--raised)", fg: "var(--muted-on-navy)" },
    abandoned: { label: t("Abandoned"), bg: "var(--raised)", fg: "var(--muted-on-navy)" },
    walkover: { label: t("Walkover"), bg: "var(--raised)", fg: "var(--muted-on-navy)" },
  };
  const s = map[status] ?? map.finished;
  return <span className="rounded-full px-3 py-1 text-[11px] font-black" style={{ background: s.bg, color: s.fg }}>{s.label}</span>;
}
