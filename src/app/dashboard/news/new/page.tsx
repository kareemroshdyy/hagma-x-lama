import Link from "next/link";
import { fetchTeamsWithCounts } from "@/lib/dashboard-data";
import { ArticleEditor } from "@/components/dashboard/ArticleEditor";

export const dynamic = "force-dynamic";

export default async function NewArticlePage() {
  const teams = (await fetchTeamsWithCounts()).map(({ team }) => ({ id: team.id, name: team.name }));
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href="/dashboard/news" className="text-xs font-medium text-accent-text">← News</Link>
      <h1 className="text-xl font-bold">Write news</h1>
      <ArticleEditor article={null} teams={teams} />
    </div>
  );
}
