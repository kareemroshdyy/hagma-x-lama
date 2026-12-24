import { Routes, Route } from "react-router-dom";
import { SiteLayout } from "@/components/site/SiteLayout";
import Home from "@/pages/Home";
import { Placeholder } from "@/components/site/Placeholder";

export default function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/matches" element={<Placeholder title="Matches" />} />
        <Route path="/match/:id" element={<Placeholder title="Match" />} />
        <Route path="/table" element={<Placeholder title="Table" />} />
        <Route path="/bracket" element={<Placeholder title="Knockouts" />} />
        <Route path="/stats" element={<Placeholder title="Stats" />} />
        <Route path="/team/:slug" element={<Placeholder title="Team" />} />
        <Route path="/player/:slug" element={<Placeholder title="Player" />} />
        <Route path="/news" element={<Placeholder title="News" />} />
        <Route path="/news/:slug" element={<Placeholder title="Article" />} />
        <Route path="/play" element={<Placeholder title="Play" />} />
        <Route path="/account" element={<Placeholder title="Account" />} />
        <Route path="*" element={<Placeholder title="Page not found" />} />
      </Route>
    </Routes>
  );
}
