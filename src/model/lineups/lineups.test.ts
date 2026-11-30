import { describe, expect, it } from "vitest";
import { fixtures, lineupStints } from "../../contract/fixtures";
import type { LineupStint, Play, Side } from "../../contract/types";
import { buildStints, closers, gameStints, reconstruct, summarize } from "./index";

const ids = (n: number) => `p${n}`;
const starters = [1, 2, 3, 4, 5].map(ids);
let seq = 0;

/** A first-quarter play; `clock` is seconds left in the period. */
function shot(team: Side, points: number, clock: number): Play {
  return { id: `s${++seq}`, kind: "shot", team, player: null, points, period: 1, clock, scoreAfter: null,
    possession: team === "home" ? "away" : "home", description: "" };
}
function sub(team: Side, inId: string | null, outId: string | null, clock: number): Play {
  return { id: `s${++seq}`, kind: "substitution", team, player: inId ? { id: inId, name: inId } : null,
    playerOut: outId ? { id: outId, name: outId } : null, points: 0, period: 1, clock, scoreAfter: null, possession: null,
    description: "" };
}

// Hand count, home side. L1 = p1-p5, L2 = p1-p4 with p6.
//   0:20 L1 +2, 2:00 L1 -3, 3:40 p6 in for p5 (L2), 4:30 away sub (ignored),
//   5:20 L2 +3, 7:00 L2 -2, 8:40 p5 back (L1), 10:20 L1 -2; ends at 12:00.
// L1: 220 + 200 s, 2 for, 5 against, -3. L2: 300 s, 3 for, 2 against, +1.
const handGame = [
  shot("home", 2, 700), shot("away", 3, 600), sub("home", "p6", "p5", 500), sub("away", "x9", "x1", 450),
  shot("home", 3, 400), shot("away", 2, 300), sub("home", "p5", "p6", 200), shot("away", 2, 100),
];

describe("stints", () => {
  it("rebuilds the lineups fixture's stints, which sum to the game's 48 minutes", () => {
    const { stints } = gameStints(fixtures.lineups.game, "home");
    expect(stints.reduce((total, s) => total + s.endsAt - s.startsAt, 0)).toBe(48 * 60);
    // The contract's fixture stints, without possessions (the engine counts its own).
    const shape = (s: LineupStint) => [s.team, s.playerIds, s.startsAt, s.endsAt, s.pointsFor, s.pointsAgainst];
    expect(stints.map(shape)).toEqual(lineupStints.map(shape));
  });

  it("adds five minutes for each overtime period", () => {
    const game = fixtures["close-finish"].game;
    const { stints } = gameStints({ ...game, game: { ...game.game, period: 5 } }, "home");
    expect(stints).toHaveLength(1);
    expect(stints[0]!.endsAt).toBe(53 * 60);
  });

  it("starts a new stint at each of the side's substitutions, and ignores the other side's", () => {
    const stints = buildStints({ side: "home", starters, plays: handGame, endsAt: 720 });
    expect(stints.map((s) => [s.startsAt, s.endsAt, s.playerIds.join(" ")])).toEqual([
      [0, 220, "p1 p2 p3 p4 p5"],
      [220, 520, "p1 p2 p3 p4 p6"],
      [520, 720, "p1 p2 p3 p4 p5"],
    ]);
  });
});

describe("review fixes", () => {
  it("R1: a started game with no plays has no lineups, not a full-game starting five", () => {
    expect(gameStints({ ...fixtures.lineups.game, plays: [] }, "home")).toEqual({ stints: [], problem: "no-plays" });
  });

  it("R2: split substitutions at one stoppage pair up, in either order and however many", () => {
    // p6 and p7 in for p5 and p4 at 3:40, as four one-sided events: out, out, in, in.
    const plays = [shot("home", 2, 700), sub("home", null, "p5", 500), sub("home", null, "p4", 500),
      sub("home", "p6", null, 500), sub("home", "p7", null, 500), shot("away", 3, 300)];
    const { stints, problem } = reconstruct({ side: "home", starters, plays, endsAt: 720 });
    expect(problem).toBeNull();
    expect(stints.map((s) => [s.startsAt, s.endsAt, s.playerIds.join(" "), s.pointsFor - s.pointsAgainst])).toEqual([
      [0, 220, "p1 p2 p3 p4 p5", 2],
      [220, 720, "p1 p2 p3 p6 p7", -3],
    ]);
  });

  it("R2: an in-only event before its out-only partner still pairs", () => {
    const plays = [sub("home", "p6", null, 500), sub("home", null, "p5", 500), shot("away", 3, 300)];
    const { stints } = reconstruct({ side: "home", starters, plays, endsAt: 720 });
    expect(stints.map((s) => s.playerIds.join(" "))).toEqual(["p1 p2 p3 p4 p5", "p1 p2 p3 p4 p6"]);
  });

  it.each([
    ["an out with no in by the next stoppage", [sub("home", null, "p5", 500), shot("away", 3, 300)]],
    ["a player out who isn't on the floor", [sub("home", "p6", "p9", 500)]],
    ["a player in who is already on", [sub("home", "p2", "p5", 500)]],
  ])("R2: %s leaves the lineups unknown, never credited to the wrong five", (_, plays) => {
    expect(reconstruct({ side: "home", starters, plays, endsAt: 720 })).toEqual({ stints: [], problem: "unpaired-substitution" });
  });
});

describe("lineups", () => {
  it("plus-minus and minutes match a hand count on a short game", () => {
    const lineups = summarize(buildStints({ side: "home", starters, plays: handGame, endsAt: 720 }));
    expect(lineups.map((l) => [l.playerIds.join(" "), l.seconds, l.pointsFor, l.pointsAgainst, l.plusMinus])).toEqual([
      ["p1 p2 p3 p4 p5", 420, 2, 5, -3],
      ["p1 p2 p3 p4 p6", 300, 3, 2, 1],
    ]);
  });

  it("rates per 100 possessions: L2 had one each way and won by one, so +100", () => {
    const lineups = summarize(buildStints({ side: "home", starters, plays: handGame, endsAt: 720 }));
    const l2 = lineups.find((l) => l.playerIds.includes("p6"))!;
    expect([l2.possessions, l2.offensiveRating, l2.defensiveRating, l2.netRating]).toEqual([1, 300, 200, 100]);
  });

  it("flags lineups under five minutes together as small samples", () => {
    const [long, short] = summarize([stint(["a"], 300, 4, 2, 5), stint(["b"], 299, 6, 0, 5)]);
    expect([long!.smallSample, short!.smallSample]).toEqual([false, true]);
  });
});

function stint(tag: string[], seconds: number, pointsFor: number, pointsAgainst: number, possessions: number | null): LineupStint {
  const five = ["1", "2", "3", "4", "5"].map((n) => `${tag[0]}${n}`) as LineupStint["playerIds"];
  return { team: "home", playerIds: five, startsAt: 0, endsAt: seconds, pointsFor, pointsAgainst,
    possessionsFor: possessions, possessionsAgainst: possessions };
}

describe("closers", () => {
  it("ranks lineups with enough minutes by net rating, then small samples, flagged, with a one-line reason", () => {
    const ranked = closers(summarize([
      stint(["b"], 900, 15, 15, 12), // net 0
      stint(["c"], 120, 10, 0, 3), // net +333.3, but two minutes
      stint(["a"], 600, 20, 10, 10), // net +100
    ]));
    expect(ranked.map((c) => [c.lineup.playerIds[0], c.lineup.smallSample])).toEqual([
      ["a1", false], ["b1", false], ["c1", true],
    ]);
    expect(ranked[0]!.reason).toContain("+100.0");
    expect(ranked[2]!.reason).toMatch(/small sample/i);
    for (const { reason } of ranked) expect(reason).not.toContain("\n");
  });

  it("ranks a lineup with no possession count behind rated ones", () => {
    const ranked = closers(summarize([stint(["n"], 900, 30, 0, null), stint(["a"], 600, 10, 12, 10)]));
    expect(ranked.map((c) => c.lineup.playerIds[0])).toEqual(["a1", "n1"]);
  });
});
