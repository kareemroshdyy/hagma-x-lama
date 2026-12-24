import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { isOrganizer } from "@/lib/roles";
import { fetchConsoleMatch } from "@/lib/console-data";
import { ConsoleMatch } from "@/components/console/ConsoleMatch";

export const dynamic = "force-dynamic";

export default async function ConsoleMatchPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = (await getSessionUser())!;
  const data = await fetchConsoleMatch(id);
  if (!data) notFound();

  // officials may only open matches assigned to them
  if (!isOrganizer(user.role) && data.match.officialId !== user.id) {
    redirect("/console");
  }

  return (
    <div>
      <Link href="/console" className="mb-3 inline-block text-xs font-medium text-accent-text">
        ← All matches
      </Link>
      <ConsoleMatch data={data} />
    </div>
  );
}
