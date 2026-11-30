import type {
  GameDetail,
  InjuryReport,
  Play,
  PlayerGameLog,
  Scoreboard,
  SeasonSnapshot,
  Side,
} from "./types";

export const crossCheckFields = ["score.home", "score.away", "period", "clock", "finalResult"] as const;

export interface SourceReading {
  name: string;
  updatedAt: string;
}

interface ComparedValues {
  "score.home": number | null;
  "score.away": number | null;
  period: number | null;
  clock: number | null;
  finalResult: Side | null;
}

type ComparedField = (typeof crossCheckFields)[number];

export type Disagreement = {
  [Field in ComparedField]: {
    field: Field;
    selectedValue: ComparedValues[Field];
    otherValue: ComparedValues[Field];
  }
}[ComparedField];

/** Selected is the source whose data the API returns. */
export type CrossCheck =
  | { kind: "single-source"; selected: SourceReading }
  | { kind: "compared"; selected: SourceReading; other: SourceReading; disagreements: Disagreement[] };

export type SourceResult<Data> =
  | { kind: "available"; updatedAt: string; data: Data }
  | { kind: "not-available" };

export const notAvailable = { kind: "not-available" } as const;

/**
 * Adapters normalize provider data here. Failures may reject the promise.
 * Game and player IDs use ESPN's ID space, including nested IDs in results.
 * Secondary adapters resolve provider IDs internally and return unavailable
 * for lookups they cannot match. Unresolved optional player references are null.
 */
export interface Source {
  readonly name: string;
  /** The requested calendar date in YYYY-MM-DD format. */
  scoreboard(date: string): Promise<SourceResult<Scoreboard>>;
  game(id: string): Promise<SourceResult<GameDetail>>;
  /** Chronological order, oldest first, including events at the same clock. */
  plays(id: string): Promise<SourceResult<Play[]>>;
  season(): Promise<SourceResult<SeasonSnapshot>>;
  playerLog(id: string): Promise<SourceResult<PlayerGameLog>>;
  injuries(): Promise<SourceResult<InjuryReport[]>>;
}
