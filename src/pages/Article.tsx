import { Link, useParams } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { TeamCrest } from "@/components/crest";
import { Card } from "@/components/ui";
import { PageShell } from "@/components/site/PageShell";
import { PageLoader } from "@/components/site/PageLoader";
import { Placeholder } from "@/components/site/Placeholder";
import { articleBySlug, playerById, teamById } from "@/lib/dataset";
import { relativeTime } from "@/lib/format";
import { asset } from "@/lib/asset";

export default function Article() {
  const { slug = "" } = useParams();
  const { dataset: d } = useData();
  if (!d) return <PageLoader />;
  const article = articleBySlug(d, slug);
  if (!article) return <Placeholder title="Article not found" />;

  const teams = article.linkedTeamIds.map((id) => teamById(d, id)).filter(Boolean);
  const players = article.linkedPlayerIds.map((id) => playerById(d, id)).filter(Boolean);

  return (
    <PageShell
      color="cream"
      width="reading"
      cover={<Link to="/news" className="inline-block pt-1 text-sm font-bold" style={{ color: "var(--brick)" }}>← News</Link>}
    >
      <div className="h-36 w-full" style={{ borderRadius: "var(--radius-panel)", border: "3px solid var(--ink)", background: `url(${asset("brand/graphics/pattern-cream.svg")}) center / 150px 150px, var(--cream)` }} />
      <header>
        <div className="flex items-center gap-2 text-[11px]" style={{ color: "var(--muted-on-navy)" }}>
          <span className="u-label" style={{ background: "var(--navy-line)", borderRadius: 6, padding: "2px 6px", textTransform: "capitalize", color: "var(--paper)" }}>{article.category}</span>
          <span>{article.authorName}</span><span>·</span><span>{relativeTime(article.publishTime)}</span>
        </div>
        <h1 className="display mt-2 text-3xl leading-tight" style={{ color: "var(--orange)" }}>{article.title}</h1>
        <p className="mt-2 text-base text-text-muted">{article.excerpt}</p>
      </header>
      <div className="space-y-3 text-[15px] leading-relaxed text-text">
        {article.body.split("\n\n").map((para, i) => <p key={i}>{para}</p>)}
      </div>
      {(teams.length > 0 || players.length > 0) && (
        <Card className="p-3">
          <h2 className="hx-h mb-2" style={{ fontSize: 18 }}>In this story</h2>
          <div className="flex flex-wrap gap-2">
            {teams.map((t) => t && (
              <Link key={t.id} to={`/team/${t.slug}`} className="inline-flex items-center gap-1.5 rounded-full bg-navy-line px-2.5 py-1 text-xs font-bold">
                <TeamCrest team={t} size={16} /> {t.name}
              </Link>
            ))}
            {players.map((p) => p && (
              <Link key={p.id} to={`/player/${p.slug}`} className="inline-flex items-center gap-1.5 rounded-full bg-navy-line px-2.5 py-1 text-xs font-bold">{p.displayName}</Link>
            ))}
          </div>
        </Card>
      )}
    </PageShell>
  );
}
