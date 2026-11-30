import type { GameResponse } from "../../contract/routes";
import type { LineupStint, Play, Side } from "../../contract/types";

/** A lineup with fewer minutes together than this is a small sample. */
export const smallSampleMinutes = 5;

export interface StintInput {
  side: Side;
  /** The side's five starters' player ids. */
  starters: readonly string[];
  /** Chronological order, oldest first. */
  plays: readonly Play[];
  /** Elapsed game seconds at which the last stint ends. */
  endsAt: number;
}

export function buildStints(_input: StintInput): LineupStint[] {
  return [];
}

export function gameStints(_game: GameResponse, _side: Side): LineupStint[] {
  return [];
}

export interface Lineup {
  team: Side;
  playerIds: LineupStint["playerIds"];
  seconds: number;
  pointsFor: number;
  pointsAgainst: number;
  plusMinus: number;
  possessions: number | null;
  offensiveRating: number | null;
  defensiveRating: number | null;
  netRating: number | null;
  smallSample: boolean;
}

export function summarize(_stints: readonly LineupStint[]): Lineup[] {
  return [];
}

export interface Closer {
  lineup: Lineup;
  reason: string;
}

export function closers(_lineups: readonly Lineup[]): Closer[] {
  return [];
}
