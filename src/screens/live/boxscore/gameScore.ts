import type { PlayerStats } from "../../../contract/types";

/**
 * A simple game score: John Hollinger's formula with one rebound weight, since
 * the box score has no offensive and defensive split, and no fouls:
 * PTS + 0.4 FGM − 0.7 FGA − 0.4 (FTA − FTM) + 0.5 REB + STL + 0.7 AST + 0.7 BLK − TOV.
 * A missing stat counts as zero; with no points reported there is no score.
 */
export function gameScore(stats: PlayerStats): number | null {
  if (stats.points === undefined) return null;
  const fg = stats.fieldGoals ?? { made: 0, attempted: 0 };
  const ft = stats.freeThrows ?? { made: 0, attempted: 0 };
  return stats.points + 0.4 * fg.made - 0.7 * fg.attempted - 0.4 * (ft.attempted - ft.made)
    + 0.5 * (stats.rebounds ?? 0) + (stats.steals ?? 0) + 0.7 * (stats.assists ?? 0)
    + 0.7 * (stats.blocks ?? 0) - (stats.turnovers ?? 0);
}
