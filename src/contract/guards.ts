import { crossCheckFields } from "./source";
import type {
  GameResponse,
  InjuriesResponse,
  LiveResponse,
  PlayerLogResponse,
  SeasonResponse,
} from "./routes";
import { injuryStatuses, type GameState, type LineupStint, type LiveGame, type PlayerStats } from "./types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const isText = (value: unknown): value is string => typeof value === "string";
const isNumber = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const isCount = (value: unknown): value is number => isNumber(value) && Number.isInteger(value) && value >= 0;
const isPositiveCount = (value: unknown): value is number => isCount(value) && value > 0;
const isSide = (value: unknown) => value === "home" || value === "away";

type Check = (value: unknown) => boolean;
const nullable = (value: unknown, check: Check) => value === null || check(value);
const list = (value: unknown, check: Check) => Array.isArray(value) && value.every(check);

function isTeam(value: unknown) {
  return isPlayer(value) && isText(value.abbreviation);
}

function isPlayer(value: unknown): value is Record<string, unknown> & { id: string; name: string } {
  return isRecord(value) && isText(value.id) && isText(value.name);
}

function isScore(value: unknown) {
  return isRecord(value) && isCount(value.home) && isCount(value.away);
}

function isSummary(value: unknown) {
  return isRecord(value)
    && isText(value.id) && isText(value.startsAt)
    && isTeam(value.home) && isTeam(value.away)
    && (value.status === "scheduled" || value.status === "live"
      || value.status === "final" || value.status === "postponed")
    && nullable(value.score, isScore);
}

function isSourceReading(value: unknown) {
  return isRecord(value) && isText(value.name) && isText(value.updatedAt);
}

function isDisagreement(value: unknown) {
  if (!isRecord(value) || !crossCheckFields.some((field) => field === value.field)) return false;
  const check = value.field === "finalResult" ? isSide
    : value.field === "clock" ? isNonNegative : value.field === "period" ? isPositiveCount : isCount;
  return nullable(value.selectedValue, check) && nullable(value.otherValue, check);
}

function hasFreshness(value: Record<string, unknown>) {
  const { sources } = value;
  return isText(value.updatedAt) && isRecord(sources) && isSourceReading(sources.selected)
    && (sources.kind === "single-source"
      || (sources.kind === "compared" && isSourceReading(sources.other) && list(sources.disagreements, isDisagreement)));
}

function isNonNegative(value: unknown) {
  return isNumber(value) && value >= 0;
}

export function isGameState(value: unknown): value is GameState {
  return isRecord(value) && isSummary(value)
    && nullable(value.period, isPositiveCount) && nullable(value.clock, isNonNegative)
    && nullable(value.possession, isSide)
    && list(value.periodScores, (score) => nullable(score, isScore));
}

export function isLiveGame(value: unknown): value is LiveGame {
  return isRecord(value) && hasFreshness(value) && isGameState(value);
}

function isPlay(value: unknown) {
  if (!isRecord(value) || !isText(value.id) || !isPositiveCount(value.period)
      || !nullable(value.clock, isNonNegative) || !isText(value.description)
      || !nullable(value.scoreAfter, isScore) || !nullable(value.possession, isSide)
      || !nullable(value.player, isPlayer)) return false;

  switch (value.kind) {
    case "shot":
      return isSide(value.team) && isCount(value.points);
    case "substitution":
      return isSide(value.team) && nullable(value.playerOut, isPlayer) && value.points === 0;
    case "other":
      return nullable(value.team, isSide) && value.points === 0;
    default:
      return false;
  }
}

function isShootingLine(value: unknown) {
  return isRecord(value) && isCount(value.made) && isCount(value.attempted) && value.made <= value.attempted;
}

const statChecks = {
  minutes: isNonNegative,
  points: isCount,
  rebounds: isCount,
  assists: isCount,
  steals: isCount,
  blocks: isCount,
  turnovers: isCount,
  plusMinus: isNumber,
  usagePct: (value: unknown) => isNumber(value) && value >= 0 && value <= 100,
  fieldGoals: isShootingLine,
  threePointers: isShootingLine,
  freeThrows: isShootingLine,
} satisfies Record<keyof PlayerStats, Check>;

function isStats(value: unknown) {
  return isRecord(value)
    && Object.entries(statChecks).every(([key, check]) => !(key in value) || check(value[key]));
}

function isBoxScoreRow(value: unknown) {
  return isRecord(value) && isPlayer(value.player) && isStats(value.stats)
    && (value.starter === null || typeof value.starter === "boolean");
}

function isBoxScore(value: unknown) {
  return isRecord(value) && list(value.home, isBoxScoreRow) && list(value.away, isBoxScoreRow);
}

function isTeamRecord(value: unknown) {
  return isRecord(value) && isCount(value.wins) && isCount(value.losses);
}

function isStanding(value: unknown) {
  return isRecord(value) && isTeamRecord(value) && isPositiveCount(value.seed) && isTeam(value.team);
}

function isTrend(value: unknown) {
  return isRecord(value) && isText(value.month) && nullable(value.netRating, isNumber)
    && nullable(value.offensiveRank, isPositiveCount) && nullable(value.defensiveRank, isPositiveCount)
    && nullable(value.pace, isNonNegative) && nullable(value.threePointers, isShootingLine);
}

function isPlayerGame(value: unknown) {
  return isRecord(value) && isText(value.gameId) && isText(value.date)
    && isTeam(value.opponent) && isSide(value.side) && isStats(value.stats);
}

function isInjuryReport(value: unknown) {
  return isRecord(value) && isPlayer(value.player) && isTeam(value.team)
    && (value.status === null || injuryStatuses.some((status) => status === value.status))
    && nullable(value.detail, isText) && isText(value.updatedAt);
}

export function isLineupStint(value: unknown): value is LineupStint {
  return isRecord(value) && isSide(value.team)
    && Array.isArray(value.playerIds) && value.playerIds.length === 5
    && value.playerIds.every(isText) && new Set(value.playerIds).size === 5
    && isNumber(value.startsAt) && value.startsAt >= 0
    && isNumber(value.endsAt) && value.endsAt > value.startsAt
    && isCount(value.pointsFor) && isCount(value.pointsAgainst)
    && nullable(value.possessionsFor, isCount) && nullable(value.possessionsAgainst, isCount);
}

export function isLiveResponse(value: unknown): value is LiveResponse {
  return isRecord(value) && hasFreshness(value) && nullable(value.game, isLiveGame)
    && nullable(value.lastGame, isSummary) && nullable(value.nextGame, isSummary);
}

export function isGameResponse(value: unknown): value is GameResponse {
  return isRecord(value) && hasFreshness(value) && isLiveGame(value.game)
    && nullable(value.boxScore, isBoxScore) && list(value.plays, isPlay);
}

export function isSeasonResponse(value: unknown): value is SeasonResponse {
  return isRecord(value) && hasFreshness(value) && isTeam(value.team)
    && nullable(value.record, isTeamRecord) && nullable(value.conference, isText)
    && list(value.roster, isPlayer) && list(value.standings, isStanding) && list(value.schedule, isSummary) && list(value.trends, isTrend);
}

export function isPlayerLogResponse(value: unknown): value is PlayerLogResponse {
  return isRecord(value) && hasFreshness(value) && isPlayer(value.player) && list(value.games, isPlayerGame);
}

export function isInjuriesResponse(value: unknown): value is InjuriesResponse {
  return isRecord(value) && hasFreshness(value) && list(value.reports, isInjuryReport);
}
