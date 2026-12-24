import Link from "next/link";
import { fetchArticles } from "@/lib/dashboard-data";
import { NewsList } from "@/components/dashboard/NewsList";

export const dynamic = "force-dynamic";

export default async function NewsManagerPage() {
  const articles = await fetchArticles();
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">News</h1>
          <p className="mt-1 text-sm text-text-muted">Write, publish and pin articles.</p>
        </div>
        <Link href="/dashboard/news/new" className="rounded-md bg-accent px-4 py-2 text-sm font-bold text-accent-ink">
          Write news
        </Link>
      </div>
      <NewsList articles={articles} />
    </div>
  );
}
