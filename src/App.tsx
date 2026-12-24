import { Routes, Route } from "react-router-dom";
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

export default function App() {
  return (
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
    </Routes>
  );
}
