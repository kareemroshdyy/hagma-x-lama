import { Link } from "react-router-dom";
import { PageShell } from "@/components/site/PageShell";
import { useLang } from "@/lib/i18n";

/** Page not found (Release 1) — shown for every wrong or deleted address. */
export default function NotFound() {
  const { t } = useLang();
  return (
    <PageShell color="brick" width="reading" title="Page not found" eyebrow="404">
      <p className="text-[15px] leading-relaxed text-text-muted">
        {t("The page you were looking for isn't here. It may have moved, or the link was mistyped.")}
      </p>
      <div className="flex flex-wrap gap-3">
        <Link to="/" className="hx-btn hx-btn-orange">{t("Go to the home page")}</Link>
        <Link to="/matches" className="hx-btn hx-btn-paper">{t("See the matches")}</Link>
      </div>
    </PageShell>
  );
}
