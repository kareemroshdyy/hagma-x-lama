import { useEffect, useState } from "react";
import { CardMark } from "@/components/ui";
import { useData } from "@/components/DataProvider";
import { useAuth } from "@/lib/auth";
import { PageLoader } from "@/components/site/PageLoader";
import { fetchDiscipline, fetchManualSuspensions, type DisciplineRow, type ManualSuspension } from "@/lib/dashboard-queries";
import { addSuspension, clearSuspension } from "@/lib/dashboard-actions";
import { DashPage, Table, Th, Td, Chip, GhostBtn } from "./dash";

export function Discipline() {
  const { dataset: d } = useData();
  const { user } = useAuth();
  const canBan = user?.role === "organizer" || user?.role === "owner";
  const [rows, setRows] = useState<DisciplineRow[] | null>(null);
  const [manual, setManual] = useState<ManualSuspension[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const reload = () => { fetchDiscipline().then(setRows); fetchManualSuspensions().then(setManual); };
  useEffect(reload, []);
  if (!rows) return <PageLoader />;

  const manualByPlayer = new Map(manual.map((m) => [m.playerId, m]));
  const ban = async (playerId: string) => {
    if (!d) return;
    setBusy(playerId);
    const res = await addSuspension(d.tournament.id, playerId, "Organizer decision", 1);
    setBusy(null);
    if (res.ok) reload();
  };
  const lift = async (id: string, playerId: string) => {
    setBusy(playerId);
    const res = await clearSuspension(id);
    setBusy(null);
    if (res.ok) reload();
  };

  return (
    <DashPage title="Discipline" subtitle="One match out after two yellows in different matches, or any red.">
      {rows.length === 0 ? (
        <p className="rounded-[16px] px-3 py-6 text-center text-sm" style={{ background: "var(--panel)", color: "var(--muted-on-navy)" }}>No cards recorded yet.</p>
      ) : (
        <Table head={<><Th>Player</Th><Th>Team</Th><Th className="text-center">Yellow</Th><Th className="text-center">Red</Th><Th>Status</Th>{canBan && <Th className="text-end">Manual ban</Th>}</>}>
          {rows.map((r) => {
            const m = manualByPlayer.get(r.playerId);
            return (
              <tr key={r.playerId}>
                <Td className="font-semibold">{r.playerName}</Td>
                <Td style={{ color: "var(--muted-on-navy)" }}>{r.teamName}</Td>
                <Td className="text-center"><span className="inline-flex items-center gap-1"><CardMark type="yellow" /> {r.yellows}</span></Td>
                <Td className="text-center"><span className="inline-flex items-center gap-1"><CardMark type="red" /> {r.reds}</span></Td>
                <Td>{m ? <Chip tone="live">Banned by hand</Chip> : r.suspendedNext ? <Chip tone="warn">Out next match</Chip> : r.yellows === 1 ? <span style={{ color: "var(--muted-on-navy)" }}>One more and out</span> : <span style={{ color: "var(--muted-on-navy)" }}>—</span>}</Td>
                {canBan && (
                  <Td>
                    <div className="flex justify-end">
                      {m
                        ? <GhostBtn danger disabled={busy === r.playerId} onClick={() => lift(m.id, r.playerId)}>Lift ban</GhostBtn>
                        : <GhostBtn disabled={busy === r.playerId} onClick={() => ban(r.playerId)}>Ban a match</GhostBtn>}
                    </div>
                  </Td>
                )}
              </tr>
            );
          })}
        </Table>
      )}
      {canBan && <p className="m-0 text-xs" style={{ color: "var(--muted-on-navy)" }}>Card bans are worked out automatically; a manual ban is an extra one you add by hand (writes to the suspensions table).</p>}
    </DashPage>
  );
}
