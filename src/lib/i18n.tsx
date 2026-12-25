import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import dict from "./ar.json";

export type Lang = "en" | "ar";

const KIT: Record<string, string> = dict as Record<string, string>;

/* App-specific strings not covered by the kit dictionary (Egyptian Arabic). */
const EXTRA: Record<string, string> = {
  // nav / chrome
  "Account": "حسابك",
  "Staff sign in": "دخول الطاقم",
  "Staff sign-in": "دخول الطاقم",
  "Switch to Arabic": "بالعربي",
  "Switch to English": "English",
  "Preview data": "بيانات تجريبية",
  // shell / home (final design)
  "Open menu": "افتح القائمة",
  "Team or player": "فريق أو لاعب",
  "Sign in": "دخول",
  "Following": "بتتابع",
  "Tournament": "البطولة",
  "Groups A and B": "مجموعتي أ و ب",
  "Round of 16": "دور الـ16",
  "Team of the round": "فريق الجولة",
  "What teams need": "اللي الفرق محتاجاه",
  "Awards": "الجوايز",
  "Cairo time": "بتوقيت القاهرة",
  // web-app
  "My team": "فريقي",
  "Alerts": "التنبيهات",
  "Pick your team": "اختار فريقك",
  "Its matches come first, and it sends your alerts.": "مبارياته بتيجي الأول، وبيوصّلك تنبيهاته.",
  "Pick a team to follow. Its matches come first, and it sends your alerts.": "اختار فريق تتابعه. مبارياته بتيجي الأول، وبيوصّلك تنبيهاته.",
  "See all 40 teams": "شوف الـ40 فريق كلهم",
  "Start": "يلا نبدأ",
  "Skip": "تخطّي",
  "Change": "غيّر",
  "Cancel": "إلغاء",
  "Your team is playing": "فريقك بيلعب",
  "Goal!": "جووون!",
  "alerts": "تنبيهات",
  "Full time": "نهاية المباراة",
  "Both teams": "الفريقين",
  "10 minutes before": "قبلها بعشر دقايق",
  "When it is confirmed": "أول ما يتأكد",
  "Final score": "النتيجة النهائية",
  "When voting opens": "أول ما التصويت يفتح",
  "Pick your team to get its alerts.": "اختار فريقك علشان يوصّلك تنبيهاته.",
  "Install the app to get these as notifications.": "نزّل التطبيق علشان توصلك كإشعارات.",
  // referee console
  "Match console": "كونسول الماتش",
  "Synced": "متزامن",
  "Sign out": "تسجيل خروج",
  "My matches": "ماتشاتي",
  "Every match in the tournament.": "كل ماتشات البطولة.",
  "Only matches assigned to you.": "الماتشات المسندة ليك بس.",
  "No matches assigned to you yet.": "لسه مفيش ماتشات متسندة ليك.",
  "Check lineups": "راجع التشكيلات",
  "Ready to start": "جاهز للبداية",
  "In progress": "شغّال دلوقتي",
  "Submitted": "اترفع",
  "Syncing": "بيتزامن",
  "Offline — saved on this device": "أوفلاين — متسجّل على الجهاز ده",
  "Not synced": "مش متزامن",
  "Not started": "لسه مابدأش",
  "Kick off": "ابدأ الماتش",
  "Match cannot be played": "الماتش مش هيتلعب",
  "Goal": "جون",
  "Card": "كارت",
  "Start 2nd half": "ابدأ الشوط التاني",
  "Full-time": "نهاية الماتش",
  "Abandon": "إيقاف",
  "Undo": "تراجع",
  "Submit result": "ارفع النتيجة",
  "Result submitted. Only an organizer can correct it now.": "النتيجة اترفعت. المنظّم بس يقدر يعدّلها دلوقتي.",
  "All events": "كل الأحداث",
  "assist": "صناعة",
  "Delete": "امسح",
  "Who scored?": "مين اللي سجّل؟",
  "Open play": "لعب مفتوح",
  "Free kick": "ضربة حرة",
  "Own goal": "جون في مرماه",
  "Penalty": "بلنتي",
  "Scored by (opponent)": "سجّله (الخصم)",
  "Scorer": "الهدّاف",
  "Assist (optional)": "صناعة (اختياري)",
  "Who gets the card?": "مين اللي خد الكارت؟",
  "Yellow": "أصفر",
  "Red": "أحمر",
  "Player": "اللاعب",
  "Record": "سجّل",
  "Why is it not played?": "ليه مش هيتلعب؟",
  "Play later. Predictions open again.": "هيتلعب بعدين. التوقّعات بتفتح تاني.",
  "Started, but could not finish.": "بدأ بس ماقدرش يكمّل.",
  "3-0, with no goals credited to players.": "٣-٠، من غير أهداف تتحسب للاعبين.",
  "Winner, for a walkover": "الفايز، في حالة الانسحاب",
  "Reason, needed": "السبب، مطلوب",
  "What happened": "اللي حصل",
  "Save status": "احفظ الحالة",
  "First half": "الشوط الأول",
  "Second half": "الشوط التاني",
  "Extra time": "وقت إضافي",
  "Penalties": "ضربات ترجيح",
  // lineup pitch
  "Show on each player": "اعرض على كل لاعب",
  "Live rating": "التقييم المباشر",
  "Full profile": "الملف الكامل",
  "On the bench": "على الدكة",
  "Also tonight": "الليلة كمان",
  "Road to the final": "الطريق للنهائي",
  "The path to the final. Fixtures fill in as teams qualify.": "الطريق للنهائي. المباريات بتتملّى لما الفرق تتأهل.",
  "Semi-finals": "نصف النهائي",
  "Third-place play-off": "تحديد المركز التالت",
  "To be decided": "لسه متحدّدش",
  "Sent off": "طُرد",
  "Substitute": "بديل",
  // shoot-out
  "Shoot-out": "ركلات الترجيح",
  "After extra time": "بعد الوقت الإضافي",
  "won": "كسب",
  "on penalties": "بركلات الترجيح",
  "win the shoot-out": "كسبوا ركلات الترجيح",
  "Shoot-out goals decide the winner. They do not count in the match score or the scorer lists.": "أهداف الترجيح بتحدّد الفايز بس. مش بتتحسب في نتيجة الماتش ولا في قوايم الهدافين.",
  "To penalties": "لركلات الترجيح",
  "kicks do not change it": "الركلات مش بتغيّرها",
  "Next kick": "الركلة الجاية",
  "Kick": "ركلة",
  "Scored": "سجّل",
  "Missed": "ضيّع",
  // fan games
  "Predict every scoreline, vote for the player of the match, and climb the fan leaderboard.": "احزر كل نتيجة، صوّت لرجل الماتش، واطلع في ترتيب المشجعين.",
  "Join the game": "انضم للعبة",
  "Your points so far": "نقاطك لحد دلوقتي",
  "No open fixtures right now. Check back before the next round.": "مفيش ماتشات مفتوحة دلوقتي. ارجع قبل الجولة الجاية.",
  "Right winner & goal difference": "الفايز وفرق الأهداف صح",
  "Right winner only": "الفايز بس صح",
  "Wrong result": "نتيجة غلط",
  "pts": "نقطة",
  "Locked at kick-off": "اتقفل عند البداية",
  "Update": "عدّل",
  "Sign in to predict": "سجّل دخول علشان تحزر",
  "Points from score predictions across the tournament.": "نقاط من حزر النتايج طول البطولة.",
  "Loading…": "بيحمّل…",
  "No scores yet. Predictions are scored once matches finish.": "لسه مفيش نقاط. الحزر بيتحسب بعد ما الماتشات تخلص.",
  "Make a prediction": "احزر نتيجة",
  "Fan": "مشجّع",
  "Exact": "مظبوط",
  "you": "إنت",
  "Fans' player of the match": "رجل الماتش عند المشجعين",
  "Sign in to vote.": "سجّل دخول علشان تصوّت.",
  "Show all players": "اعرض كل اللاعبين",
  // champion
  "Champions of Volume 2": "أبطال النسخة التانية",
  "The final": "النهائي",
  "Bracket": "الشجرة",
  "How": "إزاي",
  "won it": "كسبوها",
  "Golden boot": "الهداف",
  "Top assister": "أكتر صانع",
  "Best goalkeeper": "أحسن حارس",
  "Best player": "أحسن لاعب",
  "Fair play team": "فريق اللعب النظيف",
  "Best predictor": "أشطر متوقّع",
  "Opens when the fan prediction game launches.": "بيفتح لما لعبة التوقّعات تشتغل.",
  "The champion appears here once the final is played.": "البطل هيظهر هنا بعد ما النهائي يتلعب.",
  "Live now": "مباشر دلوقتي",
  "See the lineup and events": "شوف التشكيل والأحداث",
  "Get goal alerts for your team.": "وصّلك إشعار بالأهداف لفريقك.",
  "Add the app": "نزّل التطبيق",
  "Captains": "الكباتن",
  "More": "المزيد",
  // home
  "Later tonight": "الليلة كمان",
  "Up next": "اللي جاي",
  "Latest results": "آخر النتايج",
  "Star of the night": "نجم الليلة",
  "Call the score": "احزر النتيجة",
  "Full table": "الترتيب كامل",
  "Coming soon": "قريب",
  "See what's coming": "شوف اللي جاي",
  "Predict every scoreline and climb the fan leaderboard — opening this Ramadan.":
    "احزر كل النتايج واطلع فوق في ترتيب المشجعين — بيفتح رمضان ده.",
  "Player photo": "صورة اللاعب",
  "scorer": "هدّاف",
  "goals": "أهداف",
  // matches
  "Upcoming": "لسه هتلعب",
  "Round": "الجولة",
  "All teams": "كل الفرق",
  "All rounds": "كل الجولات",
  "No matches match this filter": "مفيش ماتشات بالفلتر ده",
  "Try a different group or status.": "جرّب مجموعة أو حالة تانية.",
  "Try a different team or round.": "جرّب فريق أو جولة تانية.",
  // table
  "GF": "له",
  "GA": "عليه",
  "Form": "آخر 5",
  "Qualifies for the knockouts": "يتأهّل للإقصائيات",
  "Top 8 go through": "أول 8 يتأهّلوا",
  "Top 8 go to the round of 16": "أول 8 يروحوا دور الـ16",
  "Each team plays 4 group matches. Live scores are counted.": "كل فريق بيلعب 4 ماتشات في المجموعة. النتايج المباشرة بتتحسب.",
  "table": "ترتيب",
  "Level on points?": "متساويين في النقاط؟",
  "Goal difference, then goals scored, most wins, fewest cards, and last a draw.":
    "فرق الأهداف، بعدها الأهداف المسجّلة، أكتر انتصارات، أقل كروت، وآخر حاجة القرعة.",
  // stats
  "Assists": "صناعة",
  "Player stats": "أرقام اللاعيبة",
  "Updated live.": "بيتحدّث مباشر.",
  "Most goals": "أكتر أهداف",
  "number": "رقم",
  "Goals + assists": "أهداف وصناعة",
  "Clean sheets": "شباك نظيفة",
  "Cards": "كروت",
  "Rankings start after kick-off": "الترتيب يبدأ بعد البداية",
  "As soon as matches are played, the leaders appear here.": "أول ما الماتشات تتلعب، المتصدرين يظهروا هنا.",
  // play
  "Free to play · no stakes": "لعب ببلاش · من غير رهان",
  "Score predictions": "توقّعات النتايج",
  "Knockout fantasy": "فانتازي الإقصائيات",
  "How points work": "النقط بتتحسب إزاي",
  "How points will work": "النقط هتتحسب إزاي",
  "Call the score, soon.": "احزر النتيجة، قريب.",
  "Predict every scoreline and climb the fan leaderboard. Predictions open this Ramadan — here's a peek at the fixtures.":
    "احزر كل النتايج واطلع فوق في ترتيب المشجعين. التوقّعات بتفتح رمضان ده — ودي نظرة على الماتشات.",
  // team / player / match
  "Fixtures": "المواعيد",
  "Squad": "اللعيبة",
  "Follow": "تابِع",
  "Wins": "انتصارات",
  "Against": "استقبل",
  "Points": "نقاط",
  "Conceded": "استقبل",
  "Rating": "التقييم",
  "Goal involvement": "المساهمة في الأهداف",
  "Appeared": "شارك",
  "No goals or assists yet.": "لسه مفيش أهداف أو صناعة.",
  "No cards, no suspension.": "مفيش كروت، مفيش إيقاف.",
  "Compare": "قارن",
  "Clean sheet": "شباك نظيفة",
  "Next": "الجاي",
  "Played": "اتلعب",
  "Squad not announced yet": "التشكيلة لسه معلنتش",
  "Match by match": "ماتش ماتش",
  "In this story": "في الخبر ده",
  "Timeline": "الأحداث",
  "Events": "الأحداث",
  "Lineups": "التشكيل",
  "Head-to-head": "المواجهات",
  // match tabs
  "Facts": "وقائع",
  "Lineup": "التشكيل",
  "Player of the match": "نجم الماتش",
  "No events yet.": "لسه مفيش أحداث.",
  "Lineups appear once the official confirms them.": "التشكيل بيظهر أول ما الحكم يأكّده.",
  "Substitutes": "البدلاء",
  "Tonight": "الليلة",
  "Yellow cards": "كروت صفرا",
  "Red cards": "كروت حمرا",
  "From recorded events only — no possession, passes or expected goals.":
    "من الأحداث المسجّلة بس — من غير استحواذ أو تمريرات أو أهداف متوقّعة.",
  "Earlier meetings": "مواجهات سابقة",
  "Knockout match — no group table.": "ماتش إقصائي — مفيش ترتيب مجموعة.",
  "Assist by": "صناعة",
  "Match info": "معلومات الماتش",
  "Kick-off": "البداية",
  "Pitch": "الملعب",
  "Stage": "الدور",
  "Voting opens at full time and stays open for 30 minutes.": "التصويت بيفتح بعد نهاية الماتش ويفضل مفتوح 30 دقيقة.",
  // special matches
  "Walkover": "فوز بالانسحاب",
  "Postponed": "مؤجّل",
  "Abandoned": "اتوقف",
  "win by walkover": "فازوا بالانسحاب",
  "Stopped in minute": "اتوقف في الدقيقة",
  "Who wins?": "مين هيكسب؟",
  "Predict the score before kick-off. An exact score is worth 5 points.": "احزر النتيجة قبل بداية الماتش. النتيجة بالظبط بـ5 نقاط.",
  "Predict the score": "احزر النتيجة",
  "Matches so far": "الماتشات لحد دلوقتي",
  "No matches yet.": "لسه مفيش ماتشات.",
  "Kick-off in": "البداية بعد",
  "day": "يوم",
  "days": "أيام",
  "Predictions": "التوقّعات",
  "New date": "معاد جديد",
  "Your prediction": "توقّعك",
  "What happens next": "هيحصل إيه بعد كده",
  "Table": "الترتيب",
  "Knockouts": "الإقصائيات",
  "FT": "خلص",
  "vs": "ضد",
  // footer / legal / help
  "Privacy": "الخصوصية",
  "Game rules": "قواعد الألعاب",
  "Contact": "تواصل معنا",
  "Page not found": "الصفحة مش موجودة",
  "Go to the home page": "روح للرئيسية",
  "See the matches": "شوف الماتشات",
  "Volume 2": "النسخة التانية",
  "Draft — pending the owner's approval before launch.": "مسودّة — في انتظار موافقة المالك قبل الإطلاق.",
  "The page you were looking for isn't here. It may have moved, or the link was mistyped.":
    "الصفحة اللي بتدوّر عليها مش هنا. يمكن اتنقلت، أو الرابط فيه غلطة.",
};

function translate(lang: Lang, en: string): string {
  if (lang !== "ar" || !en) return en;
  return EXTRA[en] ?? KIT[en] ?? en;
}

interface LangValue {
  lang: Lang;
  dir: "ltr" | "rtl";
  setLang: (l: Lang) => void;
  t: (en: string) => string;
}

const Ctx = createContext<LangValue>({ lang: "en", dir: "ltr", setLang: () => {}, t: (s) => s });

function apply(l: Lang) {
  const el = document.documentElement;
  el.setAttribute("lang", l);
  el.setAttribute("dir", l === "ar" ? "rtl" : "ltr");
}

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>("en");
  useEffect(() => {
    const saved = (localStorage.getItem("hxl-lang") as Lang | null) ?? "en";
    apply(saved);
    setLang(saved);
  }, []);
  const change = (l: Lang) => {
    localStorage.setItem("hxl-lang", l);
    apply(l);
    setLang(l);
  };
  const value: LangValue = {
    lang,
    dir: lang === "ar" ? "rtl" : "ltr",
    setLang: change,
    t: (en: string) => translate(lang, en),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLang() {
  return useContext(Ctx);
}
