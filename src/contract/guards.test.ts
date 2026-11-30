import { describe, expect, it } from "vitest";
import { fixtures, lineupStints, disagreeingSources, injuryChange } from "./fixtures";
import {
  isGameResponse,
  isInjuriesResponse,
  isLineupStint,
  isLiveResponse,
  isPlayerLogResponse,
  isSeasonResponse,
} from "./guards";

describe("API contract guards", () => {
  it("rejects a broken score even when the containing response is valid", () => {
    const { game } = fixtures["mid-third"].live;
    expect(isLiveResponse({
      ...fixtures["mid-third"].live,
      game: { ...game, score: { home: "74", away: 69 } },
    })).toBe(false);
  });

  it.each(Object.entries(fixtures))("accepts all %s responses after a JSON round trip", (_, scenario) => {
    expect(isLiveResponse(JSON.parse(JSON.stringify(scenario.live)))).toBe(true);
    expect(isGameResponse(JSON.parse(JSON.stringify(scenario.game)))).toBe(true);
    expect(isSeasonResponse(JSON.parse(JSON.stringify(scenario.season)))).toBe(true);
    expect(isPlayerLogResponse(JSON.parse(JSON.stringify(scenario.playerLog)))).toBe(true);
    expect(isInjuriesResponse(JSON.parse(JSON.stringify(scenario.injuries)))).toBe(true);
  });

  it("accepts the lineup, injury change and disagreeing source fixtures", () => {
    expect(lineupStints.length).toBeGreaterThan(1);
    expect(lineupStints.every(isLineupStint)).toBe(true);
    expect(isInjuriesResponse(injuryChange.before)).toBe(true);
    expect(isInjuriesResponse(injuryChange.after)).toBe(true);
    expect(disagreeingSources.first.score?.home).toBe(74);
    expect(disagreeingSources.second.score?.home).toBe(76);
  });

  it("preserves the fixture edge cases through the response boundary", () => {
    expect(fixtures["no-game"].live.game).toBeNull();
    expect(fixtures["no-game"].live.lastGame.status).toBe("final");
    expect(fixtures["no-game"].live.nextGame.status).toBe("scheduled");
    expect(fixtures.zero.live.game.score).toEqual({ home: 0, away: 0 });
    expect(fixtures["long-feed"].game.plays.length).toBeGreaterThan(100);
    expect(fixtures.missing.live.game.clock).toBeNull();
    expect(fixtures.sparse.game.boxScore).toBeNull();
    expect(fixtures.sparse.season.schedule).toEqual([]);
  });

  it("rejects malformed nested rows on the other four routes", () => {
    const { game, season, playerLog, injuries } = fixtures["mid-third"];
    expect(isGameResponse({ ...game, plays: [{ points: 2 }] })).toBe(false);
    expect(isSeasonResponse({ ...season, schedule: [{ status: "live" }] })).toBe(false);
    expect(isPlayerLogResponse({ ...playerLog, games: [{ stats: { points: "20" } }] })).toBe(false);
    expect(isInjuriesResponse({ ...injuries, reports: [{ status: "unknown" }] })).toBe(false);
  });
});
