import { useEffect, useRef, useState } from "react";
import { drawMatchCard, matchCardBlob, type ShareData } from "@/lib/shareCard";
import { useLang } from "@/lib/i18n";

export function ShareCard({ data, onClose }: { data: ShareData; onClose: () => void }) {
  const { t } = useLang();
  const ref = useRef<HTMLCanvasElement>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (ref.current) void drawMatchCard(ref.current, data); }, [data]);

  const filename = `hagma-${data.home.slug}-${data.away.slug}.png`;
  const download = async () => {
    setBusy(true); const b = await matchCardBlob(data); setBusy(false);
    if (!b) return;
    const url = URL.createObjectURL(b);
    const a = document.createElement("a"); a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  };
  const share = async () => {
    setBusy(true); const b = await matchCardBlob(data); setBusy(false);
    if (!b) return;
    const file = new File([b], filename, { type: "image/png" });
    const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
    if (nav.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: "Hagma x Lama" }); } catch { /* cancelled */ }
    } else { void download(); }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4" style={{ background: "rgba(0,0,0,.6)" }} onClick={onClose}>
      <div className="max-h-[94vh] w-full max-w-[420px] overflow-y-auto rounded-t-[24px] p-4 sm:rounded-[24px]" style={{ background: "var(--panel)" }} onClick={(e) => e.stopPropagation()}>
        <h3 className="mb-3 text-lg font-black">{t("Share this match")}</h3>
        <canvas ref={ref} className="mx-auto block w-full rounded-[14px]" style={{ maxWidth: 250 }} aria-label={t("Match share image")} />
        <div className="mt-3 flex gap-2">
          <button onClick={onClose} className="rounded-full px-4 py-3 text-sm font-bold" style={{ background: "var(--raised)", color: "var(--muted-on-navy)" }}>{t("Close")}</button>
          <button onClick={download} disabled={busy} className="flex-1 rounded-full py-3 text-sm font-bold disabled:opacity-60" style={{ background: "var(--raised)", color: "var(--text)" }}>{t("Download")}</button>
          <button onClick={share} disabled={busy} className="flex-1 rounded-full py-3 text-sm font-black disabled:opacity-60" style={{ background: "var(--orange)", color: "var(--ink)" }}>{t("Share")}</button>
        </div>
      </div>
    </div>
  );
}
