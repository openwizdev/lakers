import { expect, it } from "vitest";
import { fixtures } from "../../../src/contract/fixtures";
import { createNbaSource } from "./nbacdn";
import { nbaResponses } from "./fixtures/nbacdn/responses";
import { createEspnSource } from "./espn";
import { espnResponses } from "./fixtures/espn/responses";

it("matches different game and player IDs, and maps live and final readings", async () => {
  const espn = createEspnSource(async (input) => Response.json(String(input).includes("/summary")
    ? espnResponses.summary : String(input).includes("/schedule") ? espnResponses.schedule : espnResponses.scoreboard));
  const nba = createNbaSource(espn, async (input) => {
    const url = String(input);
    if (url.endsWith("todaysScoreboard_00.json")) return Response.json(nbaResponses.scoreboard);
    if (url.endsWith("boxscore_0020012345.json")) return Response.json(nbaResponses.boxscore);
    if (url.endsWith("playbyplay_0020012345.json")) return Response.json(nbaResponses.playbyplay);
    throw new Error("Unexpected NBA endpoint or ID");
  });
  expect(await nba.scoreboard("2026-11-13")).toMatchObject({ data: { game: { id: "101",
    score: { home: 72, away: 69 }, status: "live", clock: 350 } } });
  expect(await nba.game("101")).toMatchObject({ data: { game: { id: "101", status: "final" },
    boxScore: { home: [{ player: { id: "42" }, stats: { minutes: 30.5, points: 12 } }] } } });
  expect(await nba.plays("101")).toMatchObject({ data: [{ kind: "shot", player: { id: "42" },
    points: 3, possession: "away" }] });
  expect(await nba.game(fixtures.zero.game.game.id)).toEqual({ kind: "not-available" });
  for (const result of [await nba.season(), await nba.injuries(), await nba.playerLog("42")]) {
    expect(result).toEqual({ kind: "not-available" });
  }
});
