import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { useLang } from "@/lib/i18n";
import { BackButton } from "@/components/site/BackButton";

/** Centred phone-website column with an optional page heading. `wide` widens
 *  the laptop column for grid / multi-column pages. */
export function WebPage({ title, subtitle, children, wide }: { title?: string; subtitle?: string; children: ReactNode; wide?: boolean }) {
  const { t } = useLang();
  const loc = useLocation();
  const canBack = loc.key !== "default";
  return (
    <div className={`mx-auto flex w-full max-w-[440px] flex-col gap-4 lg:gap-5 lg:py-8 ${wide ? "lg:max-w-[1120px]" : "lg:max-w-[760px]"}`} style={{ padding: "16px 12px 28px" }}>
      {canBack && <BackButton />}
      {title && (
        <div>
          <h1 className="m-0" style={{ fontSize: 26, lineHeight: "32px", fontWeight: 900 }}>{t(title)}</h1>
          {subtitle && <p className="mt-0.5 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t(subtitle)}</p>}
        </div>
      )}
      {children}
    </div>
  );
}

/** A flat card panel on the navy ground. */
export function Panel({ children, pad = true, className = "" }: { children: ReactNode; pad?: boolean; className?: string }) {
  return (
    <section className={`overflow-hidden rounded-[20px] ${className}`} style={{ background: "var(--panel)", padding: pad ? 16 : 0 }}>
      {children}
    </section>
  );
}

/** Panel header: title + optional "see all" link. */
export function PanelHead({ title, to, label }: { title: string; to?: string; label?: string }) {
  const { t } = useLang();
  return (
    <div className="mb-3 flex items-center gap-2">
      <h2 className="m-0 text-lg font-black">{t(title)}</h2>
      {to && <Link to={to} className="ms-auto text-sm font-bold" style={{ color: "var(--orange)" }}>{t(label ?? "All")}</Link>}
    </div>
  );
}

/** A flat divided row inside a panel (border-top between rows). */
export function Row({ to, children, first = false }: { to?: string; children: ReactNode; first?: boolean }) {
  const style = { borderTop: first ? undefined : "1px solid var(--navy-line)", color: "var(--text)" };
  const cls = "flex items-center gap-2.5";
  return to ? <Link to={to} className={cls} style={{ ...style, minHeight: 52 }}>{children}</Link> : <div className={cls} style={{ ...style, minHeight: 52 }}>{children}</div>;
}

/** A/B group switch pill pair. */
export function GroupSwitch({ group, setGroup }: { group: "A" | "B"; setGroup: (g: "A" | "B") => void }) {
  const { t } = useLang();
  return (
    <div className="flex gap-1.5" role="tablist">
      {(["A", "B"] as const).map((g) => {
        const on = g === group;
        return (
          <button key={g} role="tab" aria-selected={on} onClick={() => setGroup(g)}
            className="flex-1 rounded-[16px] py-2.5 text-sm font-bold"
            style={{ background: on ? "var(--orange)" : "var(--raised)", color: on ? "var(--ink)" : "var(--text)" }}>
            {t("Group")} {g}
          </button>
        );
      })}
    </div>
  );
}

/** Horizontal tab bar (Facts/Lineup/Stats/Table style). */
export function Tabs<T extends string>({ tabs, active, onPick }: { tabs: { key: T; label: string }[]; active: T; onPick: (k: T) => void }) {
  const { t } = useLang();
  return (
    <div className="flex gap-1.5" role="tablist">
      {tabs.map((it) => {
        const on = it.key === active;
        return (
          <button key={it.key} role="tab" aria-selected={on} onClick={() => onPick(it.key)}
            className="flex-1 rounded-[16px] py-2.5 text-sm font-bold"
            style={{ background: on ? "var(--orange)" : "var(--raised)", color: on ? "var(--ink)" : "var(--text)" }}>
            {t(it.label)}
          </button>
        );
      })}
    </div>
  );
}
