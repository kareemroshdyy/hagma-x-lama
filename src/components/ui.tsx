import Link from "next/link";
import type { ReactNode } from "react";
import type { Result } from "@/lib/compute";

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-[var(--radius)] border border-border bg-surface ${className}`}
    >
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
    <div className="flex items-end justify-between px-1 mb-2 mt-5">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-text-muted">
        {children}
      </h2>
      {href && (
        <Link href={href} className="text-xs font-medium text-accent-text">
          {action ?? "See all"}
        </Link>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  hint,
}: {
  title: string;
  hint?: string;
}) {
  return (
    <div className="rounded-[var(--radius)] border border-dashed border-border bg-surface/40 px-5 py-10 text-center">
      <p className="text-sm font-medium text-text">{title}</p>
      {hint && <p className="mt-1 text-xs text-text-faint">{hint}</p>}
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
    muted: "bg-surface-2 text-text-muted",
    live: "bg-live/15 text-live",
    accent: "bg-accent/15 text-accent",
    warn: "bg-warn/15 text-warn",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

/** Form guide — letters + colour, never colour alone (accessibility rule). */
export function FormDots({ form }: { form: Result[] }) {
  const tone: Record<Result, string> = {
    W: "bg-win/20 text-win",
    D: "bg-draw/20 text-draw",
    L: "bg-loss/20 text-loss",
  };
  if (form.length === 0)
    return <span className="text-xs text-text-faint">—</span>;
  return (
    <span className="inline-flex gap-1">
      {form.map((r, i) => (
        <span
          key={i}
          className={`inline-flex h-5 w-5 items-center justify-center rounded text-[10px] font-bold tnum ${tone[r]}`}
          title={r === "W" ? "Win" : r === "D" ? "Draw" : "Loss"}
        >
          {r}
        </span>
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
      style={{
        width: 10,
        height: 14,
        borderRadius: 2,
        background: type === "yellow" ? "var(--warn)" : "var(--loss)",
      }}
    />
  );
}
