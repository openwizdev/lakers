import type { PlayerGameLog, SeasonSnapshot } from "../../contract/types";

/** A player stat a trend can read from a game log. */
export type PlayerStat = "points" | "rebounds" | "assists" | "threePointersMade" | "minutes" | "usagePct";

export type InsightKind = "recent-form" | "hit-rate" | "minutes" | "usage" | "team-pace" | "team-defense";

/** One game (or, for a team trend, one month) an insight used, oldest first. */
export interface InsightGame {
  id: string;
  label: string;
  value: number;
}

interface InsightBase {
  kind: InsightKind;
  /** The player's or team's name. */
  subject: string;
  /** A short card title, such as "Points, last 5". */
  title: string;
  /** One plain sentence. Never a tip. */
  sentence: string;
  games: InsightGame[];
}

export interface AverageTrend extends InsightBase {
  status: "trend";
  kind: "recent-form" | "minutes" | "usage";
  stat: PlayerStat;
  recent: number;
  season: number;
  /** `recent - season`. */
  change: number;
}

export interface HitRateTrend extends InsightBase {
  status: "trend";
  kind: "hit-rate";
  stat: PlayerStat;
  threshold: number;
  hits: number;
  /** Percentage on a 0–100 scale. */
  rate: number;
}

export interface TeamTrendInsight extends InsightBase {
  status: "trend";
  kind: "team-pace" | "team-defense";
  /** The latest month's value: a pace, or a defensive rank. */
  latest: number;
  previous: number;
  /** Positive is better: a faster pace, or a rank closer to first. */
  change: number;
}

/** Too few games for a trend: the card says so instead. */
export interface ShortInsight extends InsightBase {
  status: "short";
  needed: number;
}

export type Insight = AverageTrend | HitRateTrend | TeamTrendInsight | ShortInsight;

export const recentWindow = 5;
export const minSeasonGames = 8;
export const hitRateWindow = 10;
export const minHitRateGames = 5;
export const minMonths = 2;

/** Words an insight never uses: it is a trend, not a tip. */
export const tipWords = /\b(?:pick|picks|tip|tips|lock|locks|bet|bets|wager|parlay|odds|hammer|smash|guaranteed?|sure thing)\b/i;

export function recentForm(_log: PlayerGameLog, _stat: PlayerStat = "points"): Insight {
  throw new Error("not built");
}
export function minutesTrend(_log: PlayerGameLog): Insight {
  throw new Error("not built");
}
export function usageTrend(_log: PlayerGameLog): Insight {
  throw new Error("not built");
}
export function hitRate(_log: PlayerGameLog, _stat: PlayerStat, _threshold: number): Insight {
  throw new Error("not built");
}
export function paceTrend(_season: SeasonSnapshot): Insight {
  throw new Error("not built");
}
export function defenseTrend(_season: SeasonSnapshot): Insight {
  throw new Error("not built");
}
export function playerInsights(_log: PlayerGameLog, _threshold: number): Insight[] {
  throw new Error("not built");
}
export function teamInsights(_season: SeasonSnapshot): Insight[] {
  throw new Error("not built");
}
