import { useEffect, useState } from "react";
import { CardMark } from "@/components/ui";
import { PageLoader } from "@/components/site/PageLoader";
import { fetchDiscipline, type DisciplineRow } from "@/lib/dashboard-queries";
import { DashPage, Table, Th, Td, Chip } from "./dash";

export function Discipline() {
  const [rows, setRows] = useState<DisciplineRow[] | null>(null);
  useEffect(() => { fetchDiscipline().then(setRows); }, []);
  if (!rows) return <PageLoader />;

  return (
    <DashPage title="Discipline" subtitle="One match out after two yellows in different matches, or any red.">
      {rows.length === 0 ? (
        <p className="rounded-[16px] px-3 py-6 text-center text-sm" style={{ background: "var(--panel)", color: "var(--muted-on-navy)" }}>No cards recorded yet.</p>
      ) : (
        <Table head={<><Th>Player</Th><Th>Team</Th><Th className="text-center">Yellow</Th><Th className="text-center">Red</Th><Th>Status</Th></>}>
          {rows.map((r) => (
            <tr key={r.playerId}>
              <Td className="font-semibold">{r.playerName}</Td>
              <Td style={{ color: "var(--muted-on-navy)" }}>{r.teamName}</Td>
              <Td className="text-center"><span className="inline-flex items-center gap-1"><CardMark type="yellow" /> {r.yellows}</span></Td>
              <Td className="text-center"><span className="inline-flex items-center gap-1"><CardMark type="red" /> {r.reds}</span></Td>
              <Td>{r.suspendedNext ? <Chip tone="warn">Out next match</Chip> : r.yellows === 1 ? <span style={{ color: "var(--muted-on-navy)" }}>One more and out</span> : <span style={{ color: "var(--muted-on-navy)" }}>—</span>}</Td>
            </tr>
          ))}
        </Table>
      )}
    </DashPage>
  );
}
