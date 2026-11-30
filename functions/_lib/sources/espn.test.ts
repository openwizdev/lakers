import { describe, expect, it } from "vitest";
import { createEspnSource } from "./espn";
import { espnFinalResponses, espnResponses } from "./fixtures/espn/responses";

describe("ESPN source", () => {
  const source = createEspnSource(async (input) => {
    const endpoint = new URL(String(input)).pathname.split("/").pop() ?? "";
    if (!Object.hasOwn(espnResponses, endpoint)) throw new Error("Unexpected ESPN endpoint");
    return Response.json(espnResponses[endpoint as keyof typeof espnResponses]);
  });

  it("maps each method and preserves observed zeros", async () => {
    expect(await source.scoreboard("2026-11-13")).toMatchObject({ data: { game: { id: "101", clock: 351,
      periodScores: [{ home: 25, away: 23 }] } } });
    expect(await source.game("101")).toMatchObject({ data: { boxScore: { home: [
      { player: { id: "42" }, stats: { points: 0, minutes: 0, threePointers: { made: 0, attempted: 0 } } },
    ] } } });
    expect(await source.plays("101")).toMatchObject({ data: [{ kind: "shot", points: 3, player: { id: "42" } }] });
    expect(await source.season()).toMatchObject({ data: { record: { wins: 8, losses: 4 },
      roster: [{ id: "42" }], standings: [{ seed: 2 }], schedule: [{ id: "101" }] } });
    expect(await source.playerLog("42")).toMatchObject({ data: { player: { id: "42" },
      games: [{ gameId: "101", side: "home", stats: { points: 0, minutes: 34 } }] } });
    expect(await source.injuries()).toMatchObject({ data: [{ player: { id: "42" }, status: "questionable" }] });
  });

  it("maps missing optional fields to null and empty lists", async () => {
    const sparse = createEspnSource(async () => {
      const original = espnResponses.summary.header.competitions[0];
      return Response.json({ header: { id: "101", competitions: [{ date: original?.date,
        competitors: original?.competitors.map(({ homeAway, team }) => ({ homeAway, team })),
        status: { type: { state: "in" } },
      }] } });
    });
    expect(await sparse.game("101")).toMatchObject({ data: { boxScore: null, game: {
      score: null, clock: null, period: null, possession: null, periodScores: [],
    } } });
  });
});

it("gets last and next games from the schedule on an off day", async () => {
  const game = espnResponses.schedule.events[0];
  expect(game).toBeDefined();
  if (!game) throw new Error("Missing synthetic game");
  const at = (id: string, date: string, state: string) => ({
    ...game, id, date, competitions: game.competitions.map((item) => ({ ...item, date,
      status: { type: { state } },
    })),
  });
  const source = createEspnSource(async (input) => Response.json(String(input).includes("/schedule")
    ? { events: [at("2", "2026-11-16T03:00:00Z", "pre"), at("1", "2026-11-14T03:00:00Z", "post")] }
    : { events: [] }));
  expect(await source.scoreboard("2026-11-14")).toMatchObject({ data: {
    game: null, lastGame: { id: "1" }, nextGame: { id: "2" },
  } });
});

describe("ESPN final score formats", () => {
  const source = createEspnSource(async (input) => {
    const endpoint = new URL(String(input)).pathname.split("/").pop();
    switch (endpoint) {
      case "standings": return Response.json(espnResponses.standings);
      case "roster": return Response.json(espnResponses.roster);
      case "scoreboard":
      case "schedule":
      case "summary": return Response.json(espnFinalResponses[endpoint]);
      default: throw new Error("Unexpected ESPN endpoint");
    }
  });
  const final = { id: "101", status: "final", score: { home: 95, away: 103 } };

  it("uses value before displayValue and reads displayValue-only scores in the season schedule", async () => {
    expect(await source.season()).toMatchObject({ data: { schedule: [final] } });
  });

  it("keeps the final score on the last game shown on an off day", async () => {
    expect(await source.scoreboard("2026-11-14")).toMatchObject({ data: { game: null, lastGame: final } });
  });

  it("reads numeric and string totals and displayValue-only period scores, including zero", async () => {
    expect(await source.game("101")).toMatchObject({ data: { game: {
      ...final,
      periodScores: [{ home: 16, away: 28 }, { home: 0, away: 25 }, { home: 37, away: 25 }, { home: 42, away: 25 }],
    } } });
  });
});
