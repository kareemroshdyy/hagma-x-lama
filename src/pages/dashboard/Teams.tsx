import { useEffect, useState } from "react";
import { Kit } from "@/components/site/Kit";
import { PageLoader } from "@/components/site/PageLoader";
import { fetchTeamsWithCounts } from "@/lib/dashboard-queries";
import { saveTeam } from "@/lib/dashboard-actions";
import { useAuth } from "@/lib/auth";
import type { Team } from "@/lib/types";
import { DashPage, Table, Th, Td, Chip, GhostBtn, PrimaryBtn } from "./dash";

const inputStyle = { background: "var(--raised)", color: "var(--text)", border: "1px solid var(--navy-line)" } as const;

export function Teams() {
  const { user } = useAuth();
  const canEdit = user?.role === "organizer" || user?.role === "owner";
  const [teams, setTeams] = useState<Awaited<ReturnType<typeof fetchTeamsWithCounts>> | null>(null);
  const [group, setGroup] = useState<"both" | "A" | "B">("both");
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", shortName: "", group: "" });
  const [busy, setBusy] = useState(false);
  useEffect(() => { fetchTeamsWithCounts().then(setTeams); }, []);
  if (!teams) return <PageLoader />;

  const rows = teams.filter((t) => group === "both" || t.team.group === group);
  const players = teams.reduce((n, t) => n + t.squadSize, 0);

  const startEdit = (t: Team) => { setEditId(t.id); setForm({ name: t.name, shortName: t.shortName, group: t.group ?? "" }); };
  const save = async () => {
    if (!editId) return;
    setBusy(true);
    const res = await saveTeam(editId, { name: form.name, shortName: form.shortName, group: form.group || null });
    setBusy(false);
    if (res.ok) {
      setTeams((ts) => ts?.map((x) => (x.team.id === editId
        ? { ...x, team: { ...x.team, name: form.name, shortName: form.shortName, group: (form.group || null) as Team["group"] } }
        : x)) ?? ts);
      setEditId(null);
    }
  };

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
        {rows.map(({ team, squadSize }) => editId === team.id ? (
          <tr key={team.id}>
            <Td colSpan={4}>
              <div className="flex flex-wrap items-center gap-2">
                <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Name" className="rounded-[10px] px-2 py-1.5 text-sm" style={{ ...inputStyle, flex: "1 1 150px" }} />
                <input value={form.shortName} onChange={(e) => setForm((f) => ({ ...f, shortName: e.target.value }))} placeholder="Short" className="rounded-[10px] px-2 py-1.5 text-sm" style={{ ...inputStyle, width: 96 }} />
                <select value={form.group} onChange={(e) => setForm((f) => ({ ...f, group: e.target.value }))} className="rounded-[10px] px-2 py-1.5 text-sm" style={inputStyle}>
                  <option value="">No group</option><option value="A">Group A</option><option value="B">Group B</option>
                </select>
                <PrimaryBtn onClick={save} disabled={busy || !form.name.trim()}>{busy ? "Saving…" : "Save"}</PrimaryBtn>
                <GhostBtn onClick={() => setEditId(null)}>Cancel</GhostBtn>
              </div>
            </Td>
          </tr>
        ) : (
          <tr key={team.id}>
            <Td><div className="flex items-center gap-2.5"><Kit team={team} size={22} /><span className="truncate font-semibold">{team.name}</span></div></Td>
            <Td>{team.group ? <Chip tone="mute">{team.group}</Chip> : "—"}</Td>
            <Td><span style={{ color: squadSize >= 8 ? "var(--text)" : "var(--orange)" }}>{squadSize} of 8</span></Td>
            <Td><div className="flex justify-end gap-2">{canEdit && <GhostBtn onClick={() => startEdit(team)}>Edit</GhostBtn>}<GhostBtn to={`/team/${team.slug}`}>Open</GhostBtn></div></Td>
          </tr>
        ))}
      </Table>
    </DashPage>
  );
}
