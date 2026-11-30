import type { ComponentType } from "react";
import type { GameResponse, LiveResponse } from "../../contract/routes";
import { BoxScorePanel } from "./boxscore/BoxScorePanel";

/** What every panel under the score is given. */
export interface LivePanelProps {
  live: LiveResponse;
  /**
   * The detail (plays, box score) of the current game, or null while it loads
   * or with no game on. Check `game.game.id` against `live.game.id`.
   */
  game: GameResponse | null;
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
  { id: "boxscore", Panel: BoxScorePanel },
];
