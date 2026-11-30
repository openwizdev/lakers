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

it("uses the last known game identity to read a fresh NBA score when ESPN fails", async () => {
  let espnDown = false;
  const espn = createEspnSource(async (input) => {
    if (espnDown) throw new Error("Synthetic ESPN outage");
    return Response.json(String(input).includes("/schedule") ? espnResponses.schedule
      : String(input).includes("/summary") ? espnResponses.summary : espnResponses.scoreboard);
  });
  const stored = new Map<string, Response>();
  const cache = {
    async match(key: string) { return stored.get(key)?.clone(); },
    async put(key: string, response: Response) { stored.set(key, response.clone()); },
  };
  const nba = createNbaSource(espn, async (input) => Response.json(String(input).includes("/boxscore/")
    ? nbaResponses.boxscore : nbaResponses.scoreboard), { cache, origin: "https://example.com" });
  expect(await nba.scoreboard("2026-11-13")).toMatchObject({ kind: "available" });
  espnDown = true;
  expect(await nba.scoreboard("2026-11-13")).toMatchObject({ data: { game: { id: "101", score: { home: 72 } } } });
  expect(await nba.game("101")).toMatchObject({ data: { game: { id: "101", status: "final" } } });
});

it.each([
  ["GS", "GSW"], ["NY", "NYK"], ["NO", "NOP"], ["SA", "SAS"], ["UTAH", "UTA"], ["WSH", "WAS"],
])("maps ESPN %s to NBA %s without changing the public team code", async (espnCode, nbaCode) => {
  const events = espnResponses.scoreboard.events.map((event) => ({
    ...event,
    competitions: event.competitions.map((game) => ({
      ...game,
      competitors: game.competitors.map((team) => team.homeAway === "away"
        ? { ...team, team: { ...team.team, abbreviation: espnCode } } : team),
    })),
  }));
  const espn = createEspnSource(async () => Response.json({ events }));
  const { scoreboard } = nbaResponses.scoreboard;
  const nba = createNbaSource(espn, async (input) => {
    if (!String(input).endsWith("todaysScoreboard_00.json")) throw new Error("Unexpected NBA endpoint");
    return Response.json({ scoreboard: { ...scoreboard, games: scoreboard.games.map((game) =>
      game.awayTeam.teamTricode === "SYN" ? { ...game, awayTeam: { ...game.awayTeam, teamTricode: nbaCode } } : game,
    ) } });
  });
  expect(await nba.scoreboard("2026-11-13")).toMatchObject({ data: { game: {
    id: "101", away: { abbreviation: espnCode }, score: { home: 72, away: 69 },
  } } });
});
