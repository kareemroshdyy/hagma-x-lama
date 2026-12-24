import { Link } from "react-router-dom";
import { useLang } from "@/lib/i18n";

/** Slim legal footer shown under every public page: links to Privacy, Game
 *  rules and Contact (reachable from every page), plus the campaign line. */
export function SiteFooter() {
  const { t } = useLang();
  return (
    <footer
      className="hx-col"
      style={{ background: "var(--navy)", color: "var(--muted-on-navy)", borderTop: "3px solid var(--ink)", paddingBottom: "calc(96px + env(safe-area-inset-bottom))" }}
    >
      <div className="hx-inner hx-inner--wide flex flex-col items-center gap-3 py-7 text-center">
        <div lang="ar" dir="rtl" style={{ font: "900 22px/1.3 var(--font-ar)", color: "var(--paper)" }}>
          لمتنا بتكبر
        </div>
        <nav className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm font-bold">
          <Link to="/privacy" className="hover:text-paper" style={{ color: "var(--cream)" }}>{t("Privacy")}</Link>
          <span aria-hidden>·</span>
          <Link to="/rules" className="hover:text-paper" style={{ color: "var(--cream)" }}>{t("Game rules")}</Link>
          <span aria-hidden>·</span>
          <a href="https://instagram.com/hagmaxlama" target="_blank" rel="noreferrer noopener" style={{ color: "var(--cream)" }}>@hagmaxlama</a>
        </nav>
        <p className="text-xs">
          Hagma x Lama · هجمة و لمة · {t("Volume 2")}
        </p>
      </div>
    </footer>
  );
}
