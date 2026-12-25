import { useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { asset } from "@/lib/asset";
import { useLang } from "@/lib/i18n";
import { useMainSponsor } from "@/components/site/MainSponsor";
import "./site-footer.css";

const TEXT = {
  en: { sponsor: "Main sponsor", games: "Games", rules: "Rules", contact: "Contact us", instagram: "Follow us on Instagram", more: "More pages", line: "Hagma x Lama, Volume 2, Ramadan 2027" },
  ar: { sponsor: "الراعي الرئيسي", games: "الألعاب", rules: "القواعد", contact: "كلمنا", instagram: "تابعنا على إنستجرام", more: "صفحات تانية", line: "هجمة و لمة، النسخة التانية، رمضان 2027" },
};

type Item = { to: string; en: string; ar: string };
const GAMES: Item[] = [
  { to: "/predictions", en: "Predictions", ar: "التوقعات" },
  { to: "/fantasy", en: "Knockout fantasy", ar: "فانتازي الإقصائيات" },
  { to: "/bracket-challenge", en: "Bracket challenge", ar: "تحدي الإقصائيات" },
  { to: "/votes", en: "Votes", ar: "التصويت" },
  { to: "/leaderboard", en: "Leaderboard", ar: "المتصدرين" },
];
const RULES: Item[] = [
  { to: "/rules", en: "Game rules", ar: "قواعد الألعاب" },
  { to: "/rating-rules", en: "How ratings work", ar: "التقييم بيتحسب إزاي" },
  { to: "/privacy", en: "Privacy", ar: "الخصوصية" },
];
const MORE: Item[] = [
  { to: "/news", en: "News", ar: "الأخبار" },
  { to: "/history", en: "History", ar: "التاريخ" },
  { to: "/captains", en: "Captains", ar: "الكباتن" },
];

const INSTAGRAM = "hagmaxlama";

export function SiteFooter() {
  const { lang } = useLang();
  const L: "en" | "ar" = lang === "ar" ? "ar" : "en";
  const t = TEXT[L];
  const sponsorRow = useMainSponsor();
  const sponsor = sponsorRow?.logo ? { name: sponsorRow.name, logo: sponsorRow.logo } : undefined;
  const [shooting, setShooting] = useState(false);

  const list = (items: Item[]) => (
    <ul>
      {items.map((item) => <li key={item.to}><Link to={item.to}>{item[L]}</Link></li>)}
    </ul>
  );

  const sceneStyle: CSSProperties = {
    // base-aware background images (Vite base path handled by asset()).
    ["--hxl-lights" as string]: `url(${asset("footer/lights.svg")})`,
    ["--hxl-pattern" as string]: `url(${asset("footer/pattern.svg")})`,
  };

  return (
    <footer className="hxl-footer" lang={L} dir={L === "ar" ? "rtl" : "ltr"}>
      <div
        className={shooting ? "hxl-scene is-shooting" : "hxl-scene"}
        style={sceneStyle}
        onPointerEnter={() => setShooting(true)}
        onClick={() => setShooting(true)}
        onAnimationEnd={(e) => { if (e.animationName.startsWith("hxl-shot")) setShooting(false); }}
      >
        <div className="hxl-boards" />
        <div className="hxl-touchline" />
        <div className="hxl-stage">
          <img className="hxl-moon" src={asset("footer/moon.svg")} alt="" />
          <img className="hxl-goal" src={asset("footer/goal.svg")} alt="" />
          <svg className="hxl-trail hxl-trail--narrow" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden><path d="M21 72Q53 -23 87 72" /></svg>
          <svg className="hxl-trail hxl-trail--wide" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden><path d="M17.2 60Q51.5 -31 86 70" /></svg>
          {sponsor && (
            <div className="hxl-sponsor">
              <small>{t.sponsor}</small>
              <img src={sponsor.logo} alt={sponsor.name} />
            </div>
          )}
          <span className="hxl-cannon"><img src={asset("footer/cannon.svg")} alt="" /></span>
          <img className="hxl-ball" src={asset("footer/ball.svg")} alt="" />
        </div>
      </div>

      <div className="hxl-pitch">
        <div className="hxl-inner">
          <div className="hxl-grid">
            <Link className="hxl-logo" to="/">
              <img src={asset("footer/logo-night.webp")} width={840} height={750} alt="Hagma x Lama" />
            </Link>
            <nav className="hxl-games" aria-label={t.games}>
              <h2>{t.games}</h2>
              {list(GAMES)}
            </nav>
            <nav aria-label={t.rules}>
              <h2>{t.rules}</h2>
              {list(RULES)}
            </nav>
            <section className="hxl-contact">
              <h2>{t.contact}</h2>
              <a className="hxl-button hxl-button--instagram" href={`https://www.instagram.com/${INSTAGRAM}`} target="_blank" rel="noopener noreferrer">
                <Icon><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4.2" /><path d="M17 7v.01" /></Icon>
                <span><span>{t.instagram}</span><bdi>@{INSTAGRAM}</bdi></span>
              </a>
            </section>
          </div>
          <div className="hxl-end">
            <strong className="hxl-slogan" lang="ar" dir="rtl">لمتنا بتكبر</strong>
            <div className="hxl-small">
              <span>{t.line}</span>
              <nav aria-label={t.more}>
                {MORE.map((item) => <Link key={item.to} to={item.to}>{item[L]}</Link>)}
              </nav>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{children}</svg>
  );
}
