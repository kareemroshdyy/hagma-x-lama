import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Kit } from "@/components/site/Kit";
import { PageLoader } from "@/components/site/PageLoader";
import { matchScore } from "@/lib/compute";
import { getDataset } from "@/lib/queries";
import { teamById } from "@/lib/dataset";
import { byKickoff } from "@/lib/views";
import { reopenMatch, setMatchPhoto } from "@/lib/dashboard-actions";
import { uploadImage } from "@/lib/upload";
import { DashPage, Banner, Table, Th, Td, Chip, GhostBtn, PrimaryBtn } from "./dash";

interface Row {
  matchId: string; label: string; group: string | null; status: string;
  home: ReturnType<typeof teamById>; away: ReturnType<typeof teamById>; hs: number; as: number; photo: string | null;
}

function PhotoCell({ matchId, photo }: { matchId: string; photo: string | null }) {
  const ref = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState<string | null>(photo);
  const [busy, setBusy] = useState(false);
  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; e.target.value = ""; if (!f) return;
    setBusy(true);
    const r = await uploadImage(f, "matches");
    if (r.ok) { await setMatchPhoto(matchId, r.url); setUrl(r.url); }
    setBusy(false);
  };
  return (
    <div className="flex items-center justify-end gap-2">
      {url && <img src={url} alt="" className="h-9 w-14 rounded-[8px]" style={{ objectFit: "cover" }} />}
      <button onClick={() => ref.current?.click()} disabled={busy} className="rounded-full px-3 py-1.5 text-xs font-bold" style={{ background: "var(--raised)", color: "var(--text)" }}>{busy ? "Uploading…" : url ? "Change" : "Add photo"}</button>
      <input ref={ref} type="file" accept="image/*" hidden onChange={onFile} />
    </div>
  );
}

export function Results() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    getDataset().then((d) => {
      const played = d.matches.filter((m) => ["finished", "live", "walkover"].includes(m.status)).sort((a, b) => -byKickoff(a, b));
      setRows(played.map((m) => {
        const s = matchScore(m, d.events, d.tournament.rules);
        return { matchId: m.id, label: m.label, group: m.group, status: m.status, home: teamById(d, m.homeTeamId), away: teamById(d, m.awayTeamId), hs: s.home, as: s.away, photo: m.photo ?? null };
      }));
    });
  }, []);

  if (!rows) return <PageLoader />;

  const reopen = async (matchId: string) => {
    setErr(null); setBusy(true);
    const r = await reopenMatch(matchId);
    setBusy(false);
    if (!r.ok) setErr(r.error ?? "Failed"); else navigate(`/console/match/${matchId}`);
  };

  return (
    <DashPage title="Results" subtitle="Reopen a final match to correct it — tables, stats and fan points recalculate from the events automatically.">
      {err && <Banner tone="error">{err}</Banner>}
      {rows.length === 0 ? (
        <p className="rounded-[16px] px-3 py-6 text-center text-sm" style={{ background: "var(--panel)", color: "var(--muted-on-navy)" }}>No played matches yet.</p>
      ) : (
        <Table head={<><Th>Match</Th><Th>Score</Th><Th className="hidden md:table-cell text-end">Photo</Th><Th className="hidden sm:table-cell">Status</Th><Th className="text-end">Action</Th></>}>
          {rows.map((r) => (
            <tr key={r.matchId}>
              <Td>
                <div className="flex items-center gap-2">{r.home && <Kit team={r.home} size={20} />}<span className="truncate font-semibold">{r.home?.shortName}</span>
                  <span style={{ color: "var(--muted-on-navy)" }}>v</span>
                  {r.away && <Kit team={r.away} size={20} />}<span className="truncate font-semibold">{r.away?.shortName}</span></div>
              </Td>
              <Td className="tnum whitespace-nowrap text-base font-black">{r.hs}-{r.as}</Td>
              <Td className="hidden md:table-cell"><PhotoCell matchId={r.matchId} photo={r.photo} /></Td>
              <Td className="hidden sm:table-cell">{r.status === "live" ? <Chip tone="live">Live</Chip> : <Chip tone="mute">Final</Chip>}</Td>
              <Td>
                <div className="flex justify-end gap-2">
                  <GhostBtn to={`/console/match/${r.matchId}`}>Open in console</GhostBtn>
                  {r.status === "finished" && <PrimaryBtn onClick={() => reopen(r.matchId)} disabled={busy}>Reopen</PrimaryBtn>}
                </div>
              </Td>
            </tr>
          ))}
        </Table>
      )}
    </DashPage>
  );
}
