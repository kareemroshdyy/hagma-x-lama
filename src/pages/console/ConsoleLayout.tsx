import { useEffect, useState } from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { useLang } from "@/lib/i18n";

export function ConsoleLayout() {
  const { user, signOut } = useAuth();
  const { lang, setLang, t } = useLang();
  const navigate = useNavigate();
  const [online, setOnline] = useState(typeof navigator === "undefined" ? true : navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);

  return (
    <div className="min-h-screen" style={{ background: "var(--ground)", color: "var(--text)" }}>
      <header className="sticky top-0 z-30" style={{ background: "var(--orange)" }}>
        <div className="mx-auto flex h-14 max-w-[560px] items-center gap-3 px-4">
          <Link to="/console" className="text-sm font-black" style={{ color: "var(--ink)" }}>{t("Match console")}</Link>
          <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold" style={{ background: online ? "rgba(28,52,71,.14)" : "var(--live)", color: online ? "var(--ink)" : "var(--text)" }}>
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: online ? "#1f7a3d" : "var(--text)", display: "inline-block" }} />
            {online ? t("Synced") : t("Offline")}
          </span>
          <button onClick={() => setLang(lang === "en" ? "ar" : "en")} className="ms-auto text-sm font-bold" style={{ color: "var(--ink)", fontFamily: lang === "en" ? "var(--font-ar)" : "var(--font-sans)" }}>{lang === "en" ? "عربي" : "EN"}</button>
          {user && (
            <button onClick={async () => { await signOut(); navigate("/sign-in"); }} className="rounded-full px-3 py-1.5 text-xs font-bold" style={{ background: "var(--ink)", color: "var(--text)" }}>
              {t("Sign out")}
            </button>
          )}
        </div>
      </header>
      <main className="mx-auto w-full max-w-[560px] px-4 py-4"><Outlet /></main>
    </div>
  );
}
