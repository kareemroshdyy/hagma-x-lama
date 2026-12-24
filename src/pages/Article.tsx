import { Link, useParams } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { TeamCrest } from "@/components/crest";
import { Card } from "@/components/ui";
import { PageLoader } from "@/components/site/PageLoader";
import { Placeholder } from "@/components/site/Placeholder";
import { articleBySlug, playerById, teamById } from "@/lib/dataset";
import { relativeTime } from "@/lib/format";

export default function Article() {
  const { slug = "" } = useParams();
  const { dataset: d } = useData();
  if (!d) return <PageLoader />;
  const article = articleBySlug(d, slug);
  if (!article) return <Placeholder title="Article not found" />;

  const teams = article.linkedTeamIds.map((id) => teamById(d, id)).filter(Boolean);
  const players = article.linkedPlayerIds.map((id) => playerById(d, id)).filter(Boolean);

  return (
    <article className="mx-auto max-w-2xl space-y-4 py-2">
      <Link to="/news" className="inline-block text-xs font-medium text-accent-text">← News</Link>
      <div className="h-44 w-full rounded-[var(--radius)]" style={{ background: "linear-gradient(135deg, var(--surface-2), var(--bg-elevated))" }} />
      <header>
        <div className="flex items-center gap-2 text-[11px] text-text-faint">
          <span className="u-label rounded bg-surface-2 px-1.5 py-0.5 text-[10px]">{article.category}</span>
          <span>{article.authorName}</span><span>·</span><span>{relativeTime(article.publishTime)}</span>
        </div>
        <h1 className="display mt-2 text-3xl leading-tight">{article.title}</h1>
        <p className="mt-2 text-base text-text-muted">{article.excerpt}</p>
      </header>
      <div className="space-y-3 text-[15px] leading-relaxed text-text">
        {article.body.split("\n\n").map((para, i) => <p key={i}>{para}</p>)}
      </div>
      {(teams.length > 0 || players.length > 0) && (
        <Card className="p-3">
          <h2 className="u-label mb-2 text-xs text-text-faint">In this story</h2>
          <div className="flex flex-wrap gap-2">
            {teams.map((t) => t && (
              <Link key={t.id} to={`/team/${t.slug}`} className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-2.5 py-1 text-xs font-medium">
                <TeamCrest team={t} size={16} /> {t.name}
              </Link>
            ))}
            {players.map((p) => p && (
              <Link key={p.id} to={`/player/${p.slug}`} className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-2.5 py-1 text-xs font-medium">{p.displayName}</Link>
            ))}
          </div>
        </Card>
      )}
    </article>
  );
}
