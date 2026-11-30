import type { ComponentType } from "react";
import type { GameResponse, LiveResponse } from "../../contract/routes";

/** What every panel under the score is given. */
export interface LivePanelProps {
  live: LiveResponse;
  /** The current game's detail (plays, box score); null until it loads. */
  game: GameResponse | null;
}

export interface LivePanel {
  id: string;
  Panel: ComponentType<LivePanelProps>;
}

export const livePanels: LivePanel[] = [];
