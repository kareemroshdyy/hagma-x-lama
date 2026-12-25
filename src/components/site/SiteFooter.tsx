import { Link } from "react-router-dom";
import { asset } from "@/lib/asset";
import { useLang } from "@/lib/i18n";
import { useMainSponsor } from "@/components/site/MainSponsor";

const NIGHT = "#0b3346";
const CARD = "#fbf6e0";

function Moon() {
  return (
    <svg width="54" height="54" viewBox="0 0 54 54" aria-hidden className="block">
      <path d="M38 6a22 22 0 1 0 0 42A26 26 0 0 1 38 6z" fill="#f3e9a8" />
    </svg>
  );
}

function Goal() {
  return (
    <svg width="120" height="64" viewBox="0 0 120 64" aria-hidden className="block">
      <g fill="none" stroke="#dbe9f2" strokeWidth="2">
        <path d="M6 62V8h108v54" />
        {[22, 38, 54, 70, 86, 102].map((x) => <path key={x} d={`M${x} 8V62`} />)}
        {[22, 36, 50].map((y) => <path key={y} d={`M6 ${y}h108`} />)}
      </g>
    </svg>
  );
}

/** Rich brand footer: a Ramadan night band (string lights, moon, a ball arcing
 *  from the cannon into the goal) with the main-sponsor card, then the pitch
 *  section with the games / rules / contact columns, the emblem and the campaign
 *  line. */
export function SiteFooter() {
  const { t } = useLang();
  const sponsor = useMainSponsor();

  const games: [string, string][] = [
    ["Predictions", "/predictions"], ["Knockout fantasy", "/fantasy"], ["Bracket challenge", "/bracket-challenge"],
    ["Votes", "/votes"], ["Leaderboard", "/leaderboard"],
  ];
  const rules: [string, string][] = [["Game rules", "/rules"], ["How ratings work", "/rating-rules"], ["Privacy", "/privacy"]];

  return (
    <footer style={{ background: "var(--ground)" }}>
      {/* ---- Night band ---- */}
      <div className="relative overflow-hidden" style={{ background: NIGHT, minHeight: 210 }}>
        <img src={asset("brand/graphics/string-lights.svg")} alt="" aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-8 w-full object-cover" />
        <div aria-hidden className="pointer-events-none absolute" style={{ top: 44, insetInlineEnd: "7%" }}><Moon /></div>

        {/* ball arc from the cannon to the goal */}
        <svg aria-hidden viewBox="0 0 1000 150" preserveAspectRatio="none" className="pointer-events-none absolute" style={{ top: 44, insetInlineStart: 0, width: "100%", height: 110 }}>
          <path d="M120 120 Q500 -30 880 90" fill="none" stroke="#edce51" strokeWidth="4" strokeLinecap="round" strokeDasharray="2 14" />
        </svg>
        <img src={asset("brand/graphics/ball.svg")} alt="" aria-hidden className="pointer-events-none absolute" style={{ top: 48, insetInlineStart: "42%", width: 34, height: 34 }} />

        {/* khayameya strip near the base, with cannon + goal sitting on it */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0" style={{ bottom: 0, height: 64, background: `url(${asset("brand/graphics/pattern-navy.svg")}) center / 120px 120px` }} />
        <img src={asset("brand/graphics/cannon.svg")} alt="" aria-hidden className="pointer-events-none absolute" style={{ bottom: 30, insetInlineStart: 24, width: 120, height: "auto" }} />
        <div aria-hidden className="pointer-events-none absolute" style={{ bottom: 30, insetInlineEnd: 24 }}><Goal /></div>

        {/* sponsor card */}
        <div className="relative mx-auto flex justify-center px-4" style={{ paddingTop: 54, paddingBottom: 30 }}>
          <div className="w-full max-w-[460px] rounded-[22px] text-center" style={{ background: CARD, border: "3px solid var(--orange)", padding: "18px 24px" }}>
            <div className="text-xs font-bold uppercase tracking-wide" style={{ color: "var(--ink)" }}>{t("Main sponsor")}</div>
            {sponsor?.logo
              ? <img src={sponsor.logo} alt={sponsor.name} className="mx-auto mt-1" style={{ height: 40, maxWidth: 220, objectFit: "contain" }} />
              : <div className="mt-1 text-2xl font-black tracking-wide" style={{ color: "var(--ink)" }}>{sponsor?.name ?? t("[ SPONSOR LOGO ]")}</div>}
          </div>
        </div>
      </div>

      {/* ---- Pitch section ---- */}
      <div className="relative overflow-hidden" style={{ background: "repeating-linear-gradient(90deg, #0c5a39 0 46px, #0e6440 46px 92px)" }}>
        <div className="relative mx-auto w-full max-w-[1100px] px-5 py-10">
          <div className="grid gap-8 lg:grid-cols-[180px_1fr_1fr_1.2fr] lg:items-start">
            {/* emblem */}
            <div className="flex justify-center lg:block">
              <img src={asset("brand/logos/main-logo.webp")} alt="Hagma x Lama" style={{ width: 150, maxWidth: "60%", height: "auto" }} />
            </div>

            {/* Games + Rules: two columns on phone, their own columns on laptop */}
            <div className="grid grid-cols-2 gap-x-6 gap-y-8 lg:contents">
              <nav aria-label={t("Games")} className="flex flex-col gap-3">
                <h2 className="m-0 text-lg font-black" style={{ color: "var(--mustard)" }}>{t("Games")}</h2>
                {games.map(([label, to]) => <Link key={to} to={to} className="font-bold" style={{ color: "var(--text)" }}>{t(label)}</Link>)}
              </nav>
              <nav aria-label={t("Rules")} className="flex flex-col gap-3">
                <h2 className="m-0 text-lg font-black" style={{ color: "var(--mustard)" }}>{t("Rules")}</h2>
                {rules.map(([label, to]) => <Link key={to} to={to} className="font-bold" style={{ color: "var(--text)" }}>{t(label)}</Link>)}
              </nav>
            </div>

            {/* Contact */}
            <div className="flex flex-col gap-3">
              <h2 className="m-0 text-lg font-black" style={{ color: "var(--mustard)" }}>{t("Contact us")}</h2>
              <a href="https://instagram.com/hagmaxlama" target="_blank" rel="noreferrer noopener" className="flex items-center gap-3 rounded-full px-4 py-2.5" style={{ background: "var(--orange)", color: "var(--ink)" }}>
                <IgIcon />
                <span className="leading-tight"><span className="block text-xs font-semibold">{t("Follow us on Instagram")}</span><b className="block">@hagmaxlama</b></span>
              </a>
              <Link to="/help" className="flex items-center gap-3 rounded-full px-4 py-2.5" style={{ background: "var(--cream)", color: "var(--ink)" }}>
                <MailIcon />
                <span className="leading-tight"><span className="block text-xs font-semibold">{t("Send us an email")}</span><b className="block">{t("Get in touch")}</b></span>
              </Link>
            </div>
          </div>

          {/* campaign line + bottom nav */}
          <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
            <b lang="ar" dir="rtl" style={{ fontSize: 40, lineHeight: 1, color: "var(--cream)" }}>لمتنا بتكبر</b>
            <div className="flex flex-col gap-2 text-sm" style={{ color: "var(--muted-on-navy)" }}>
              <span>Hagma x Lama, {t("Volume 2")}, {t("Ramadan 2027")}</span>
              <div className="flex flex-wrap gap-x-5 gap-y-1 font-bold" style={{ color: "var(--text)" }}>
                <Link to="/news">{t("News")}</Link>
                <Link to="/history">{t("History")}</Link>
                <Link to="/captains">{t("Captains")}</Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

function IgIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden className="shrink-0"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none" /></svg>
  );
}
function MailIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden className="shrink-0"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M4 7l8 6 8-6" /></svg>
  );
}
