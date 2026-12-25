import { Link } from "react-router-dom";
import { asset } from "@/lib/asset";
import { useLang } from "@/lib/i18n";
import { PoweredBy } from "@/components/site/MainSponsor";

/** Final footer: a pattern band, the campaign line, text links (reachable from
 *  every page) and the volume tag. No bottom nav — navigation is the menu. */
export function SiteFooter() {
  const { t } = useLang();
  return (
    <footer style={{ background: "var(--ground)" }}>
      <div aria-hidden style={{ height: 64, background: `url(${asset("brand/graphics/pattern-navy.svg")}) center / 112px 112px` }} />
      <div className="mx-auto flex w-full max-w-[1000px] flex-wrap px-4 pb-8 pt-5" style={{ gap: "4px 20px", color: "var(--muted-on-navy)", fontSize: 14 }}>
        <b lang="ar" dir="rtl" style={{ flex: "1 1 100%", textAlign: "start", fontSize: 26, lineHeight: "44px", color: "var(--text)" }}>لمتنا بتكبر</b>
        <Link to="/captains" className="py-2.5">{t("Captains")}</Link>
        <Link to="/history" className="py-2.5">{t("History")}</Link>
        <Link to="/media" className="py-2.5">{t("Photos")}</Link>
        <Link to="/privacy" className="py-2.5">{t("Privacy")}</Link>
        <Link to="/rules" className="py-2.5">{t("Game rules")}</Link>
        <Link to="/account" className="py-2.5">{t("Account")}</Link>
        <Link to="/help" className="py-2.5">{t("Help")}</Link>
        <a href="https://instagram.com/hagmaxlama" target="_blank" rel="noreferrer noopener" className="py-2.5">@hagmaxlama</a>
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1" style={{ flex: "1 1 100%" }}>Hagma x Lama, {t("Volume 2")} <PoweredBy /></span>
      </div>
    </footer>
  );
}
