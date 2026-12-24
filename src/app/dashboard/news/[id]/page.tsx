import Link from "next/link";
import { notFound } from "next/navigation";
import { fetchArticle, fetchTeamsWithCounts } from "@/lib/dashboard-data";
import { ArticleEditor } from "@/components/dashboard/ArticleEditor";

export const dynamic = "force-dynamic";

export default async function EditArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [article, teamsRaw] = await Promise.all([fetchArticle(id), fetchTeamsWithCounts()]);
  if (!article) notFound();
  const teams = teamsRaw.map(({ team }) => ({ id: team.id, name: team.name }));

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href="/dashboard/news" className="text-xs font-medium text-accent-text">← News</Link>
      <h1 className="text-xl font-bold">Edit article</h1>
      <ArticleEditor article={article} teams={teams} />
    </div>
  );
}
