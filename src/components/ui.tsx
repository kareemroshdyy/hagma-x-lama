import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import type { Result } from "@/lib/compute";
import { useLang } from "@/lib/i18n";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-[24px] border-2 border-navy-line bg-surface ${className}`}>
      {children}
    </div>
  );
}

export function SectionTitle({
  children,
  href,
  action,
}: {
  children: ReactNode;
  href?: string;
  action?: string;
}) {
  return (
    <div className="mb-3 mt-7 flex items-end justify-between gap-2">
      <h2 className="hx-h">{children}</h2>
      {href && (
        <Link to={href} className="shrink-0 text-sm font-bold" style={{ color: "var(--cream)" }}>
          {action ?? "See all"} <span aria-hidden>→</span>
        </Link>
      )}
    </div>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  const { t } = useLang();
  return (
    <div className="rounded-[24px] border-[3px] border-dashed border-navy-line px-5 py-10 text-center">
      <p className="text-sm font-bold text-text">{t(title)}</p>
      {hint && <p className="mt-1 text-xs text-text-muted">{t(hint)}</p>}
    </div>
  );
}

export function Pill({
  children,
  tone = "muted",
}: {
  children: ReactNode;
  tone?: "muted" | "live" | "accent" | "warn";
}) {
  const tones: Record<string, string> = {
    muted: "bg-navy-line text-text",
    live: "bg-red text-paper",
    accent: "bg-orange text-ink",
    warn: "bg-mustard text-ink",
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wide ${tones[tone]}`}>
      {children}
    </span>
  );
}

/** Form guide — result bulbs, letter always shown (never colour alone). */
export function FormDots({ form }: { form: Result[] }) {
  const cls: Record<Result, string> = { W: "bulb bulb-w", D: "bulb bulb-d", L: "bulb bulb-l" };
  const label: Record<Result, string> = { W: "Win", D: "Draw", L: "Loss" };
  if (form.length === 0) return <span className="text-xs text-text-muted">—</span>;
  return (
    <span className="inline-flex gap-1">
      {form.map((r, i) => (
        <span key={i} className={cls[r]} title={label[r]}>{r}</span>
      ))}
    </span>
  );
}

/** Card mark — distinct shape per colour so it never relies on colour alone. */
export function CardMark({ type }: { type: "yellow" | "red" }) {
  return (
    <span
      aria-label={type === "yellow" ? "Yellow card" : "Red card"}
      title={type === "yellow" ? "Yellow card" : "Red card"}
      className="inline-block align-middle"
      style={{ width: 10, height: 14, borderRadius: 2, border: "1.5px solid var(--ink)", background: type === "yellow" ? "var(--draw)" : "var(--loss)" }}
    />
  );
}
