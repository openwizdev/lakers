import { expect, it } from "vitest";
import { createEspnSource } from "../_lib/sources/espn";
import { espnResponses } from "../_lib/sources/fixtures/espn/responses";
import { handleData } from "./_data";
import { isGameResponse, isInjuriesResponse, isLiveResponse, isPlayerLogResponse, isSeasonResponse } from "../../src/contract/guards";

const checks = [
  ["/api/live", undefined, isLiveResponse, 10],
  ["/api/game/:id", "101", isGameResponse, 10],
  ["/api/season", undefined, isSeasonResponse, 3600],
  ["/api/players/:id/log", "42", isPlayerLogResponse, 3600],
  ["/api/injuries", undefined, isInjuriesResponse, 120],
] as const;

it.each(checks)("%s returns the contract with the correct cache time", async (route, id, guard, seconds) => {
  const source = createEspnSource(async (url) => {
    const endpoint = new URL(String(url)).pathname.split("/").pop() ?? "";
    if (!Object.hasOwn(espnResponses, endpoint)) throw new Error("Unexpected endpoint");
    return Response.json(espnResponses[endpoint as keyof typeof espnResponses]);
  });
  const failed = createEspnSource(async () => { throw new Error("synthetic failure"); });
  const response = await handleData(route, id, [source, failed], "2026-11-13");
  expect(response.status).toBe(200);
  expect(response.headers.get("Cache-Control")).toBe(`public, max-age=${seconds}`);
  const body = await response.json();
  expect(guard(body)).toBe(true);
  expect(body).toMatchObject({ sources: { kind: "single-source" } });
  const unavailable = await handleData(route, id, [failed, failed], "2026-11-13");
  expect(unavailable.status).toBe(502);
  expect(await unavailable.json()).toEqual({ error: "Data temporarily unavailable" });
});
