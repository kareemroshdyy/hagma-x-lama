import { useNavigate } from "react-router-dom";
import { useLang } from "@/lib/i18n";

/** A round "go back" control, as on the app screens. Uses browser history. */
export function BackButton({ className = "" }: { className?: string }) {
  const navigate = useNavigate();
  const { t } = useLang();
  return (
    <button onClick={() => navigate(-1)} className={`flex items-center gap-2 self-start text-sm font-bold ${className}`} style={{ color: "var(--text)" }}>
      <span className="grid h-9 w-9 place-items-center rounded-full" style={{ background: "var(--raised)" }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="rtl:-scale-x-100"><path d="M15 5l-7 7 7 7" /></svg>
      </span>
      {t("Back")}
    </button>
  );
}
