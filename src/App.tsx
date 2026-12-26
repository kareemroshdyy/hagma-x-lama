import { Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/lib/auth";
import { FanProvider } from "@/lib/fan-store";
import { RequireRole } from "@/components/RequireRole";
import { ScrollToTop } from "@/components/ScrollToTop";
import ResetPassword from "@/pages/ResetPassword";
import CaptainSquad from "@/pages/captain/CaptainSquad";
import Register from "@/pages/Register";
import { SiteLayout } from "@/components/site/SiteLayout";
import Home from "@/pages/Home";
import Matches from "@/pages/Matches";
import Match from "@/pages/Match";
import Table from "@/pages/Table";
import Bracket from "@/pages/Bracket";
import Stats from "@/pages/Stats";
import Team from "@/pages/Team";
import Player from "@/pages/Player";
import News from "@/pages/News";
import Article from "@/pages/Article";
import Play from "@/pages/Play";
import Predictions from "@/pages/Predictions";
import Fantasy from "@/pages/Fantasy";
import BracketChallenge from "@/pages/BracketChallenge";
import Leagues from "@/pages/Leagues";
import Votes from "@/pages/Votes";
import Supporters from "@/pages/Supporters";
import Badges from "@/pages/Badges";
import Account from "@/pages/Account";
import Privacy from "@/pages/Privacy";
import GameRules from "@/pages/GameRules";
import Champion from "@/pages/Champion";
import Scenarios from "@/pages/Scenarios";
import MyTeam from "@/pages/MyTeam";
import Alerts from "@/pages/Alerts";
import Leaderboard from "@/pages/Leaderboard";
import Awards from "@/pages/Awards";
import TeamRound from "@/pages/TeamRound";
import RatingRules from "@/pages/RatingRules";
import Insights from "@/pages/Insights";
import Help from "@/pages/Help";
import Search from "@/pages/Search";
import Following from "@/pages/Following";
import Media from "@/pages/Media";
import History from "@/pages/History";
import Compare from "@/pages/Compare";
import CaptainForm from "@/pages/CaptainForm";
import NotFound from "@/pages/NotFound";
import SignIn from "@/pages/SignIn";
import { ConsoleLayout } from "@/pages/console/ConsoleLayout";
import { ConsoleHome } from "@/pages/console/ConsoleHome";
import { ConsoleMatchPage } from "@/pages/console/ConsoleMatchPage";
import { DashLayout } from "@/pages/dashboard/DashLayout";
import { Overview } from "@/pages/dashboard/Overview";
import { Fixtures } from "@/pages/dashboard/Fixtures";
import { Results } from "@/pages/dashboard/Results";
import { Teams } from "@/pages/dashboard/Teams";
import { Discipline } from "@/pages/dashboard/Discipline";
import { DashNews } from "@/pages/dashboard/DashNews";
import { ArticleEdit } from "@/pages/dashboard/ArticleEdit";
import { DashSchedule, DashRegistrations, DashSignups, DashSquad, DashDraw, DashImport, DashSettings, DashSponsors, DashReports, DashAccounts, DashAudit, DashAlerts } from "@/pages/dashboard/extras";

export default function App() {
  return (
    <AuthProvider>
      <FanProvider>
      <ScrollToTop />
      <Routes>
        <Route element={<SiteLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/matches" element={<Matches />} />
          <Route path="/match/:id" element={<Match />} />
          <Route path="/table" element={<Table />} />
          <Route path="/bracket" element={<Bracket />} />
          <Route path="/stats" element={<Stats />} />
          <Route path="/team/:slug" element={<Team />} />
          <Route path="/player/:slug" element={<Player />} />
          <Route path="/news" element={<News />} />
          <Route path="/news/:slug" element={<Article />} />
          <Route path="/play" element={<Play />} />
          <Route path="/predictions" element={<Predictions />} />
          <Route path="/fantasy" element={<Fantasy />} />
          <Route path="/bracket-challenge" element={<BracketChallenge />} />
          <Route path="/leagues" element={<Leagues />} />
          <Route path="/votes" element={<Votes />} />
          <Route path="/supporters" element={<Supporters />} />
          <Route path="/badges" element={<Badges />} />
          <Route path="/account" element={<Account />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/rules" element={<GameRules />} />
          <Route path="/champion" element={<Champion />} />
          <Route path="/scenarios" element={<Scenarios />} />
          <Route path="/my-team" element={<MyTeam />} />
          <Route path="/alerts" element={<Alerts />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="/awards" element={<Awards />} />
          <Route path="/team-of-the-round" element={<TeamRound />} />
          <Route path="/rating-rules" element={<RatingRules />} />
          <Route path="/insights" element={<Insights />} />
          <Route path="/help" element={<Help />} />
          <Route path="/search" element={<Search />} />
          <Route path="/following" element={<Following />} />
          <Route path="/media" element={<Media />} />
          <Route path="/history" element={<History />} />
          <Route path="/compare" element={<Compare />} />
          <Route path="/captains" element={<CaptainForm />} />
          <Route path="/register" element={<Register />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route path="/sign-in" element={<SignIn />} />
        <Route path="/join" element={<SignIn />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        <Route
          path="/captain"
          element={
            <RequireRole roles={["captain", "organizer", "owner"]}>
              <CaptainSquad />
            </RequireRole>
          }
        />

        <Route
          path="/console"
          element={
            <RequireRole roles={["match_official", "stats_tracker", "organizer", "owner"]}>
              <ConsoleLayout />
            </RequireRole>
          }
        >
          <Route index element={<ConsoleHome />} />
          <Route path="match/:id" element={<ConsoleMatchPage />} />
        </Route>

        <Route
          path="/dashboard"
          element={
            <RequireRole roles={["organizer", "owner", "news_editor"]}>
              <DashLayout />
            </RequireRole>
          }
        >
          <Route index element={<Overview />} />
          <Route path="schedule" element={<DashSchedule />} />
          <Route path="fixtures" element={<Fixtures />} />
          <Route path="results" element={<Results />} />
          <Route path="registrations" element={<DashRegistrations />} />
          <Route path="signups" element={<DashSignups />} />
          <Route path="teams" element={<Teams />} />
          <Route path="squad" element={<DashSquad />} />
          <Route path="draw" element={<DashDraw />} />
          <Route path="discipline" element={<Discipline />} />
          <Route path="news" element={<DashNews />} />
          <Route path="news/new" element={<ArticleEdit />} />
          <Route path="news/:id" element={<ArticleEdit />} />
          <Route path="alerts" element={<DashAlerts />} />
          <Route path="sponsors" element={<DashSponsors />} />
          <Route path="import" element={<DashImport />} />
          <Route path="reports" element={<DashReports />} />
          <Route path="accounts" element={<DashAccounts />} />
          <Route path="settings" element={<DashSettings />} />
          <Route path="audit" element={<DashAudit />} />
        </Route>
      </Routes>
      </FanProvider>
    </AuthProvider>
  );
}
