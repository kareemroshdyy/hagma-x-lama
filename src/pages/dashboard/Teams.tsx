import { useEffect, useState } from "react";
import { Kit } from "@/components/site/Kit";
import { PageLoader } from "@/components/site/PageLoader";
import { fetchTeamsWithCounts } from "@/lib/dashboard-queries";
import { DashPage, Table, Th, Td, Chip, GhostBtn } from "./dash";

export function Teams() {
  const [teams, setTeams] = useState<Awaited<ReturnType<typeof fetchTeamsWithCounts>> | null>(null);
  const [group, setGroup] = useState<"both" | "A" | "B">("both");
  useEffect(() => { fetchTeamsWithCounts().then(setTeams); }, []);
  if (!teams) return <PageLoader />;

  const rows = teams.filter((t) => group === "both" || t.team.group === group);
  const players = teams.reduce((n, t) => n + t.squadSize, 0);

  return (
    <DashPage title="Teams" subtitle={`${teams.length} teams, ${players} players.`}>
      <div className="flex gap-1.5">
        {(["both", "A", "B"] as const).map((g) => (
          <button key={g} onClick={() => setGroup(g)} className="rounded-full px-3.5 py-1.5 text-xs font-bold"
            style={{ background: group === g ? "var(--orange)" : "var(--raised)", color: group === g ? "var(--ink)" : "var(--muted-on-navy)" }}>
            {g === "both" ? "Both" : `Group ${g}`}
          </button>
        ))}
      </div>
      <Table head={<><Th>Team</Th><Th>Group</Th><Th>Squad</Th><Th className="text-end">Action</Th></>}>
        {rows.map(({ team, squadSize }) => (
          <tr key={team.id}>
            <Td>
              <div className="flex items-center gap-2.5"><Kit team={team} size={22} /><span className="truncate font-semibold">{team.name}</span></div>
            </Td>
            <Td>{team.group ? <Chip tone="mute">{team.group}</Chip> : "—"}</Td>
            <Td><span style={{ color: squadSize >= 8 ? "var(--text)" : "var(--orange)" }}>{squadSize} of 8</span></Td>
            <Td><div className="flex justify-end"><GhostBtn to={`/team/${team.slug}`}>Open</GhostBtn></div></Td>
          </tr>
        ))}
      </Table>
    </DashPage>
  );
}
