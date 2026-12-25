import { Link, useParams } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { Kit } from "@/components/site/Kit";
import { WebPage } from "@/components/site/web";
import { PageLoader } from "@/components/site/PageLoader";
import { Placeholder } from "@/components/site/Placeholder";
import { articleBySlug, playerById, teamById, type Dataset } from "@/lib/dataset";
import { matchScore } from "@/lib/compute";
import { relativeTime, kickoffDay, kickoffTime } from "@/lib/format";
import { asset } from "@/lib/asset";
import { useLang } from "@/lib/i18n";
import type { Match } from "@/lib/types";

export default function Article() {
  const { slug = "" } = useParams();
  const { dataset: d } = useData();
  const { t } = useLang();
  if (!d) return <PageLoader />;
  const article = articleBySlug(d, slug);
  if (!article) return <Placeholder title="Article not found" />;

  const teams = article.linkedTeamIds.map((id) => teamById(d, id)).filter((x): x is NonNullable<typeof x> => !!x);
  const players = article.linkedPlayerIds.map((id) => playerById(d, id)).filter((x): x is NonNullable<typeof x> => !!x);
  // If the story links both sides of a fixture, surface that match.
  const match = article.linkedTeamIds.length >= 2
    ? d.matches.find((m) => article.linkedTeamIds.includes(m.homeTeamId) && article.linkedTeamIds.includes(m.awayTeamId))
    : undefined;
  const played = match ? ["finished", "live", "walkover"].includes(match.status) : false;
  const score = match && played ? matchScore(match, d.events, d.tournament.rules) : null;

  const share = () => {
    const url = window.location.href;
    if (navigator.share) navigator.share({ title: article.title, url }).catch(() => {});
    else navigator.clipboard?.writeText(url).catch(() => {});
  };

  return (
    <WebPage>
      {/* Cover: cream khayameya, with the score for a match report */}
      <div className="grid w-full place-items-center" style={{ height: 200, borderRadius: 16, overflow: "hidden", background: `url(${asset("brand/graphics/pattern-cream.svg")}) center / 150px, var(--cream)` }}>
        {score && (
          <span dir="ltr" className="font-black" style={{ background: "#073f5e", color: "var(--cream)", padding: "8px 22px", fontSize: 30, lineHeight: 1.2, letterSpacing: "-0.02em" }}>
            {score.home} - {score.away}
          </span>
        )}
      </div>

      <header className="flex flex-col items-start gap-3">
        <span className="rounded-full px-2.5 py-0.5 text-[13px] font-bold" style={{ background: "var(--raised)", color: "var(--text)" }}>{t(article.category)}</span>
        <div>
          <h1 className="m-0 font-black" style={{ color: "var(--orange)", fontSize: 30, lineHeight: 1.2 }}>{article.title}</h1>
          <p className="m-0 mt-1 text-sm" style={{ color: "var(--muted-on-navy)" }}>{article.authorName} · {relativeTime(article.publishTime)}</p>
        </div>
      </header>

      {article.cover && <img src={article.cover} alt="" className="w-full rounded-[20px]" style={{ aspectRatio: "16 / 9", objectFit: "cover" }} />}

      <div className="flex flex-col gap-3 text-[15px] leading-relaxed">
        {article.body.split("\n\n").map((para, i) => <p key={i} className="m-0">{para}</p>)}
      </div>

      {(match || teams.length > 0 || players.length > 0) && (
        <section className="flex flex-col gap-3">
          <h2 className="m-0 text-xl font-black">{t("In this story")}</h2>
          {match && <StoryMatch match={match} d={d} score={score} />}
          {(teams.length > 0 || players.length > 0) && (
            <div className="flex flex-wrap gap-2.5">
              {teams.map((tm) => <OutlineLink key={tm.id} to={`/team/${tm.slug}`}><Kit team={tm} size={22} />{tm.name}</OutlineLink>)}
              {players.map((p) => <OutlineLink key={p.id} to={`/player/${p.slug}`}>{p.displayName}</OutlineLink>)}
            </div>
          )}
        </section>
      )}

      <button onClick={share} className="inline-flex min-h-[50px] items-center justify-center rounded-full px-5 text-base font-bold" style={{ border: "2px solid var(--sky)", color: "var(--text)", background: "none" }}>{t("Share")}</button>
    </WebPage>
  );
}

function OutlineLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <Link to={to} className="inline-flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-full px-5 text-base font-bold" style={{ border: "2px solid var(--sky)", color: "var(--text)", minWidth: 140 }}>
      {children}
    </Link>
  );
}

function StoryMatch({ match, d, score }: { match: Match; d: Dataset; score: { home: number; away: number } | null }) {
  const { t } = useLang();
  const home = teamById(d, match.homeTeamId);
  const away = teamById(d, match.awayTeamId);
  if (!home || !away) return null;
  const statusLabel = match.status === "finished" || match.status === "walkover" ? t("Full time")
    : match.status === "live" ? `${t("Live")}${match.clockMinute != null ? ` ${match.clockMinute}'` : ""}`
    : `${kickoffDay(match.kickoff)} ${kickoffTime(match.kickoff)}`;
  return (
    <Link to={`/match/${match.id}`} className="block rounded-[20px] p-4" style={{ background: "var(--panel)", color: "var(--text)" }}>
      <div className="mb-2 flex items-center gap-2 text-sm" style={{ color: "var(--muted-on-navy)" }}>
        <span>{match.label}{match.group ? ` · ${t("Group")} ${match.group}` : ""}</span>
        <span className="ms-auto rounded-full px-2.5 py-0.5 text-[13px] font-bold" style={{ background: "var(--raised)", color: "var(--text)" }}>{statusLabel}</span>
      </div>
      <Row team={home} score={score?.home} />
      <Row team={away} score={score?.away} />
    </Link>
  );
}

function Row({ team, score }: { team: NonNullable<ReturnType<typeof teamById>>; score?: number }) {
  return (
    <div className="flex items-center gap-3 py-1">
      <Kit team={team} size={32} />
      <span className="flex-1 font-semibold">{team.name}</span>
      {score != null && <b className="tnum text-[22px] font-black">{score}</b>}
    </div>
  );
}
