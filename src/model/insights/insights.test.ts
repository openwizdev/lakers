import { describe, expect, it } from "vitest";
import { fixtures } from "../../contract/fixtures";
import type { PlayerGame, PlayerGameLog, PlayerStats, SeasonSnapshot, TeamTrend } from "../../contract/types";
import {
  defenseTrend, hitRate, minutesTrend, paceTrend, playerInsights, recentForm, teamInsights, tipWords, usageTrend,
  type Insight,
} from "./index";

const team = { id: "t1", name: "Synthetic Stars", abbreviation: "SYN" };
const player = { id: "p1", name: "Player One" };

function game(stats: PlayerStats, index: number): PlayerGame {
  return { gameId: `g${index + 1}`, date: `2026-11-${String(index + 1).padStart(2, "0")}`, opponent: team, side: "home", stats };
}
const log = (games: PlayerStats[]): PlayerGameLog => ({ player, games: games.map(game) });
const points = (values: number[]) => log(values.map((p) => ({ points: p, minutes: 30 })));

function month(value: string, fields: Partial<TeamTrend>): TeamTrend {
  return { month: value, netRating: null, offensiveRank: null, defensiveRank: null, pace: null, threePointers: null, ...fields };
}
const season = (trends: TeamTrend[]): SeasonSnapshot => ({
  team, record: null, conference: null, standings: [], schedule: [], trends, roster: [],
});

function trend<K extends Insight["kind"]>(insight: Insight, kind: K) {
  expect(insight.kind).toBe(kind);
  if (insight.status !== "trend") throw new Error(`expected a trend, got: ${insight.sentence}`);
  return insight;
}

describe("recent form against the season average", () => {
  it("matches a hand calculation, skipping games not played or without the stat", () => {
    // Played: 10..24 by 2 = 136 over 8 = 17.0; last five 16+18+20+22+24 = 100 over 5 = 20.0.
    const games: PlayerStats[] = [10, 12, 14, 16, 18, 20, 22, 24].map((p) => ({ points: p, minutes: 30 }));
    games.splice(3, 0, { points: 0, minutes: 0 }, { minutes: 28 });
    const t = trend(recentForm(log(games)), "recent-form");
    if (t.kind !== "recent-form") throw new Error("kind");
    expect(t.recent).toBeCloseTo(20);
    expect(t.season).toBeCloseTo(17);
    expect(t.change).toBeCloseTo(3);
    expect(t.games.map((g) => g.value)).toEqual([10, 12, 14, 16, 18, 20, 22, 24]);
    expect(t.sentence).toBe("Player One: points averaged 20.0 in the last 5 games, up 3.0 from the season average of 17.0 (8 games).");
  });

  it("matches a hand calculation on the contract fixture", () => {
    // 18 26 14 32 21 (DNP) 23 29 20 25: season 208 / 9 = 23.11; last five 118 / 5 = 23.6.
    const t = trend(recentForm(fixtures["mid-third"].playerLog), "recent-form");
    if (t.kind !== "recent-form") throw new Error("kind");
    expect(t.recent).toBeCloseTo(23.6);
    expect(t.season).toBeCloseTo(208 / 9);
    expect(t.games).toHaveLength(9);
  });

  it("says a short log is short instead of giving a trend", () => {
    const short = recentForm(points([20, 21, 22, 23, 24, 25, 26]));
    expect(short).toMatchObject({ status: "short", kind: "recent-form", needed: 8 });
    expect(short.games).toHaveLength(7);
    expect(short.sentence).toBe("Not enough games yet: this trend needs 8 games with stats, and there are 7.");
    expect(recentForm(fixtures.sparse.playerLog)).toMatchObject({ status: "short" });
  });

  it("reads minutes and usage changes the same way", () => {
    // Minutes 30 30 30 30 30 32 34 36 38 plus a DNP: season 290 / 9; last five 30+32+34+36+38 = 170 / 5 = 34.
    const minutes = [30, 30, 30, 30, 0, 30, 32, 34, 36, 38].map((m) => ({ minutes: m }));
    const m = trend(minutesTrend(log(minutes)), "minutes");
    if (m.kind !== "minutes") throw new Error("kind");
    expect(m.recent).toBeCloseTo(34);
    expect(m.season).toBeCloseTo(290 / 9);
    // Usage 20 x5 then 25 x3: season 175 / 8 = 21.875; last five 20+20+25+25+25 = 115 / 5 = 23.
    const usage = [20, 20, 20, 20, 20, 25, 25, 25].map((u) => ({ minutes: 30, usagePct: u }));
    const u = trend(usageTrend(log(usage)), "usage");
    if (u.kind !== "usage") throw new Error("kind");
    expect(u.recent).toBeCloseTo(23);
    expect(u.change).toBeCloseTo(1.125);
    expect(u.sentence).toBe("Player One: usage rate averaged 23.0% in the last 5 games, up 1.1 from the season average of 21.9% (8 games).");
  });

  it("words a drop and a level change plainly", () => {
    expect(recentForm(points([24, 22, 20, 18, 16, 14, 12, 10])).sentence).toContain("down 3.0 from");
    expect(recentForm(points([20, 20, 20, 20, 20, 20, 20, 20])).sentence).toContain("level with the season average of 20.0");
  });
});

describe("hit rate over a chosen threshold", () => {
  it("counts games at or above the threshold in the last ten played", () => {
    // 30 5 25 19 20 40 at 20: 30, 25, 20 and 40 reach it, 4 of 6.
    const t = trend(hitRate(points([30, 5, 25, 19, 20, 40]), "points", 20), "hit-rate");
    if (t.kind !== "hit-rate") throw new Error("kind");
    expect([t.hits, t.games.length, t.threshold]).toEqual([4, 6, 20]);
    expect(t.rate).toBeCloseTo(400 / 6);
    expect(t.sentence).toBe("Player One reached 20 points in 4 of the last 6 games (67%).");
  });

  it("looks only at the last ten games", () => {
    // The two 50s are games 1 and 2, outside the last ten; the two 25s are inside.
    const t = trend(hitRate(points([50, 50, 5, 5, 5, 5, 5, 5, 5, 5, 25, 25]), "points", 20), "hit-rate");
    if (t.kind !== "hit-rate") throw new Error("kind");
    expect([t.hits, t.games.length, t.rate]).toEqual([2, 10, 20]);
  });

  it("matches a hand calculation on the contract fixture and changes with the threshold", () => {
    // Played: 18 26 14 32 21 23 29 20 25. At 20: seven reach it; at 25: 26, 32, 29, 25.
    const log = fixtures["mid-third"].playerLog;
    expect(hitRate(log, "points", 20)).toMatchObject({ status: "trend", hits: 7, rate: expect.closeTo(700 / 9) });
    expect(hitRate(log, "points", 25)).toMatchObject({ status: "trend", hits: 4 });
  });

  it("says a short log is short", () => {
    expect(hitRate(points([30, 30, 30, 30]), "points", 20)).toMatchObject({ status: "short", needed: 5 });
  });
});

describe("team pace and defense by month", () => {
  const months = season([
    month("2026-10", { pace: 99.5, defensiveRank: 13 }),
    month("2026-11", { pace: 101.2, defensiveRank: 9 }),
    month("2026-12", {}),
  ]);

  it("compares the latest two months with numbers", () => {
    const pace = trend(paceTrend(months), "team-pace");
    if (pace.kind !== "team-pace") throw new Error("kind");
    expect([pace.latest, pace.previous]).toEqual([101.2, 99.5]);
    expect(pace.change).toBeCloseTo(1.7);
    expect(pace.games.map((g) => g.label)).toEqual(["Oct", "Nov"]);
    expect(pace.sentence).toBe("Synthetic Stars played at a pace of 101.2 in November, up 1.7 from October.");
    const defense = trend(defenseTrend(months), "team-defense");
    if (defense.kind !== "team-defense") throw new Error("kind");
    expect([defense.latest, defense.previous, defense.change]).toEqual([9, 13, 4]);
    expect(defense.sentence).toBe("Synthetic Stars ranked 9th in defense in November, up 4 places from October.");
  });

  it("words a slide in rank and an ordinal past ten", () => {
    const worse = season([month("2026-10", { defensiveRank: 1 }), month("2026-11", { defensiveRank: 22 })]);
    expect(defenseTrend(worse).sentence).toBe("Synthetic Stars ranked 22nd in defense in November, down 21 places from October.");
    const eleventh = season([month("2026-10", { defensiveRank: 3 }), month("2026-11", { defensiveRank: 11 })]);
    expect(defenseTrend(eleventh).sentence).toContain("11th");
  });

  it("says trends are not available when no month has numbers, instead of calling it a short sample", () => {
    // The live season API sends `trends: []` (#36); a month with no pace or rank is the same.
    for (const empty of [season([]), season([month("2026-11", {})])]) {
      for (const insight of teamInsights(empty)) {
        expect(insight).toMatchObject({ status: "unavailable" });
        expect(insight.sentence).toBe("Monthly team trends are not available yet.");
      }
    }
  });

  it("says one month is not enough", () => {
    const one = season([month("2026-11", { pace: 100, defensiveRank: 5 })]);
    expect(paceTrend(one)).toMatchObject({ status: "short", needed: 2 });
    expect(defenseTrend(one).sentence).toBe("Not enough games yet: this trend needs 2 months with stats, and there is 1.");
  });
});

describe("every insight", () => {
  const all = (): Insight[] => Object.values(fixtures).flatMap((f) => [
    ...[10, 15, 20, 25, 30].flatMap((threshold) => playerInsights(f.playerLog, threshold)),
    ...teamInsights(f.season),
  ]);

  it("lists the player and team trends in a fixed order", () => {
    expect(playerInsights(fixtures["mid-third"].playerLog, 20).map((i) => i.kind))
      .toEqual(["recent-form", "hit-rate", "usage", "minutes"]);
    expect(teamInsights(fixtures["mid-third"].season).map((i) => i.kind)).toEqual(["team-pace", "team-defense"]);
  });

  it("never uses a tip word", () => {
    const insights = all();
    expect(insights.length).toBeGreaterThan(50);
    expect(insights.filter((i) => tipWords.test(i.sentence) || tipWords.test(i.title)).map((i) => i.sentence)).toEqual([]);
    expect(tipWords.test("Lock it in: the pick is the over")).toBe(true);
  });
});
