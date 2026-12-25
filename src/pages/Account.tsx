import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useData } from "@/components/DataProvider";
import { Kit } from "@/components/site/Kit";
import { WebPage, Panel } from "@/components/site/web";
import { useAuth } from "@/lib/auth";
import { useApp } from "@/lib/appmode";
import { useLang } from "@/lib/i18n";
import { supabase } from "@/lib/supabase";
import { teamBySlug } from "@/lib/dataset";
import { fetchLeaderboard } from "@/lib/fan-queries";

export default function Account() {
  const { user, signOut } = useAuth();
  const { dataset: d } = useData();
  const { myTeam } = useApp();
  const { lang, setLang, t } = useLang();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.displayName ?? "");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [rank, setRank] = useState<{ points: number; place: number; total: number } | null>(null);

  useEffect(() => { setName(user?.displayName ?? ""); }, [user]);
  useEffect(() => {
    if (!user) return;
    fetchLeaderboard().then((rows) => {
      const i = rows.findIndex((r) => r.userId === user.id);
      if (i >= 0) setRank({ points: rows[i].points, place: i + 1, total: rows.length });
      else setRank({ points: 0, place: 0, total: rows.length });
    });
  }, [user]);

  const team = myTeam && d ? teamBySlug(d, myTeam) : null;

  if (!user) {
    return (
      <WebPage title="Your account">
        <Panel>
          <p className="m-0 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Sign in to follow a team, save predictions and vote.")}</p>
          <Link to="/join" className="mt-3 inline-block rounded-full px-5 py-2.5 text-sm font-black" style={{ background: "var(--orange)", color: "var(--ink)" }}>{t("Join the game")}</Link>
        </Panel>
        <Panel>
          <p className="m-0 text-sm font-semibold">{t("Match official or organizer?")}</p>
          <Link to="/sign-in" className="mt-2 inline-block text-sm font-bold" style={{ color: "var(--orange)" }}>{t("Staff sign in")} →</Link>
        </Panel>
      </WebPage>
    );
  }

  const saveName = async () => {
    setSaving(true); setSavedMsg(false);
    await supabase.from("profiles").update({ display_name: name.trim() }).eq("id", user.id);
    setSaving(false); setSavedMsg(true);
  };
  const deleteAccount = async () => {
    await supabase.from("predictions").delete().eq("user_id", user.id);
    await supabase.from("potm_votes").delete().eq("user_id", user.id);
    await supabase.from("profiles").update({ display_name: null, followed_team_ids: [] }).eq("id", user.id);
    await signOut();
    navigate("/", { replace: true });
  };

  return (
    <WebPage title="Your account">
      <Panel>
        <h2 className="m-0 mb-3 font-black" style={{ fontSize: 16 }}>{t("About you")}</h2>
        <label className="block text-xs font-bold uppercase tracking-wide" style={{ color: "var(--muted-on-navy)" }}>{t("Name on leaderboards")}</label>
        <input value={name} onChange={(e) => { setName(e.target.value); setSavedMsg(false); }} className="mt-1 h-12 w-full rounded-[12px] px-3 text-sm" style={{ background: "var(--raised)", color: "var(--text)", border: "1px solid var(--navy-line)" }} />
        <p className="mt-1 text-xs" style={{ color: "var(--muted-on-navy)" }}>{t("Other fans see this name.")}</p>
        <label className="mt-3 block text-xs font-bold uppercase tracking-wide" style={{ color: "var(--muted-on-navy)" }}>{t("Email address")}</label>
        <div className="mt-1 flex h-12 items-center rounded-[12px] px-3 text-sm" style={{ background: "var(--raised)", color: "var(--muted-on-navy)", border: "1px solid var(--navy-line)" }}>{user.email ?? "—"}</div>
        <p className="mt-1 text-xs" style={{ color: "var(--muted-on-navy)" }}>{t("Only you and the organizers can see it.")}</p>
        <div className="mt-3 flex items-center gap-3">
          <button onClick={saveName} disabled={saving} className="rounded-full px-5 py-2.5 text-sm font-black disabled:opacity-60" style={{ background: "var(--orange)", color: "var(--ink)" }}>{saving ? t("Saving…") : t("Save changes")}</button>
          {savedMsg && <span className="text-sm font-bold" style={{ color: "#6fd79a" }}>{t("Saved")}</span>}
        </div>
      </Panel>

      <Panel>
        <h2 className="m-0 mb-2 font-black" style={{ fontSize: 16 }}>{t("Language")}</h2>
        <div className="flex gap-1.5">
          {(["en", "ar"] as const).map((l) => (
            <button key={l} onClick={() => setLang(l)} className="rounded-full px-4 py-2 text-sm font-bold" style={{ background: lang === l ? "var(--orange)" : "var(--raised)", color: lang === l ? "var(--ink)" : "var(--muted-on-navy)", fontFamily: l === "ar" ? "var(--font-ar)" : "var(--font-sans)" }}>{l === "en" ? "English" : "العربية"}</button>
          ))}
        </div>
      </Panel>

      <Panel pad={false}>
        <AccountRow to="/my-team" title={t("Your tournament")} value={team ? team.name : t("Pick a team")} kit={team} sub={t("Your team. Tap to change it.")} />
        <AccountRow to="/following" title={t("Following")} value={t("Teams and your latest")} />
        <AccountRow to="/alerts" title={t("Alerts")} value={t("Manage your alerts")} />
        <AccountRow to="/leaderboard" title={t("Fan games")} value={rank && rank.place ? `${rank.points} ${t("points")}, ${t("rank")} ${rank.place} ${t("of")} ${rank.total}` : `${rank?.points ?? 0} ${t("points")}`} />
      </Panel>

      <Panel>
        <h2 className="m-0 mb-1 font-black" style={{ fontSize: 16 }}>{t("Signed in on this phone or laptop")}</h2>
        <button onClick={async () => { await signOut(); navigate("/"); }} className="mt-1 rounded-full px-5 py-2.5 text-sm font-bold" style={{ background: "var(--raised)", color: "var(--text)" }}>{t("Sign out")}</button>
      </Panel>

      <Panel>
        <h2 className="m-0 mb-1 font-black" style={{ fontSize: 16, color: "var(--live)" }}>{t("Delete account")}</h2>
        {!confirming ? (
          <>
            <p className="m-0 mb-2 text-sm" style={{ color: "var(--muted-on-navy)" }}>{t("Your name, email, picks and votes are removed.")}</p>
            <button onClick={() => setConfirming(true)} className="rounded-full px-5 py-2.5 text-sm font-bold" style={{ background: "var(--live)", color: "var(--text)" }}>{t("Delete my account")}</button>
          </>
        ) : (
          <>
            <p className="m-0 mb-2 text-sm font-semibold">{t("Delete everything now? This cannot be undone.")}</p>
            <div className="flex gap-2">
              <button onClick={() => setConfirming(false)} className="rounded-full px-5 py-2.5 text-sm font-bold" style={{ background: "var(--raised)", color: "var(--text)" }}>{t("Keep my account")}</button>
              <button onClick={deleteAccount} className="rounded-full px-5 py-2.5 text-sm font-black" style={{ background: "var(--live)", color: "var(--text)" }}>{t("Yes, delete it")}</button>
            </div>
          </>
        )}
      </Panel>

      <div className="flex gap-4 px-1 text-sm font-bold">
        <Link to="/privacy" style={{ color: "var(--orange)" }}>{t("Privacy")}</Link>
        <Link to="/rules" style={{ color: "var(--orange)" }}>{t("Game rules")}</Link>
        <Link to="/help" style={{ color: "var(--orange)" }}>{t("Help")}</Link>
      </div>
    </WebPage>
  );
}

function AccountRow({ to, title, value, sub, kit }: { to: string; title: string; value: string; sub?: string; kit?: { slug: string; id: string } | null }) {
  return (
    <Link to={to} className="flex items-center gap-3 px-4" style={{ minHeight: 60, borderTop: "1px solid var(--navy-line)", color: "var(--text)" }}>
      {kit && <Kit team={kit} size={30} />}
      <span className="min-w-0 flex-1">
        <span className="block text-xs" style={{ color: "var(--muted-on-navy)" }}>{title}</span>
        <span className="block truncate font-semibold">{value}</span>
        {sub && <span className="block text-xs" style={{ color: "var(--muted-on-navy)" }}>{sub}</span>}
      </span>
      <span style={{ color: "var(--muted-on-navy)" }}>›</span>
    </Link>
  );
}
