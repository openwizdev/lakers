import type {
  BoxScore,
  Freshness,
  GameSummary,
  InjuryReport,
  LiveGame,
  Play,
  PlayerGameLog,
  SeasonSnapshot,
} from "./types";

export interface LiveResponse extends Freshness {
  game: LiveGame | null;
  lastGame: GameSummary | null;
  nextGame: GameSummary | null;
}

export interface GameResponse extends Freshness {
  game: LiveGame;
  boxScore: BoxScore | null;
  /** Chronological order, oldest first. */
  plays: Play[];
}

export type SeasonResponse = SeasonSnapshot & Freshness;
export type PlayerLogResponse = PlayerGameLog & Freshness;

export interface InjuriesResponse extends Freshness {
  reports: InjuryReport[];
}

export interface ApiError {
  error: string;
}

export interface ApiResponses {
  "/api/live": LiveResponse;
  "/api/game/:id": GameResponse;
  "/api/season": SeasonResponse;
  "/api/players/:id/log": PlayerLogResponse;
  "/api/injuries": InjuriesResponse;
}

export type ApiRoute = keyof ApiResponses;

interface CachePolicy {
  cacheSeconds: number;
  liveCacheSeconds?: number;
}

/** Times are in seconds. Use the live override while the game is in progress. */
export const apiRoutes = {
  "/api/live": { cacheSeconds: 120, liveCacheSeconds: 10 },
  "/api/game/:id": { cacheSeconds: 120, liveCacheSeconds: 10 },
  "/api/season": { cacheSeconds: 3600 },
  "/api/players/:id/log": { cacheSeconds: 3600 },
  "/api/injuries": { cacheSeconds: 120 },
} as const satisfies Record<ApiRoute, CachePolicy>;
