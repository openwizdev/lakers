import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { fixtures } from "../contract/fixtures";
import { fetchLive, useLive } from "./client";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.history.replaceState(null, "", "/");
});

it("reads fixtures without making a network call", async () => {
  const fetcher = vi.fn();
  vi.stubGlobal("fetch", fetcher);
  window.history.replaceState(null, "", "/?fixture=mid-third");
  expect(await fetchLive()).toEqual(fixtures["mid-third"].live);
  expect(fetcher).not.toHaveBeenCalled();
});

it("loads, polls live every ten seconds, pauses hidden, and resumes with an error state", async () => {
  vi.useFakeTimers();
  const fetcher = vi.fn(async () => Response.json(fixtures["mid-third"].live));
  vi.stubGlobal("fetch", fetcher);
  const visibility = vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
  const { result } = renderHook(() => useLive());
  expect(result.current.loading).toBe(true);
  await act(async () => vi.advanceTimersByTimeAsync(0));
  expect(result.current.data).toEqual(fixtures["mid-third"].live);
  await act(async () => vi.advanceTimersByTimeAsync(10_000));
  expect(fetcher).toHaveBeenCalledTimes(2);
  visibility.mockReturnValue("hidden");
  act(() => document.dispatchEvent(new Event("visibilitychange")));
  await act(async () => vi.advanceTimersByTimeAsync(60_000));
  expect(fetcher).toHaveBeenCalledTimes(2);
  fetcher.mockRejectedValueOnce(new Error("synthetic outage"));
  visibility.mockReturnValue("visible");
  await act(async () => document.dispatchEvent(new Event("visibilitychange")));
  expect(fetcher).toHaveBeenCalledTimes(3);
  expect(result.current.error?.message).toBe("synthetic outage");
});
