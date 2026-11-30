import { cacheControl, cacheSeconds, cacheSource } from "../_lib/cache";
import { compareSources, type Comparison } from "../_lib/crosscheck";
import { createEspnSource, nbaDate } from "../_lib/sources/espn";
import { createNbaSource } from "../_lib/sources/nbacdn";
import type { ApiError, ApiResponses, ApiRoute } from "../../src/contract/routes";
import type { GameState } from "../../src/contract/types";
import type { Source } from "../../src/contract/source";

function error(status: number, message: string): Response {
  return Response.json({ error: message } satisfies ApiError, { status, headers: { "Cache-Control": "no-store" } });
}

function missing(result: Comparison<unknown>): Response {
  return result.kind === "not-available" ? error(404, "Data unavailable") : error(502, "Data temporarily unavailable");
}

function json<Route extends ApiRoute>(route: Route, body: ApiResponses[Route], game?: GameState | null) {
  return Response.json(body, { headers: { "Cache-Control": cacheControl(cacheSeconds(route, game)) } });
}

export async function handleData(route: ApiRoute, id: string | undefined, sources: readonly Source[], date: string): Promise<Response> {
  switch (route) {
    case "/api/live": {
      const result = await compareSources(sources.map((source) => ({ name: source.name, read: () => source.scoreboard(date) })),
        (board) => board.game);
      if (result.kind !== "available") return missing(result);
      const { updatedAt, sources: readings, data, alternative } = result;
      const game = data.game ? { ...data.game, updatedAt, sources: readings } : null;
      return json(route, { game, updatedAt, sources: readings,
        lastGame: data.lastGame ?? alternative?.lastGame ?? null,
        nextGame: data.nextGame ?? alternative?.nextGame ?? null }, game);
    }
    case "/api/game/:id": {
      if (!id || !/^\d+$/.test(id)) return error(400, "Invalid game ID");
      const result = await compareSources(sources.map((source) => ({ name: source.name, read: () => source.game(id) })),
        (detail) => detail.game);
      if (result.kind !== "available") return missing(result);
      const { updatedAt, sources: readings, data, alternative } = result;
      const feeds = await Promise.allSettled(sources.map(async (source) => ({ name: source.name, result: await source.plays(id) })));
      const available = feeds.flatMap((feed) => feed.status === "fulfilled" && feed.value.result.kind === "available"
        ? [{ name: feed.value.name, plays: feed.value.result.data }] : []);
      const selected = available.find((feed) => feed.name === readings.selected.name);
      const plays = selected?.plays.length ? selected.plays : available.find((feed) => feed.plays.length)?.plays ?? [];
      const game = { ...data.game, updatedAt, sources: readings };
      return json(route, { game, boxScore: data.boxScore ?? alternative?.boxScore ?? null,
        plays, updatedAt, sources: readings }, game);
    }
    case "/api/season": {
      const result = await compareSources(sources.map((source) => ({ name: source.name, read: () => source.season() })));
      return result.kind === "available" ? json(route, { ...result.data, updatedAt: result.updatedAt, sources: result.sources }) : missing(result);
    }
    case "/api/players/:id/log": {
      if (!id || !/^\d+$/.test(id)) return error(400, "Invalid player ID");
      const result = await compareSources(sources.map((source) => ({ name: source.name, read: () => source.playerLog(id) })));
      return result.kind === "available" ? json(route, { ...result.data, updatedAt: result.updatedAt, sources: result.sources }) : missing(result);
    }
    case "/api/injuries": {
      const result = await compareSources(sources.map((source) => ({ name: source.name, read: () => source.injuries() })));
      return result.kind === "available" ? json(route, { reports: result.data, updatedAt: result.updatedAt, sources: result.sources }) : missing(result);
    }
  }
}

export function dataRoute(route: ApiRoute, hasId = false): PagesFunction {
  return async ({ request, params }) => {
    const origin = new URL(request.url).origin;
    const cache = typeof caches === "undefined" ? undefined : caches.default;
    const espn = cacheSource(createEspnSource(), cache, origin);
    const nba = cacheSource(createNbaSource(espn, undefined, { cache, origin }), cache, origin);
    try {
      const id = hasId && typeof params.id === "string" ? params.id : undefined;
      return await handleData(route, id, [espn, nba], nbaDate(new Date()));
    } catch {
      return error(502, "Data temporarily unavailable");
    }
  };
}
