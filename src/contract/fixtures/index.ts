import type {
  GameResponse,
  InjuriesResponse,
  LiveResponse,
  PlayerLogResponse,
  SeasonResponse,
} from "../routes";
import type { SourceReading } from "../source";
import type { BoxScore, Freshness, GameState, LineupStint, LiveGame, Play, Player } from "../types";

const updatedAt = "2026-11-14T04:30:00Z";
const freshness: Freshness = {
  updatedAt,
  sources: { kind: "single-source", selected: { name: "Fixture A", updatedAt } },
};

const home = { id: "lal", name: "Los Angeles Lakers", abbreviation: "LAL" };
const away = { id: "sfo", name: "Bay City Comets", abbreviation: "BCC" };

const homePlayers: [Player, Player, Player, Player, Player, Player] = [
  { id: "h1", name: "Avery Reed" },
  { id: "h2", name: "Casey Vale" },
  { id: "h3", name: "Drew Mills" },
  { id: "h4", name: "Quinn Brooks" },
  { id: "h5", name: "Jordan Montgomery-Wellington" },
  { id: "h6", name: "Rowan Bell" },
];
const [scorer, , , , playerOut, playerIn] = homePlayers;
const opponent = { id: "a1", name: "Riley Lane" };

const midThird: LiveGame = {
  ...freshness,
  id: "game-mid-third",
  startsAt: "2026-11-14T03:00:00Z",
  home,
  away,
  status: "live",
  score: { home: 74, away: 69 },
  period: 3,
  clock: 351,
  possession: "away",
  periodScores: [{ home: 25, away: 24 }, { home: 29, away: 25 }, { home: 20, away: 20 }],
};

const closeFinish: LiveGame = {
  ...midThird,
  id: "game-close-finish",
  period: 4,
  clock: 0,
  status: "final",
  score: { home: 104, away: 102 },
  possession: null,
  periodScores: [
    { home: 25, away: 24 }, { home: 29, away: 25 }, { home: 24, away: 28 }, { home: 26, away: 25 },
  ],
};

const blowout: LiveGame = {
  ...closeFinish,
  id: "game-blowout",
  score: { home: 128, away: 90 },
  periodScores: [
    { home: 35, away: 24 }, { home: 33, away: 20 }, { home: 32, away: 22 }, { home: 28, away: 24 },
  ],
};

const lastGame = {
  id: closeFinish.id,
  home,
  away,
  startsAt: closeFinish.startsAt,
  status: closeFinish.status,
  score: closeFinish.score,
};
const nextGame = { id: "game-next", home: away, away: home, startsAt: "2026-11-16T01:00:00Z",
  status: "scheduled", score: null } as const;

const boxScore: BoxScore = {
  home: homePlayers.map((player, index) => ({
    player,
    starter: index < 5,
    stats: index === 0
      ? { minutes: 27, points: 20, rebounds: 6, assists: 4, steals: 1, blocks: 0, turnovers: 2,
        fieldGoals: { made: 7, attempted: 13 }, threePointers: { made: 3, attempted: 6 },
        freeThrows: { made: 3, attempted: 4 } }
      : {},
  })),
  away: [{ player: opponent, starter: true, stats: { points: 18 } }],
};

const midThirdShot: Play = {
  id: "shot-mid-third", kind: "shot", team: "home", player: scorer, period: 3, clock: 351,
  points: 2, scoreAfter: midThird.score, possession: "away", description: "Avery Reed makes a jump shot",
};

const closePlays: Play[] = [
  { ...midThirdShot, id: "close-1", period: 4, clock: 38, team: "away", player: opponent,
    points: 3, scoreAfter: { home: 101, away: 102 }, possession: "home", description: "Riley Lane makes a three" },
  { ...midThirdShot, id: "close-2", period: 4, clock: 4, points: 3,
    scoreAfter: closeFinish.score, description: "Avery Reed makes the go-ahead three" },
];

const longPlays: Play[] = Array.from({ length: 150 }, (_, index) => ({
  id: `play-${index + 1}`,
  kind: "other",
  team: null,
  player: null,
  period: Math.floor(index / 60) + 1,
  clock: 720 - (index % 60 + 1) * 12,
  points: 0,
  scoreAfter: null,
  possession: null,
  description: "Play stopped",
}));
longPlays.push(midThirdShot);

const season: SeasonResponse = {
  ...freshness,
  team: home,
  roster: [scorer, playerIn, playerOut],
  record: { wins: 8, losses: 4 },
  conference: "West",
  standings: [{ team: away, seed: 1, wins: 9, losses: 3 }, { team: home, seed: 2, wins: 8, losses: 4 }],
  schedule: [lastGame, nextGame],
  trends: [
    { month: "2026-10", netRating: 2.1, offensiveRank: 11, defensiveRank: 13, pace: 99.5, threePointers: { made: 96, attempted: 277 } },
    { month: "2026-11", netRating: 5.3, offensiveRank: 7, defensiveRank: 9, pace: 101.2, threePointers: { made: 58, attempted: 149 } },
  ],
};

const playerLog: PlayerLogResponse = {
  ...freshness,
  player: scorer,
  games: [18, 26, 14, 32, 21, 0, 23, 29, 20, 25].map((points, index) => ({
    gameId: `log-game-${index + 1}`,
    date: `2026-11-${String(index + 1).padStart(2, "0")}`,
    opponent: away,
    side: index % 2 === 0 ? "home" : "away",
    stats: { points, minutes: index === 5 ? 0 : 33, rebounds: index % 7, assists: index % 5,
      plusMinus: index - 4, usagePct: index === 5 ? 0 : 21 + index,
      threePointers: { made: index === 5 ? 0 : index % 4, attempted: index === 5 ? 0 : 7 } },
  })),
};

export const injuryChange = {
  before: { ...freshness, reports: [{ player: scorer, team: home, status: "questionable", detail: null, updatedAt }] },
  after: { ...freshness, reports: [{ player: scorer, team: home, status: "out",
    detail: "Ankle soreness", updatedAt: "2026-11-14T04:31:00Z" }],
    updatedAt: "2026-11-14T04:31:00Z",
    sources: { kind: "single-source", selected: { name: "Fixture A", updatedAt: "2026-11-14T04:31:00Z" } } },
} satisfies { before: InjuriesResponse; after: InjuriesResponse };

const alternateTime = "2026-11-14T04:29:54Z";
const { sources: midThirdSources, updatedAt: midThirdTime, ...initialState } = midThird;
export const disagreeingSources = {
  first: initialState,
  second: {
    ...initialState,
    score: { home: 76, away: 69 },
    clock: 357,
    periodScores: [{ home: 25, away: 24 }, { home: 29, away: 25 }, { home: 22, away: 20 }],
  },
  firstReading: midThirdSources.selected,
  secondReading: { name: "Fixture B", updatedAt: alternateTime },
} satisfies { first: GameState; second: GameState; firstReading: SourceReading; secondReading: SourceReading };

const disagreement = {
  ...midThird,
  updatedAt: midThirdTime,
  sources: {
    kind: "compared",
    selected: disagreeingSources.firstReading,
    other: disagreeingSources.secondReading,
    disagreements: [
      { field: "score.home", selectedValue: 74, otherValue: 76 },
      { field: "clock", selectedValue: 351, otherValue: 357 },
    ],
  },
} satisfies LiveGame;

export const lineupStints = [
  { team: "home", playerIds: ["h1", "h2", "h3", "h4", "h5"], startsAt: 0, endsAt: 1440,
    pointsFor: 2, pointsAgainst: 0, possessionsFor: 1, possessionsAgainst: 0 },
  { team: "home", playerIds: ["h1", "h2", "h3", "h4", "h6"], startsAt: 1440, endsAt: 2880,
    pointsFor: 0, pointsAgainst: 3, possessionsFor: null, possessionsAgainst: null },
] satisfies LineupStint[];

export interface ContractFixture {
  live: LiveResponse;
  game: GameResponse;
  season: SeasonResponse;
  playerLog: PlayerLogResponse;
  injuries: InjuriesResponse;
}

function scenario<Game extends LiveGame>(game: Game, plays: Play[] = [], scores: BoxScore | null = boxScore) {
  const metadata = { updatedAt: game.updatedAt, sources: game.sources };
  return {
    live: { ...metadata, game, lastGame, nextGame },
    game: { ...metadata, game, plays, boxScore: scores },
    season,
    playerLog,
    injuries: injuryChange.before,
  } satisfies ContractFixture;
}

export const fixtures = {
  "mid-third": scenario(midThird, [midThirdShot]),
  "close-finish": scenario(closeFinish, closePlays),
  blowout: scenario(blowout, [{ ...midThirdShot, id: "blowout-1", period: 4, clock: 60, scoreAfter: blowout.score }]),
  "no-game": { ...scenario(closeFinish, closePlays), live: { ...freshness, game: null, lastGame, nextGame } },
  "long-feed": scenario(midThird, longPlays),
  zero: scenario({ ...midThird, period: 1, clock: 720, score: { home: 0, away: 0 }, periodScores: [] }, [],
    { home: [{ player: scorer, starter: true, stats: { minutes: 0, points: 0 } }], away: [] }),
  sparse: {
    ...scenario(midThird, [], null),
    season: { ...season, roster: [], record: null, conference: null, standings: [], schedule: [], trends: [] },
    playerLog: { ...playerLog, games: [] },
    injuries: { ...freshness, reports: [] },
  },
  missing: scenario({ ...midThird, clock: null, possession: null, periodScores: [null] }),
  disagreement: scenario(disagreement, [midThirdShot]),
  "injury-change": { ...scenario(midThird, [midThirdShot]), injuries: injuryChange.after },
  lineups: scenario({
    ...closeFinish, id: "game-lineups", score: { home: 2, away: 3 },
    periodScores: [{ home: 2, away: 0 }, { home: 0, away: 0 }, { home: 0, away: 0 }, { home: 0, away: 3 }],
  }, [
    { ...midThirdShot, id: "lineup-shot-1", period: 1, clock: 700, scoreAfter: { home: 2, away: 0 } },
    { ...midThirdShot, id: "lineup-sub-1", kind: "substitution", period: 3, clock: 720, player: playerIn,
      playerOut, points: 0, possession: null, scoreAfter: { home: 2, away: 0 }, description: "Rowan Bell replaces Jordan Montgomery-Wellington" },
    { ...midThirdShot, id: "lineup-shot-2", period: 4, clock: 100, team: "away", player: opponent,
      points: 3, scoreAfter: { home: 2, away: 3 }, possession: "home", description: "Riley Lane makes a three" },
  ], { home: boxScore.home.map((row) => ({ ...row, stats: {} })), away: [] }),
} satisfies Record<string, ContractFixture>;

export type FixtureName = keyof typeof fixtures;
