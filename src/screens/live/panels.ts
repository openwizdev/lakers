import type { ComponentType } from "react";
import type { GameResponse, LiveResponse } from "../../contract/routes";
import { AlertsPanel } from "./alerts/AlertsPanel";
import { WinProbabilityPanel } from "./winprob/WinProbabilityPanel";
import { BoxScorePanel } from "./boxscore/BoxScorePanel";

/** What every panel under the score is given. */
export interface LivePanelProps {
  live: LiveResponse;
  /**
   * The detail (plays, box score) of the current game, or null while it loads,
   * when it fails or with no game on. `DetailState` in `freshness.tsx` shows each case.
   */
  game: GameResponse | null;
  /**
   * The last game-detail request's error, or null. With `game` loaded it means
   * that detail is stale; without it, the detail could not load.
   */
  gameError: Error | null;
}

export interface LivePanel {
  id: string;
  Panel: ComponentType<LivePanelProps>;
}

/**
 * The panels shown under the score, in this order. Each panel ticket adds its
 * one line here (win probability, alerts, box score).
 */
export const livePanels: LivePanel[] = [
  { id: "winprob", Panel: WinProbabilityPanel },
  { id: "alerts", Panel: AlertsPanel },
  { id: "boxscore", Panel: BoxScorePanel },
];
