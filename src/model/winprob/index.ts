import type { LiveGame, Play, Score } from "../../contract/types";
import coefficients from "./coefficients.json";
import { logistic, winFeatures, type WinState } from "./features";

export type { WinState } from "./features";

export function winProbability(state: WinState): number {
  const [margin = 0, possession = 0, home = 0, strength = 0] = winFeatures(state);
  return logistic(margin * coefficients.margin + possession * coefficients.possession
    + home * coefficients.homeCourt + strength * coefficients.netRating);
}

export function gameTime(period: number, clock: number) {
  return period <= 4
    ? { remaining: (4 - period) * 720 + clock, elapsed: period * 720 - clock }
    : { remaining: clock, elapsed: 2880 + (period - 4) * 300 - clock };
}

export function currentProbability(game: LiveGame, netRating: number) {
  if (!game.score) return null;
  const margin = game.score.home - game.score.away;
  if (game.status === "final" && margin !== 0) return Number(margin > 0);
  if (game.period === null || game.clock === null) return null;
  return winProbability({ margin, secondsLeft: gameTime(game.period, game.clock).remaining, possession: game.possession, netRating });
}

function beforeScore(play: Play): Score | null {
  if (!play.scoreAfter || play.kind !== "shot" || play.scoreAfter[play.team] < play.points) return null;
  return { ...play.scoreAfter, [play.team]: play.scoreAfter[play.team] - play.points };
}

/** The chronological home win probability after each play with sufficient data. */
export function series(plays: readonly Play[], netRating = 0) {
  let score: Score | null = null;
  return plays.flatMap((play) => {
    const before = score ?? beforeScore(play);
    score = play.scoreAfter ?? before;
    if (!play.scoreAfter && before && play.kind === "shot") {
      score = { ...before, [play.team]: before[play.team] + play.points };
    }
    if (!score || play.clock === null) return [];
    const { remaining, elapsed } = gameTime(play.period, play.clock);
    const probability = winProbability({
      margin: score.home - score.away, secondsLeft: remaining, possession: play.possession, netRating,
    });
    return [{ play, elapsed, probability }];
  });
}

/** Positive swings favor home. Equal magnitudes preserve chronological order. */
export function swings(plays: readonly Play[], n: number, netRating = 0) {
  const points = series(plays, netRating);
  return points.flatMap(({ play, probability }, index) => {
    const previous = points[index - 1];
    const score = beforeScore(play);
    if (!previous && (!score || play.clock === null)) return [];
    const baseline = previous?.probability ?? (score && play.clock !== null ? winProbability({
      margin: score.home - score.away, secondsLeft: gameTime(play.period, play.clock).remaining,
      possession: play.kind === "shot" ? play.team : null, netRating,
    }) : probability);
    const change = probability - baseline;
    return change === 0 ? [] : [{ play, change }];
  }).sort((a, b) => Math.abs(b.change) - Math.abs(a.change)).slice(0, Math.max(0, n));
}
