import { expect, it } from "vitest";
import { fixtures } from "../../contract/fixtures";
import { swings, winProbability } from "./index";

it("makes a ten-point lead with one minute left at least 95% likely to hold", () => {
  expect(winProbability({ margin: 10, secondsLeft: 60, possession: "away", netRating: 0 })).toBeGreaterThan(0.95);
});

it("uses the strength prior on a neutral floor at tip-off", () => {
  const state = { margin: 0, secondsLeft: 2880, possession: null, homeCourt: false };
  expect(winProbability({ ...state, netRating: 0 })).toBeCloseTo(0.5);
  expect(winProbability({ ...state, netRating: 5 })).toBeGreaterThan(0.6);
});

it("ranks the close finish by size, with the go-ahead three first", () => {
  const plays = fixtures["close-finish"].game.plays;
  const ranked = swings(plays, 5);
  expect(ranked.map(({ play }) => play.id)).toEqual(["close-2", "close-1"]);
  expect(ranked[0]?.change).toBeGreaterThan(0);
  expect(ranked[1]?.change).toBeLessThan(0);
});
