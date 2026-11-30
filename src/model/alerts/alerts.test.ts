import { expect, it } from "vitest";
import { fixtures, injuryChange } from "../../contract/fixtures";
import type { Play, Side } from "../../contract/types";
import { injuryAlerts, newAlerts, playAlerts } from "./index";

function shots(points: number[], team: Side = "home"): Play[] {
  return points.map((value, index) => ({
    id: `shot-${index}`, kind: "shot", period: 1, clock: 600 - index, points: value,
    possession: null, scoreAfter: null, description: "Shot",
    team, player: { id: "player", name: "Avery Reed" },
  }));
}

it.each(["home", "away"] as const)("calls an 8–0 %s run once and skips a 7–0 run", (side) => {
  expect(playAlerts(shots([3, 2, 2], side)).filter(({ kind }) => kind === "run")).toEqual([]);
  const alerts = playAlerts(shots([3, 2, 3, 2], side)).filter(({ kind }) => kind === "run");
  expect(alerts.map(({ play }) => play?.id)).toEqual(["shot-2"]);
});

it("resets a run on an opponent score", () => {
  const [first, reply, second, third] = shots([3, 2, 3, 2]);
  if (!first || !reply || !second || !third || reply.kind !== "shot") throw new Error("Fixture needs four shots");
  expect(playAlerts([first, { ...reply, team: "away" }, second, third]).some(({ kind }) => kind === "run")).toBe(false);
});

it("calls clutch time on entry and skips an early or six-point margin", () => {
  const { plays } = fixtures["close-finish"].game;
  expect(playAlerts(plays).map(({ kind }) => kind)).toEqual(["clutch"]);
  expect(playAlerts(plays.map((play) => ({ ...play, clock: 301 })))).toEqual([]);
  expect(playAlerts(plays.map((play) => ({ ...play, scoreAfter: { home: 100, away: 94 } })))).toEqual([]);
});

it("recognizes three straight makes or ten quarter points with a miss between makes", () => {
  const heaters = (points: number[]) => playAlerts(shots(points)).filter(({ kind }) => kind === "heater");
  expect(heaters([2, 2, 0, 2])).toEqual([]);
  expect(heaters([2, 2, 2]).map(({ play }) => play?.id)).toEqual(["shot-2"]);
  expect(heaters([3, 0, 3, 0, 3, 0, 1]).map(({ play }) => play?.id)).toEqual(["shot-6"]);
});

it("reports a changed injury status once and ignores an unchanged report", () => {
  const before = injuryChange.before.reports;
  const after = injuryChange.after.reports;
  expect(injuryAlerts(before, before)).toEqual([]);
  const alerts = injuryAlerts(before, after);
  expect(alerts.map(({ kind, message }) => [kind, message])).toEqual([["injury", "Avery Reed is out (was questionable)"]]);
  expect(newAlerts(alerts, new Set(alerts.map(({ id }) => id)))).toEqual([]);
});
