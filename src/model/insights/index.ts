import type { PlayerGameLog, PlayerStats, SeasonSnapshot, TeamTrend } from "../../contract/types";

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

/** The source has no numbers for this trend at all, such as a season with no monthly trends: not a short sample. */
export interface UnavailableInsight extends InsightBase {
  status: "unavailable";
}

export type Insight = AverageTrend | HitRateTrend | TeamTrendInsight | ShortInsight | UnavailableInsight;

export const recentWindow = 5;
export const minSeasonGames = 8;
export const hitRateWindow = 10;
export const minHitRateGames = 5;
export const minMonths = 2;

/** Words an insight never uses: it is a trend, not a tip. */
export const tipWords = /\b(?:pick|picks|tip|tips|lock|locks|bet|bets|wager|parlay|odds|hammer|smash|guaranteed?|sure thing)\b/i;

const statWords: Record<PlayerStat, { noun: string; title: string; unit: string }> = {
  points: { noun: "points", title: "Points", unit: "" },
  rebounds: { noun: "rebounds", title: "Rebounds", unit: "" },
  assists: { noun: "assists", title: "Assists", unit: "" },
  threePointersMade: { noun: "threes made", title: "Threes", unit: "" },
  minutes: { noun: "minutes", title: "Minutes", unit: "" },
  usagePct: { noun: "usage rate", title: "Usage", unit: "%" },
};

const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October",
  "November", "December"];

function statValue(stats: PlayerStats, stat: PlayerStat): number | undefined {
  return stat === "threePointersMade" ? stats.threePointers?.made : stats[stat];
}

/** The games a player played with this stat recorded, oldest first. A zero-minute game was not played. */
function playedGames(log: PlayerGameLog, stat: PlayerStat): InsightGame[] {
  return log.games.flatMap((game) => {
    const value = statValue(game.stats, stat);
    if (value === undefined || game.stats.minutes === 0) return [];
    return [{ id: game.gameId, label: game.date.slice(5), value }];
  });
}

const average = (games: readonly InsightGame[]) => games.reduce((sum, g) => sum + g.value, 0) / games.length;
const one = (value: number) => (Math.round(value * 10) / 10).toFixed(1);

/** 1st, 2nd, 3rd, 4th, 11th, 22nd. */
export function ordinal(n: number): string {
  const teen = n % 100 >= 11 && n % 100 <= 13;
  const suffix = teen ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th";
  return `${n}${suffix}`;
}

function shortSentence(needed: number, have: number, unit: "games" | "months"): string {
  const noun = unit === "games" ? "games" : "months";
  return `Not enough games yet: this trend needs ${needed} ${noun} with stats, and there ${have === 1 ? "is" : "are"} ${have}.`;
}

function short(base: Omit<InsightBase, "sentence">, needed: number, unit: "games" | "months" = "games"): ShortInsight {
  return { ...base, status: "short", needed, sentence: shortSentence(needed, base.games.length, unit) };
}

function averageTrend(log: PlayerGameLog, stat: PlayerStat, kind: AverageTrend["kind"]): Insight {
  const words = statWords[stat];
  const games = playedGames(log, stat);
  const base = { kind, subject: log.player.name, title: `${words.title}, last ${recentWindow}`, games };
  if (games.length < minSeasonGames) return short(base, minSeasonGames);
  const recent = average(games.slice(-recentWindow));
  const season = average(games);
  const change = recent - season;
  const shown = (value: number) => `${one(value)}${words.unit}`;
  const direction = one(Math.abs(change)) === "0.0" ? "level with"
    : `${change > 0 ? "up" : "down"} ${one(Math.abs(change))} from`;
  const sentence = `${log.player.name}: ${words.noun} averaged ${shown(recent)} in the last ${recentWindow} games, `
    + `${direction} the season average of ${shown(season)} (${games.length} games).`;
  return { ...base, status: "trend", kind, stat, recent, season, change, sentence };
}

/** A player's last five games against their season average for one stat. */
export function recentForm(log: PlayerGameLog, stat: PlayerStat = "points"): Insight {
  return averageTrend(log, stat, "recent-form");
}

/** A change in minutes: the last five games against the season. */
export function minutesTrend(log: PlayerGameLog): Insight {
  return averageTrend(log, "minutes", "minutes");
}

/** A change in usage rate: the last five games against the season. */
export function usageTrend(log: PlayerGameLog): Insight {
  return averageTrend(log, "usagePct", "usage");
}

/** How often a player reached `threshold` of a stat in their last ten played games. */
export function hitRate(log: PlayerGameLog, stat: PlayerStat, threshold: number): Insight {
  const words = statWords[stat];
  const games = playedGames(log, stat).slice(-hitRateWindow);
  const base = { kind: "hit-rate" as const, subject: log.player.name, title: `${threshold}+ ${words.noun}`, games };
  if (games.length < minHitRateGames) return short(base, minHitRateGames);
  const hits = games.filter((g) => g.value >= threshold).length;
  const rate = (hits / games.length) * 100;
  const sentence = `${log.player.name} reached ${threshold}${words.unit} ${words.noun} in ${hits} of the last `
    + `${games.length} games (${Math.round(rate)}%).`;
  return { ...base, status: "trend", stat, threshold, hits, rate, sentence };
}

function months(season: SeasonSnapshot, read: (trend: TeamTrend) => number | null): InsightGame[] {
  return season.trends.flatMap((trend) => {
    const value = read(trend);
    if (value === null) return [];
    const name = monthNames[Number(trend.month.slice(5, 7)) - 1] ?? trend.month;
    return [{ id: trend.month, label: name.slice(0, 3), value }];
  });
}

const monthName = (game: InsightGame) => monthNames.find((name) => name.startsWith(game.label)) ?? game.id;

function teamTrend(season: SeasonSnapshot, kind: TeamTrendInsight["kind"]): Insight {
  const pace = kind === "team-pace";
  const games = months(season, pace ? (t) => t.pace : (t) => t.defensiveRank);
  const base = { kind, subject: season.team.name, title: `${season.team.abbreviation} ${pace ? "pace" : "defense"}`, games };
  if (games.length === 0) return { ...base, status: "unavailable", sentence: "Monthly team trends are not available yet." };
  if (games.length < minMonths) return short(base, minMonths, "months");
  const [before, last] = games.slice(-2) as [InsightGame, InsightGame];
  const change = pace ? last.value - before.value : before.value - last.value;
  const name = season.team.name;
  const sentence = pace
    ? `${name} played at a pace of ${one(last.value)} in ${monthName(last)}, ${
      one(Math.abs(change)) === "0.0" ? "level with" : `${change > 0 ? "up" : "down"} ${one(Math.abs(change))} from`
    } ${monthName(before)}.`
    : `${name} ranked ${ordinal(last.value)} in defense in ${monthName(last)}, ${
      change === 0 ? "the same as in" : `${change > 0 ? "up" : "down"} ${Math.abs(change)} ${Math.abs(change) === 1 ? "place" : "places"} from`
    } ${monthName(before)}.`;
  return { ...base, status: "trend", latest: last.value, previous: before.value, change, sentence };
}

/** The team's pace in its latest month with numbers against the month before. */
export function paceTrend(season: SeasonSnapshot): Insight {
  return teamTrend(season, "team-pace");
}

/** The team's defensive rank in its latest month with numbers against the month before. */
export function defenseTrend(season: SeasonSnapshot): Insight {
  return teamTrend(season, "team-defense");
}

/** A player's cards, in order: recent points, hit rate at `threshold` points, usage, minutes. */
export function playerInsights(log: PlayerGameLog, threshold: number): Insight[] {
  return [recentForm(log, "points"), hitRate(log, "points", threshold), usageTrend(log), minutesTrend(log)];
}

/** The team's cards, in order: pace, defense. */
export function teamInsights(season: SeasonSnapshot): Insight[] {
  return [paceTrend(season), defenseTrend(season)];
}
