import type { Side } from "../../contract/types";

export interface WinState {
  /** All signed inputs are from the home team's perspective. */
  margin: number;
  secondsLeft: number;
  possession: Side | null;
  netRating: number;
  homeCourt?: boolean;
}

export function winFeatures({ margin, secondsLeft, possession, netRating, homeCourt = true }: WinState) {
  const time = Math.max(0, secondsLeft);
  const uncertainty = Math.sqrt(1 + time / 30);
  const remaining = Math.sqrt(time / 2880);
  const ball = possession === "home" ? 1 : possession === "away" ? -1 : 0;
  return [margin / uncertainty, ball / uncertainty, Number(homeCourt) * remaining, netRating * remaining / 10];
}

export const logistic = (value: number) => 1 / (1 + Math.exp(-value));
