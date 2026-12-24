import { useCallback, useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ConsoleMatch } from "@/components/console/ConsoleMatch";
import { PageLoader } from "@/components/site/PageLoader";
import { Placeholder } from "@/components/site/Placeholder";
import { useAuth } from "@/lib/auth";
import { isOrganizer } from "@/lib/roles";
import { fetchConsoleMatch, type ConsoleMatchData } from "@/lib/console-queries";

export function ConsoleMatchPage() {
  const { id = "" } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState<ConsoleMatchData | null | undefined>(undefined);

  const load = useCallback(() => { fetchConsoleMatch(id).then(setData); }, [id]);
  useEffect(load, [load]);

  if (data === undefined) return <PageLoader />;
  if (data === null) return <Placeholder title="Match not found" />;
  if (user && !isOrganizer(user.role) && data.match.officialId !== user.id) return <Navigate to="/console" replace />;

  return (
    <div>
      <Link to="/console" className="mb-3 inline-block text-xs font-bold" style={{ color: "var(--orange)" }}>← All matches</Link>
      <ConsoleMatch data={data} onReload={load} />
    </div>
  );
}
