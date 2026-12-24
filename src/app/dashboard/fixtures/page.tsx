import { fetchFixtures, fetchOfficials } from "@/lib/dashboard-data";
import { FixturesTable } from "@/components/dashboard/FixturesTable";

export const dynamic = "force-dynamic";

export default async function FixturesPage() {
  const [fixtures, officials] = await Promise.all([fetchFixtures(), fetchOfficials()]);
  const conflicts = fixtures.filter((f) => f.conflict).length;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">Fixtures</h1>
        <p className="mt-1 text-sm text-text-muted">
          Assign an official to each match. {conflicts > 0 && (
            <span className="text-warn">{conflicts} double-booking{conflicts === 1 ? "" : "s"} to resolve.</span>
          )}
        </p>
      </div>
      <FixturesTable fixtures={fixtures} officials={officials} />
    </div>
  );
}
