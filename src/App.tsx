import { Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/lib/auth";
import { RequireRole } from "@/components/RequireRole";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Placeholder } from "@/components/site/Placeholder";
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
import Account from "@/pages/Account";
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

export default function App() {
  return (
    <AuthProvider>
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
          <Route path="/account" element={<Account />} />
          <Route path="*" element={<Placeholder title="Page not found" />} />
        </Route>

        <Route path="/sign-in" element={<SignIn />} />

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
          <Route path="fixtures" element={<Fixtures />} />
          <Route path="results" element={<Results />} />
          <Route path="teams" element={<Teams />} />
          <Route path="discipline" element={<Discipline />} />
          <Route path="news" element={<DashNews />} />
          <Route path="news/new" element={<ArticleEdit />} />
          <Route path="news/:id" element={<ArticleEdit />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}
