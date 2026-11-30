import type { CrossCheck } from "./source";

export type Side = "home" | "away";
export type GameStatus = "scheduled" | "live" | "final" | "postponed";

export interface Team {
  id: string;
  name: string;
  abbreviation: string;
}

export interface Player {
  id: string;
  name: string;
}

export interface Score {
  home: number;
  away: number;
}

export interface Freshness {
  /** ISO timestamp for the selected data. */
  updatedAt: string;
  sources: CrossCheck;
}

export interface GameSummary {
  id: string;
  startsAt: string;
  home: Team;
  away: Team;
  status: GameStatus;
  score: Score | null;
}

export interface GameState extends GameSummary {
  /** One-based period, including overtime. */
  period: number | null;
  /** Seconds remaining in the current period. */
  clock: number | null;
  possession: Side | null;
  periodScores: (Score | null)[];
}

export interface LiveGame extends GameState, Freshness {}

interface PlayState {
  id: string;
  period: number;
  /** Seconds remaining in the current period. */
  clock: number | null;
  description: string;
  scoreAfter: Score | null;
  possession: Side | null;
}

export type Play = PlayState & (
  | { kind: "shot"; team: Side; player: Player | null; points: number }
  | { kind: "substitution"; team: Side; player: Player | null; playerOut: Player | null; points: 0 }
  | { kind: "other"; team: Side | null; player: Player | null; points: 0 }
);

export interface ShootingLine {
  made: number;
  attempted: number;
}

/** Missing stats are omitted. An observed zero is retained. */
export interface PlayerStats {
  minutes?: number;
  points?: number;
  rebounds?: number;
  assists?: number;
  steals?: number;
  blocks?: number;
  turnovers?: number;
  plusMinus?: number;
  /** Percentage on a 0–100 scale. */
  usagePct?: number;
  fieldGoals?: ShootingLine;
  threePointers?: ShootingLine;
  freeThrows?: ShootingLine;
}

export interface BoxScoreRow {
  player: Player;
  starter: boolean | null;
  stats: PlayerStats;
}

export interface BoxScore {
  home: BoxScoreRow[];
  away: BoxScoreRow[];
}

export interface TeamRecord {
  wins: number;
  losses: number;
}

export interface Standing extends TeamRecord {
  team: Team;
  seed: number;
}

export interface TeamTrend {
  month: string;
  netRating: number | null;
  offensiveRank: number | null;
  defensiveRank: number | null;
  pace: number | null;
  threePointers: ShootingLine | null;
}

export interface SeasonSnapshot {
  team: Team;
  record: TeamRecord | null;
  conference: string | null;
  standings: Standing[];
  schedule: GameSummary[];
  trends: TeamTrend[];
  roster: Player[];
}

export interface PlayerGame {
  gameId: string;
  date: string;
  opponent: Team;
  side: Side;
  stats: PlayerStats;
}

export interface PlayerGameLog {
  player: Player;
  /** Chronological order, oldest first. */
  games: PlayerGame[];
}

export interface LineupStint {
  team: Side;
  playerIds: [string, string, string, string, string];
  /** Elapsed game seconds, including overtime. */
  startsAt: number;
  endsAt: number;
  pointsFor: number;
  pointsAgainst: number;
  possessionsFor: number | null;
  possessionsAgainst: number | null;
}

export const injuryStatuses = ["available", "probable", "questionable", "doubtful", "out"] as const;

export interface InjuryReport {
  player: Player;
  team: Team;
  status: (typeof injuryStatuses)[number] | null;
  detail: string | null;
  updatedAt: string;
}

export interface Scoreboard {
  game: GameState | null;
  lastGame: GameSummary | null;
  nextGame: GameSummary | null;
}

export interface GameDetail {
  game: GameState;
  boxScore: BoxScore | null;
}
