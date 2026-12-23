import Link from "next/link";
import { notFound } from "next/navigation";
import { TeamCrest } from "@/components/crest";
import { Card } from "@/components/ui";
import {
  articleBySlug,
  getDataset,
  playerById,
  teamById,
} from "@/lib/data";
import { relativeTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const d = await getDataset();
  const article = articleBySlug(d, slug);
  if (!article) notFound();

  const teams = article.linkedTeamIds
    .map((id) => teamById(d, id))
    .filter(Boolean);
  const players = article.linkedPlayerIds
    .map((id) => playerById(d, id))
    .filter(Boolean);

  return (
    <article className="space-y-4 pb-2">
      <Link href="/news" className="inline-block px-1 pt-2 text-xs font-medium text-accent">
        ← News
      </Link>

      <div
        className="h-40 w-full rounded-[var(--radius)]"
        style={{
          background: "linear-gradient(135deg, var(--surface-2), var(--bg-elevated))",
        }}
      />

      <header className="px-1">
        <div className="flex items-center gap-2 text-[11px] text-text-faint">
          <span className="rounded bg-surface-2 px-1.5 py-0.5 font-semibold uppercase tracking-wide">
            {article.category}
          </span>
          <span>{article.authorName}</span>
          <span>·</span>
          <span>{relativeTime(article.publishTime)}</span>
        </div>
        <h1 className="mt-2 text-2xl font-bold leading-tight">{article.title}</h1>
        <p className="mt-2 text-base text-text-muted">{article.excerpt}</p>
      </header>

      <div className="space-y-3 px-1 text-[15px] leading-relaxed text-text">
        {article.body.split("\n\n").map((para, i) => (
          <p key={i}>{para}</p>
        ))}
      </div>

      {(teams.length > 0 || players.length > 0) && (
        <Card className="p-3">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-faint">
            In this story
          </h2>
          <div className="flex flex-wrap gap-2">
            {teams.map(
              (t) =>
                t && (
                  <Link
                    key={t.id}
                    href={`/team/${t.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-2.5 py-1 text-xs font-medium"
                  >
                    <TeamCrest team={t} size={16} /> {t.name}
                  </Link>
                ),
            )}
            {players.map(
              (p) =>
                p && (
                  <Link
                    key={p.id}
                    href={`/player/${p.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-2.5 py-1 text-xs font-medium"
                  >
                    {p.displayName}
                  </Link>
                ),
            )}
          </div>
        </Card>
      )}
    </article>
  );
}
