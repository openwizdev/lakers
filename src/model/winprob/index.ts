import type { Play, Side } from "../../contract/types";

export interface WinState {
  margin: number;
  secondsLeft: number;
  possession: Side | null;
  netRating: number;
  homeCourt?: boolean;
}

export function winProbability(_state: WinState): number { return 0.5; }
export function swings(_plays: readonly Play[], _n: number): { play: Play; change: number }[] { return []; }
