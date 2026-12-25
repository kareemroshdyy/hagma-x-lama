import { useEffect, useState } from "react";
import { fetchSponsors, type SponsorRow } from "@/lib/dashboard-queries";
import { useLang } from "@/lib/i18n";

// Load sponsors once and share across every placeholder on the page.
let cache: SponsorRow[] | null = null;
let inflight: Promise<SponsorRow[]> | null = null;
function loadSponsors(): Promise<SponsorRow[]> {
  if (cache) return Promise.resolve(cache);
  if (!inflight) inflight = fetchSponsors().then((s) => { cache = s; return s; }).catch(() => []);
  return inflight;
}

/** The main sponsor row, loaded once and shared. */
export function useMainSponsor(): SponsorRow | null {
  const [sponsors, setSponsors] = useState<SponsorRow[] | null>(cache);
  useEffect(() => { loadSponsors().then(setSponsors); }, []);
  return sponsors?.find((x) => x.slot === "Main sponsor") ?? null;
}

/** The main sponsor's logo where one is set, otherwise the dashed placeholder. */
export function MainSponsor({ minHeight = 96, slot = "Main sponsor" }: { minHeight?: number; slot?: string }) {
  const { t } = useLang();
  const [sponsors, setSponsors] = useState<SponsorRow[] | null>(cache);
  useEffect(() => { loadSponsors().then(setSponsors); }, []);
  const s = sponsors?.find((x) => x.slot === slot);
  if (s?.logo) {
    return (
      <div className="grid place-items-center rounded-[20px] p-4" style={{ minHeight, background: "var(--panel)" }}>
        <img src={s.logo} alt={s.name} style={{ maxHeight: minHeight - 24, maxWidth: "100%", objectFit: "contain" }} />
      </div>
    );
  }
  return (
    <div className="grid place-items-center text-sm font-bold" style={{ minHeight, border: "2px dashed var(--sky)", borderRadius: 20, color: "var(--sky)" }}>{t("MAIN SPONSOR")}</div>
  );
}

/** "Powered by <main sponsor>" credit — shows only when a main sponsor is set. */
export function PoweredBy() {
  const { t } = useLang();
  const [sponsors, setSponsors] = useState<SponsorRow[] | null>(cache);
  useEffect(() => { loadSponsors().then(setSponsors); }, []);
  const s = sponsors?.find((x) => x.slot === "Main sponsor");
  if (!s) return null;
  return (
    <span className="inline-flex flex-col items-start gap-1" style={{ color: "var(--muted-on-navy)" }}>
      <span className="text-xs font-bold uppercase tracking-wide">{t("Powered by")}</span>
      {s.logo
        ? <img src={s.logo} alt={s.name} style={{ height: 32, maxWidth: 140, objectFit: "contain" }} />
        : <b style={{ color: "var(--text)", fontSize: 18 }}>{s.name}</b>}
    </span>
  );
}
