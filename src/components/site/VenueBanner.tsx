import type { ReactNode } from "react";
import { asset } from "@/lib/asset";

/** A venue-style banner echoing the gate / pitch-side boards: a navy panel with
 *  khayameya pattern strips on the sides, string lights across the top, and a
 *  dashed sponsor slot. Decorative. */
export function VenueBanner({
  children,
  pattern = "mustard",
}: {
  children?: ReactNode;
  pattern?: "mustard" | "cream" | "navy" | "orange" | "sky";
}) {
  const patUrl = asset(`brand/graphics/pattern-${pattern}.svg`);
  return (
    <div className="relative overflow-hidden rounded-[var(--radius-lg)] border border-border bg-brand-navy">
      <img src={asset("brand/graphics/string-lights.svg")} alt="" className="pointer-events-none absolute inset-x-0 top-1 h-7 w-full opacity-90" />
      {/* pattern sides */}
      <div className="absolute inset-y-0 left-0 w-14 opacity-90 sm:w-20" style={{ backgroundImage: `url(${patUrl})`, backgroundSize: "64px" }} />
      <div className="absolute inset-y-0 right-0 w-14 opacity-90 sm:w-20" style={{ backgroundImage: `url(${patUrl})`, backgroundSize: "64px" }} />
      <div className="relative px-16 py-7 text-center sm:px-24 sm:py-9">
        {children}
        <div className="mx-auto mt-4 w-40 rounded border border-dashed border-brand-cream/50 py-1.5 text-[10px] font-semibold uppercase tracking-widest text-brand-cream/70">
          Main sponsor
        </div>
      </div>
    </div>
  );
}
