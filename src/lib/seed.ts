// Deterministic seed dataset for the Hagma x Lama platform.
//
// This feeds two things from one source:
//   1) the public site when Supabase is not configured (instant preview), and
//   2) the Supabase seed script that populates the real database.
//
// Match timings are anchored to "now" so the demo always shows a live match,
// recent results and upcoming fixtures. Everything else is derived from events.

import type {
  Article,
  Lineup,
  Match,
  MatchEvent,
  Player,
  Position,
  Team,
  Tournament,
} from "./types";

export interface SeedData {
  tournament: Tournament;
  teams: Team[];
  players: Player[];
  matches: Match[];
  lineups: Lineup[];
  events: MatchEvent[];
  articles: Article[];
}

// --- tiny deterministic RNG (mulberry32) ------------------------------------
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const DAY = 24 * 60 * 60 * 1000;
const MIN = 60 * 1000;

// --- static inputs ----------------------------------------------------------
// Forty teams, twenty in each group. Each team wears its own kit (1..40, set by
// order below) with its own khayameya background pattern.
const TEAM_DEFS: { name: string; short: string; group: "A" | "B" }[] = [
  // Group A (kits 1–20)
  { name: "Desert Falcons", short: "FAL", group: "A" },
  { name: "Nile Sharks", short: "SHK", group: "A" },
  { name: "Cairo Lions", short: "LIO", group: "A" },
  { name: "Giza Eagles", short: "EAG", group: "A" },
  { name: "Maadi Stars", short: "MAA", group: "A" },
  { name: "Zamalek Kings", short: "ZMK", group: "A" },
  { name: "Heliopolis Hawks", short: "HEL", group: "A" },
  { name: "Shubra Bulls", short: "SHB", group: "A" },
  { name: "Dokki Dragons", short: "DOK", group: "A" },
  { name: "Nasr Scorpions", short: "NSR", group: "A" },
  { name: "Rehab Rockets", short: "RHB", group: "A" },
  { name: "Mohandessin Mavericks", short: "MOH", group: "A" },
  { name: "Sayeda Spartans", short: "SAY", group: "A" },
  { name: "Garden Gladiators", short: "GDN", group: "A" },
  { name: "Abbassia Arrows", short: "ABB", group: "A" },
  { name: "Agouza Owls", short: "AGZ", group: "A" },
  { name: "Haram Panthers", short: "HRM", group: "A" },
  { name: "Faisal Foxes", short: "FSL", group: "A" },
  { name: "Manial Comets", short: "MNL", group: "A" },
  { name: "Zeitoun Vipers", short: "ZTN", group: "A" },
  // Group B (kits 21–40)
  { name: "Delta Wolves", short: "WLV", group: "B" },
  { name: "Coastal Cobras", short: "COB", group: "B" },
  { name: "Sinai Serpents", short: "SIN", group: "B" },
  { name: "Luxor Titans", short: "TIT", group: "B" },
  { name: "Aswan Pharaohs", short: "ASW", group: "B" },
  { name: "Alexandria Waves", short: "ALX", group: "B" },
  { name: "Mansoura Lancers", short: "MAN", group: "B" },
  { name: "Tanta Tigers", short: "TAN", group: "B" },
  { name: "Suez Storm", short: "SUZ", group: "B" },
  { name: "Ismailia Dolphins", short: "ISM", group: "B" },
  { name: "Port Said Pirates", short: "PRT", group: "B" },
  { name: "Fayoum Phoenix", short: "FAY", group: "B" },
  { name: "Minya Mustangs", short: "MNY", group: "B" },
  { name: "Assiut Cheetahs", short: "ASY", group: "B" },
  { name: "Sohag Stallions", short: "SOH", group: "B" },
  { name: "Qena Crusaders", short: "QEN", group: "B" },
  { name: "Beni Suef Bears", short: "BNS", group: "B" },
  { name: "Damietta Gulls", short: "DMT", group: "B" },
  { name: "Hurghada Rays", short: "HRG", group: "B" },
  { name: "Siwa Nomads", short: "SIW", group: "B" },
];

// Shirt colours cycle through the brand palette (the kit pattern carries the
// real look; these are just the team's accent pair).
const PALETTE: [string, string][] = [
  ["#a81f27", "#8c2a1d"], ["#f59c24", "#e0702b"], ["#edce51", "#d9822b"], ["#99bfe0", "#1f5f80"],
  ["#0a7a3b", "#5cb35a"], ["#073f5e", "#1c3447"], ["#f5edaa", "#edce51"], ["#c4302f", "#8c2a1d"],
];

const FIRST_NAMES = [
  "Omar", "Youssef", "Ahmed", "Mahmoud", "Karim", "Hassan", "Mostafa", "Ali",
  "Khaled", "Tarek", "Amir", "Seif", "Ziad", "Marwan", "Fares", "Nour",
  "Adham", "Ramy", "Sherif", "Hazem", "Bassel", "Tamer", "Wael", "Sami",
  "Ibrahim", "Fady", "Hady", "Zein", "Kareem", "Mido", "Salah", "Gamal",
];
const LAST_NAMES = [
  "Hassan", "Ibrahim", "Mansour", "Fahmy", "Ragab", "Sobhy", "Nasser", "Zaki",
  "Lotfy", "Shawky", "Gaber", "Saleh", "Farouk", "Hamdy", "Kamal", "Attia",
  "Rizk", "Darwish", "Habib", "Sadek", "Ashraf", "Fathy", "Nabil", "Galal",
];

const POSITIONS: Position[] = ["GK", "DEF", "DEF", "MID", "MID", "FWD", "FWD", "MID"];

// --- id helpers (stable, readable) ------------------------------------------
const teamId = (i: number) => `team-${i + 1}`;
const playerId = (t: number, p: number) => `player-${t + 1}-${p + 1}`;
const matchId = (i: number) => `match-${i + 1}`;

export function buildSeed(now: number = Date.now()): SeedData {
  const rand = rng(20270208); // Ramadan 2027 start, for flavour
  const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];

  // Teams ---------------------------------------------------------------
  const teams: Team[] = TEAM_DEFS.map((d, i) => ({
    id: teamId(i),
    name: d.name,
    shortName: d.short,
    slug: slugify(d.name),
    logo: null,
    colors: { primary: PALETTE[i % PALETTE.length][0], secondary: PALETTE[i % PALETTE.length][1] },
    group: d.group,
    captainPlayerId: playerId(i, 0),
    kit: i + 1, // each team wears its own kit (1..40)
  }));

  // Players + squads ----------------------------------------------------
  const players: Player[] = [];
  const usedNames = new Set<string>();
  teams.forEach((team, ti) => {
    for (let pi = 0; pi < 8; pi++) {
      let name = `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
      let guard = 0;
      while (usedNames.has(name) && guard++ < 50) {
        name = `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
      }
      usedNames.add(name);
      players.push({
        id: playerId(ti, pi),
        teamId: team.id,
        displayName: name,
        slug: slugify(name) + "-" + team.shortName.toLowerCase(),
        photo: null,
        position: POSITIONS[pi],
        shirtNumber: pi + 1,
        publicProfile: true,
      });
    }
  });

  const playersByTeam = (id: string) => players.filter((p) => p.teamId === id);

  // Matches -------------------------------------------------------------
  // Group fixtures: a round-robin (circle method) over each group of 20, capped
  // to a handful of matchdays so every team has played and has games to come.
  const GROUP_ROUNDS = 5;
  const roundRobin = (count: number, rounds: number): [number, number][][] => {
    let order = Array.from({ length: count }, (_, i) => i);
    const out: [number, number][][] = [];
    for (let r = 0; r < rounds; r++) {
      const pairs: [number, number][] = [];
      for (let i = 0; i < count / 2; i++) pairs.push([order[i], order[count - 1 - i]]);
      out.push(pairs);
      const rest = order.slice(1);
      rest.unshift(rest.pop()!); // rotate all but the first
      order = [order[0], ...rest];
    }
    return out;
  };
  const groupTeams = (g: "A" | "B") => teams.filter((t) => t.group === g);

  const matches: Match[] = [];
  const officials = ["Hesham Awad", "Nader Fouad", "Rami Sabry", "Khaled Deab"];
  const pitches = ["Pitch 1", "Pitch 2"];

  let mi = 0;
  // Matchday ri: ri 0..2 in the past (finished), 3 today, 4 tomorrow.
  (["A", "B"] as const).forEach((g) => {
    const gt = groupTeams(g);
    roundRobin(gt.length, GROUP_ROUNDS).forEach((round, ri) => {
      const base = now + (ri - 3) * DAY;
      round.forEach(([a, b], slot) => {
        const hour = 17 + Math.floor(slot / pitches.length); // 17..21 across two pitches
        const kickoff = new Date(base).setHours(hour, (slot % pitches.length) * 30, 0, 0);
        matches.push({
          id: matchId(mi),
          tournamentId: "t-hxl-v2",
          stage: "group",
          group: g,
          round: ri + 1,
          label: `Matchday ${ri + 1}`,
          homeTeamId: gt[a].id,
          awayTeamId: gt[b].id,
          kickoff: new Date(kickoff).toISOString(),
          pitch: pitches[slot % pitches.length],
          officialName: officials[mi % officials.length],
          status: "scheduled",
          period: "pre",
          clockMinute: null,
          statusReason: null,
        });
        mi++;
      });
    });
  });

  // Knockouts (placeholders filled once groups complete) ----------------
  const makeKo = (
    stage: Match["stage"],
    label: string,
    home: string,
    away: string,
    kickoff: number,
    pitch: string,
  ): Match => ({
    id: matchId(mi++),
    tournamentId: "t-hxl-v2",
    stage,
    group: null,
    round: 1,
    label,
    homeTeamId: home,
    awayTeamId: away,
    kickoff: new Date(kickoff).toISOString(),
    pitch,
    officialName: officials[0],
    status: "scheduled",
    period: "pre",
    clockMinute: null,
    statusReason: null,
  });

  // Semifinal pairings are provisional until groups settle; seed with
  // plausible qualifiers (A1 v B2, B1 v A2). These will show as the bracket.
  const tomorrow7 = new Date(now + DAY).setHours(19, 0, 0, 0);
  const tomorrow830 = new Date(now + DAY).setHours(20, 30, 0, 0);
  const dayAfter8 = new Date(now + 2 * DAY).setHours(20, 0, 0, 0);
  const dayAfter6 = new Date(now + 2 * DAY).setHours(18, 0, 0, 0);
  // Group A = teams 0..19, Group B = teams 20..39. Provisional: A1 v B2, B1 v A2.
  const semi1 = makeKo("semi", "Semi-final 1", teamId(0), teamId(21), tomorrow7, "Pitch 1");
  const semi2 = makeKo("semi", "Semi-final 2", teamId(20), teamId(1), tomorrow830, "Pitch 1");
  const third = makeKo("third_place", "Third place", teamId(1), teamId(21), dayAfter6, "Pitch 1");
  const final = makeKo("final", "Final", teamId(0), teamId(20), dayAfter8, "Pitch 1");
  matches.push(semi1, semi2, third, final);

  // --- Lineups + events for played/live matches ------------------------
  const lineups: Lineup[] = [];
  const events: MatchEvent[] = [];
  let evId = 0;

  const addLineup = (m: Match, teamId_: string) => {
    const squad = playersByTeam(teamId_);
    squad.forEach((p, idx) => {
      lineups.push({
        matchId: m.id,
        teamId: teamId_,
        playerId: p.id,
        role: idx < 6 ? "starter" : "substitute",
        isGoalkeeper: p.position === "GK",
        isCaptain: idx === 0,
      });
    });
  };

  const scorerPool = (teamId_: string) =>
    playersByTeam(teamId_).filter((p) => p.position !== "GK");

  // Decide which matches are played. MD1 & MD2 finished. MD3: first match
  // live, others scheduled for later today.
  const addGoals = (m: Match, teamId_: string, count: number, liveMinuteCap?: number) => {
    const pool = scorerPool(teamId_);
    const kickoffMs = new Date(m.kickoff).getTime();
    for (let i = 0; i < count; i++) {
      const scorer = pool[Math.floor(rand() * pool.length)];
      const assistCandidates = pool.filter((p) => p.id !== scorer.id);
      const hasAssist = rand() > 0.35;
      const assist = hasAssist
        ? assistCandidates[Math.floor(rand() * assistCandidates.length)]
        : null;
      const maxMin = liveMinuteCap ?? 50;
      const minute = 1 + Math.floor(rand() * maxMin);
      const r = rand();
      const goalKind =
        r > 0.9 ? "penalty" : r > 0.82 ? "free_kick" : "open_play";
      events.push({
        id: `event-${evId++}`,
        matchId: m.id,
        type: "goal",
        teamId: teamId_,
        playerId: scorer.id,
        assistPlayerId: assist?.id ?? null,
        goalKind,
        minute,
        recordedBy: null,
        cancelled: false,
        createdAt: new Date(kickoffMs + minute * MIN).toISOString(),
      });
    }
  };

  const addCards = (m: Match, teamId_: string, yellows: number, reds: number) => {
    const pool = playersByTeam(teamId_);
    const kickoffMs = new Date(m.kickoff).getTime();
    for (let i = 0; i < yellows; i++) {
      const pl = pool[Math.floor(rand() * pool.length)];
      const minute = 10 + Math.floor(rand() * 40);
      events.push({
        id: `event-${evId++}`,
        matchId: m.id,
        type: "yellow_card",
        teamId: teamId_,
        playerId: pl.id,
        assistPlayerId: null,
        goalKind: null,
        minute,
        recordedBy: null,
        cancelled: false,
        createdAt: new Date(kickoffMs + minute * MIN).toISOString(),
      });
    }
    for (let i = 0; i < reds; i++) {
      const pl = pool[Math.floor(rand() * pool.length)];
      const minute = 30 + Math.floor(rand() * 20);
      events.push({
        id: `event-${evId++}`,
        matchId: m.id,
        type: "red_card",
        teamId: teamId_,
        playerId: pl.id,
        assistPlayerId: null,
        goalKind: null,
        minute,
        recordedBy: null,
        cancelled: false,
        createdAt: new Date(kickoffMs + minute * MIN).toISOString(),
      });
    }
  };

  const groupMatches = matches.filter((m) => m.stage === "group");
  const liveMatch = groupMatches.find((m) => m.round === 4 && m.group === "A"); // one live tonight
  groupMatches.forEach((m) => {
    const slotLive = m === liveMatch;
    const played = m.round <= 3 || slotLive; // matchdays 1–3 finished
    if (!played) {
      // upcoming — leave as scheduled
      return;
    }
    addLineup(m, m.homeTeamId);
    addLineup(m, m.awayTeamId);

    if (slotLive) {
      m.status = "live";
      m.period = "second_half";
      m.clockMinute = 34;
      m.kickoff = new Date(now - 34 * MIN).toISOString();
      addGoals(m, m.homeTeamId, 2, 34);
      addGoals(m, m.awayTeamId, 1, 34);
      addCards(m, m.homeTeamId, 1, 0);
    } else {
      m.status = "finished";
      m.period = "full_time";
      const hg = Math.floor(rand() * 5);
      const ag = Math.floor(rand() * 5);
      addGoals(m, m.homeTeamId, hg);
      addGoals(m, m.awayTeamId, ag);
      addCards(m, m.homeTeamId, rand() > 0.5 ? 1 : 0, rand() > 0.9 ? 1 : 0);
      addCards(m, m.awayTeamId, rand() > 0.5 ? 1 : 0, rand() > 0.92 ? 1 : 0);
    }
  });

  // Articles ------------------------------------------------------------
  const articles: Article[] = [
    {
      id: "article-1",
      slug: "volume-2-kicks-off-in-ramadan",
      title: "Volume 2 kicks off: forty teams, one trophy",
      excerpt:
        "The second edition of Hagma x Lama returns bigger, with two groups of twenty and a knockout finish under the floodlights.",
      body:
        "Hagma x Lama Volume 2 is here. Forty teams split into two groups of twenty, " +
        "with the best advancing to the knockouts. Every goal, card " +
        "and result lands on this site live — no more asking for the score.\n\n" +
        "Follow your team, predict the scores and climb the leaderboard.",
      cover: null,
      category: "news",
      status: "published",
      publishTime: new Date(now - 3 * DAY).toISOString(),
      pinned: true,
      linkedTeamIds: [],
      linkedPlayerIds: [],
      linkedMatchIds: [],
      authorName: "Organizers",
    },
    {
      id: "article-2",
      slug: "matchday-1-roundup",
      title: "Matchday 1 roundup: Falcons soar, Wolves stumble",
      excerpt:
        "A breathless opening night delivered goals at both ends. Here is everything you missed.",
      body:
        "The opening matchday set the tone. The Desert Falcons looked sharp up front, " +
        "while the Delta Wolves will want to forget a difficult start.\n\n" +
        "Plenty still to play for as the groups take shape.",
      cover: null,
      category: "report",
      status: "published",
      publishTime: new Date(now - 2 * DAY + 3 * 60 * MIN).toISOString(),
      pinned: false,
      linkedTeamIds: [teamId(0), teamId(4)],
      linkedPlayerIds: [],
      linkedMatchIds: [],
      authorName: "Editorial",
    },
    {
      id: "article-3",
      slug: "knockouts-in-sight",
      title: "Who needs what: the qualification picture",
      excerpt:
        "With one matchday to go in the groups, the race for the semi-finals is wide open.",
      body:
        "It comes down to the final round of group games. Form guides, head-to-heads " +
        "and goal difference could all decide who makes the last four.",
      cover: null,
      category: "preview",
      status: "published",
      publishTime: new Date(now - 4 * 60 * MIN).toISOString(),
      pinned: false,
      linkedTeamIds: [],
      linkedPlayerIds: [],
      linkedMatchIds: [],
      authorName: "Editorial",
    },
  ];

  const tournament: Tournament = {
    id: "t-hxl-v2",
    name: "Hagma x Lama",
    volume: 2,
    startDate: "2027-02-08",
    endDate: "2027-02-22",
    format: "Six-a-side · two groups · knockouts",
    rules: {
      winPoints: 3,
      drawPoints: 1,
      lossPoints: 0,
      tieBreakers: [
        "head_to_head",
        "goal_difference",
        "goals_for",
        "fewest_card_points",
        "drawing_of_lots",
      ],
      yellowCardPoints: 1,
      redCardPoints: 3,
      yellowsForSuspension: 2,
      yellowsClearedAfterGroups: true,
      walkoverScore: [3, 0],
      squadSize: 8,
      startersOnPitch: 6,
      substitutes: 2,
      minPlayersToStart: 4,
    },
  };

  return { tournament, teams, players, matches, lineups, events, articles };
}

// Module-level singleton so every server render shares one coherent dataset.
let cached: SeedData | null = null;
export function getSeed(): SeedData {
  if (!cached) cached = buildSeed();
  return cached;
}
