import { useRef, useState } from "react";
import { uploadImage } from "@/lib/upload";

/** Pick + upload an image to the media bucket; shows a preview and returns the
 *  public URL via onChange. Staff-only (storage RLS enforces it). */
export function ImageUpload({ value, onChange, folder, aspect = "16 / 9", label = "Upload image" }: {
  value: string | null; onChange: (url: string | null) => void; folder: string; aspect?: string; label?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const pick = () => ref.current?.click();
  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; e.target.value = "";
    if (!file) return;
    setBusy(true); setErr(null);
    const r = await uploadImage(file, folder);
    setBusy(false);
    if (r.ok) onChange(r.url); else setErr(r.error);
  };
  return (
    <div>
      <div className="relative grid place-items-center overflow-hidden rounded-[14px]" style={{ aspectRatio: aspect, background: "var(--raised)", border: value ? "1px solid var(--navy-line)" : "1px dashed var(--navy-line)" }}>
        {value ? (
          <img src={value} alt="" className="h-full w-full" style={{ objectFit: "cover" }} />
        ) : (
          <button type="button" onClick={pick} disabled={busy} className="flex flex-col items-center gap-1.5 px-3 text-sm font-bold" style={{ color: "var(--muted-on-navy)" }}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 15l5-5 4 4 3-3 6 6" /><circle cx="8.5" cy="9.5" r="1.5" /></svg>
            {busy ? "Uploading…" : label}
          </button>
        )}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button type="button" onClick={pick} disabled={busy} className="rounded-full px-3 py-1.5 text-xs font-bold" style={{ background: "var(--raised)", color: "var(--text)" }}>{busy ? "Uploading…" : value ? "Replace" : "Choose image"}</button>
        {value && <button type="button" onClick={() => onChange(null)} disabled={busy} className="rounded-full px-3 py-1.5 text-xs font-bold" style={{ background: "var(--raised)", color: "var(--live)" }}>Remove</button>}
        {err && <span className="text-xs font-bold" style={{ color: "var(--live)" }}>{err}</span>}
      </div>
      <input ref={ref} type="file" accept="image/*" onChange={onFile} hidden />
    </div>
  );
}
