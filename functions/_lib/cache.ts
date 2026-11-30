import { apiRoutes, type ApiRoute } from "../../src/contract/routes";
import type { Source, SourceResult } from "../../src/contract/source";
import type { GameState } from "../../src/contract/types";

export type EdgeCache = {
  match(key: string): Promise<Response | undefined>;
  put(key: string, response: Response): Promise<void>;
};

export function cacheSeconds(route: ApiRoute, game: GameState | null = null): number {
  const policy = apiRoutes[route];
  return game?.status === "live" && "liveCacheSeconds" in policy ? policy.liveCacheSeconds : policy.cacheSeconds;
}

export const cacheControl = (seconds: number) => `public, max-age=${seconds}`;

/** Create one wrapper per request so parallel reads can reuse the same work. */
export function cacheSource(source: Source, cache: EdgeCache | undefined, origin: string): Source {
  function cached<Args extends string[], Data>(
    method: string,
    read: (...args: Args) => Promise<SourceResult<Data>>,
    ttl: (data: Data, ...args: Args) => number | Promise<number>,
  ) {
    const pending = new Map<string, Promise<SourceResult<Data>>>();
    async function load(key: string, args: Args): Promise<SourceResult<Data>> {
      if (!cache) return read(...args);
      try {
        const hit = await cache.match(key);
        // Only this method writes to its versioned cache namespace.
        if (hit) return await hit.json<SourceResult<Data>>();
      } catch {
        // Treat cache read and decode errors as misses.
      }
      const result = await read(...args);
      if (result.kind === "available") {
        try {
          const seconds = await ttl(result.data, ...args);
          await cache.put(key, Response.json(result, { headers: { "Cache-Control": cacheControl(seconds) } }));
        } catch {
          // The source result is usable even when an edge write fails.
        }
      }
      return result;
    }
    return (...args: Args) => {
      const key = new URL("/_data-cache/v1", origin);
      key.searchParams.set("source", source.name);
      key.searchParams.set("method", method);
      key.searchParams.set("args", JSON.stringify(args));
      const url = key.toString();
      const existing = pending.get(url);
      if (existing) return existing;
      const operation = load(url, args).finally(() => pending.delete(url));
      pending.set(url, operation);
      return operation;
    };
  }

  const game = cached("game", (id: string) => source.game(id), ({ game }) => cacheSeconds("/api/game/:id", game));
  return {
    name: source.name,
    scoreboard: cached("scoreboard", (date: string) => source.scoreboard(date), ({ game }) => cacheSeconds("/api/live", game)),
    game,
    plays: cached("plays", (id: string) => source.plays(id), async (_, id) => {
      const detail = await game(id);
      // Keep the short window when status is unknown.
      return detail.kind === "available" ? cacheSeconds("/api/game/:id", detail.data.game)
        : apiRoutes["/api/game/:id"].liveCacheSeconds;
    }),
    season: cached("season", () => source.season(), () => cacheSeconds("/api/season")),
    playerLog: cached("playerLog", (id: string) => source.playerLog(id), () => cacheSeconds("/api/players/:id/log")),
    injuries: cached("injuries", () => source.injuries(), () => cacheSeconds("/api/injuries")),
  };
}
