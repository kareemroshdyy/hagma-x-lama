import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router-dom";
import { BackButton } from "@/components/site/BackButton";

export function DashPage({ title, subtitle, actions, children }: { title: string; subtitle?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-4">
      <BackButton className="mb-1" />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="m-0 text-2xl font-black">{title}</h1>
          {subtitle && <p className="mt-1 text-sm" style={{ color: "var(--muted-on-navy)" }}>{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </div>
  );
}

export function DashCard({ children, pad = true }: { children: ReactNode; pad?: boolean }) {
  return <div className="rounded-[18px]" style={{ background: "var(--panel)", padding: pad ? 16 : 0 }}>{children}</div>;
}

export function PrimaryBtn({ children, to, onClick, disabled }: { children: ReactNode; to?: string; onClick?: () => void; disabled?: boolean }) {
  const cls = "rounded-full px-4 py-2 text-sm font-black";
  const style = { background: "var(--orange)", color: "var(--ink)", opacity: disabled ? 0.6 : 1 };
  return to ? <Link to={to} className={cls} style={style}>{children}</Link>
    : <button onClick={onClick} disabled={disabled} className={cls} style={style}>{children}</button>;
}

export function GhostBtn({ children, to, onClick, disabled, danger }: { children: ReactNode; to?: string; onClick?: () => void; disabled?: boolean; danger?: boolean }) {
  const cls = "rounded-full px-3.5 py-2 text-xs font-bold";
  const style = { background: "var(--raised)", color: danger ? "var(--live)" : "var(--text)", opacity: disabled ? 0.6 : 1 };
  return to ? <Link to={to} className={cls} style={style}>{children}</Link>
    : <button onClick={onClick} disabled={disabled} className={cls} style={style}>{children}</button>;
}

export function Banner({ tone = "warn", children }: { tone?: "warn" | "error"; children: ReactNode }) {
  return <div className="rounded-[16px] px-3 py-2.5 text-xs font-bold" style={{ background: tone === "error" ? "var(--live)" : "var(--raised)", color: tone === "error" ? "var(--text)" : "var(--text)", borderInlineStart: `3px solid ${tone === "error" ? "var(--live)" : "var(--orange)"}` }}>{children}</div>;
}

const CHIP: Record<string, { bg: string; fg: string }> = {
  live: { bg: "var(--live)", fg: "var(--text)" },
  warn: { bg: "var(--orange)", fg: "var(--ink)" },
  good: { bg: "rgba(31,122,61,.25)", fg: "#6fd79a" },
  mute: { bg: "var(--raised)", fg: "var(--muted-on-navy)" },
};
export function Chip({ tone = "mute", children }: { tone?: keyof typeof CHIP; children: ReactNode }) {
  const c = CHIP[tone];
  return <span className="rounded-full px-2.5 py-1 text-[11px] font-black" style={{ background: c.bg, color: c.fg }}>{children}</span>;
}

/** Simple responsive table on a panel. columns define header + width hints. */
export function Table({ head, children }: { head: ReactNode; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-[18px]" style={{ background: "var(--panel)" }}>
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="text-start text-[11px] font-black uppercase tracking-wide" style={{ color: "var(--muted-on-navy)" }}>{head}</tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
export function Th({ children, className = "" }: { children?: ReactNode; className?: string }) {
  return <th className={`px-3 py-2.5 text-start font-black ${className}`}>{children}</th>;
}
export function Td({ children, className = "", style, colSpan }: { children?: ReactNode; className?: string; style?: CSSProperties; colSpan?: number }) {
  return <td colSpan={colSpan} className={`px-3 py-2.5 align-middle ${className}`} style={{ borderTop: "1px solid var(--navy-line)", ...style }}>{children}</td>;
}
