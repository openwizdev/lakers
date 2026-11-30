import { useEffect, useState } from "react";
import { fixtures, type ContractFixture, type FixtureName } from "../contract/fixtures";
import { isGameResponse, isInjuriesResponse, isLiveResponse, isPlayerLogResponse, isSeasonResponse } from "../contract/guards";
import { apiRoutes } from "../contract/routes";
import type { GameResponse, LiveResponse } from "../contract/routes";

function isFixtureName(value: string): value is FixtureName {
  return Object.hasOwn(fixtures, value);
}

async function read<Key extends keyof ContractFixture>(
  key: Key, path: string, guard: (value: unknown) => value is ContractFixture[Key], signal?: AbortSignal,
): Promise<ContractFixture[Key]> {
  const name = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("fixture");
  if (name !== null) {
    if (!isFixtureName(name)) throw new Error("Unknown data fixture");
    return fixtures[name][key];
  }
  const response = await fetch(path, { signal });
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message = body && typeof body === "object" && "error" in body && typeof body.error === "string"
      ? body.error : "Could not load data";
    throw new Error(message);
  }
  if (!guard(body)) throw new Error("Invalid data response");
  return body;
}

export const fetchLive = (signal?: AbortSignal) => read("live", "/api/live", isLiveResponse, signal);
export const fetchGame = (id: string, signal?: AbortSignal) =>
  read("game", `/api/game/${encodeURIComponent(id)}`, isGameResponse, signal);
export const fetchSeason = (signal?: AbortSignal) => read("season", "/api/season", isSeasonResponse, signal);
export const fetchPlayerLog = (id: string, signal?: AbortSignal) =>
  read("playerLog", `/api/players/${encodeURIComponent(id)}/log`, isPlayerLogResponse, signal);
export const fetchInjuries = (signal?: AbortSignal) => read("injuries", "/api/injuries", isInjuriesResponse, signal);

export interface DataState<Data> {
  loading: boolean;
  data: Data | null;
  error: Error | null;
}

const loading = { loading: true, data: null, error: null };
const idle = { loading: false, data: null, error: null };

function usePolling<Data>(
  fetchData: (id: string, signal: AbortSignal) => Promise<Data>,
  id: string | null,
  interval: (data: Data | null) => number,
): DataState<Data> {
  const [state, setState] = useState<{ id: string; value: DataState<Data> } | null>(null);
  useEffect(() => {
    if (id === null) return;
    const requestedId = id;
    let data: Data | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let request: AbortController | undefined;
    const stop = () => {
      clearTimeout(timer);
      request?.abort();
      request = undefined;
    };
    const visible = () => document.visibilityState !== "hidden";
    async function poll() {
      if (!visible() || request) return;
      const controller = new AbortController();
      request = controller;
      try {
        const result = await fetchData(requestedId, controller.signal);
        if (controller.signal.aborted) return;
        data = result;
        setState({ id: requestedId, value: { loading: false, data, error: null } });
      } catch (reason) {
        if (controller.signal.aborted) return;
        const error = reason instanceof Error ? reason : new Error("Could not load data");
        setState({ id: requestedId, value: { loading: false, data, error } });
      } finally {
        if (!controller.signal.aborted) {
          request = undefined;
          if (visible()) timer = setTimeout(() => { void poll(); }, interval(data) * 1000);
        }
      }
    }
    function visibilityChanged() {
      stop();
      if (visible()) void poll();
    }
    document.addEventListener("visibilitychange", visibilityChanged);
    void poll();
    return () => {
      stop();
      document.removeEventListener("visibilitychange", visibilityChanged);
    };
  }, [fetchData, id, interval]);

  if (id === null) return idle;
  return state?.id === id ? state.value : loading;
}

const loadLive = (_: string, signal: AbortSignal) => fetchLive(signal);
const loadSeason = (_: string, signal: AbortSignal) => fetchSeason(signal);
const loadInjuries = (_: string, signal: AbortSignal) => fetchInjuries(signal);
const liveInterval = (data: LiveResponse | null) => data?.game?.status === "live"
  ? apiRoutes["/api/live"].liveCacheSeconds : apiRoutes["/api/live"].cacheSeconds;
const gameInterval = (data: GameResponse | null) => data?.game.status === "live"
  ? apiRoutes["/api/game/:id"].liveCacheSeconds : apiRoutes["/api/game/:id"].cacheSeconds;
const seasonInterval = () => apiRoutes["/api/season"].cacheSeconds;
const logInterval = () => apiRoutes["/api/players/:id/log"].cacheSeconds;
const injuriesInterval = () => apiRoutes["/api/injuries"].cacheSeconds;

export const useLive = () => usePolling(loadLive, "", liveInterval);
export const useGame = (id: string | null | undefined) => usePolling(fetchGame, id || null, gameInterval);
export const useSeason = () => usePolling(loadSeason, "", seasonInterval);
export const usePlayerLog = (id: string | null | undefined) => usePolling(fetchPlayerLog, id || null, logInterval);
export const useInjuries = () => usePolling(loadInjuries, "", injuriesInterval);
