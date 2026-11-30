import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { fixtures, injuryChange } from "../../../contract/fixtures";
import type { InjuriesResponse } from "../../../contract/routes";
import { LiveScreen } from "../LiveScreen";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  window.history.replaceState(null, "", "/");
});

function openFixture(name: string) {
  window.history.replaceState(null, "", `/?fixture=${name}`);
  return render(<LiveScreen />);
}

it.each(["close-finish", "blowout"])("shows the probability chart and named swings for %s", async (name) => {
  openFixture(name);
  expect(await screen.findByRole("img", { name: "Win probability" })).toBeTruthy();
  const swings = screen.getByRole("list", { name: "What swung it" });
  expect(within(swings).getAllByRole("listitem")).toHaveLength(name === "close-finish" ? 2 : 1);
  expect(swings.textContent).toMatch(/[+−]<?\d+(\.\d+)? pp/);
  expect(swings.textContent).toContain(name === "close-finish" ? "Avery Reed makes the go-ahead three" : "Avery Reed makes a jump shot");
});

it("shows each fixture alert once and asks permission only when enabled", async () => {
  const requestPermission = vi.fn(async () => "granted");
  const notify = vi.fn();
  class FakeNotification {
    static permission = "granted";
    static requestPermission = requestPermission;
    constructor(title: string) { notify(title); }
  }
  vi.stubGlobal("Notification", FakeNotification);
  openFixture("close-finish");
  const list = await screen.findByRole("list", { name: "Smart alerts" });
  expect(within(list).getAllByRole("listitem")).toHaveLength(1);
  expect(list.textContent).toContain("Clutch");
  expect(requestPermission).not.toHaveBeenCalled();
  expect(notify).not.toHaveBeenCalled();
  await act(async () => { fireEvent.click(screen.getByRole("checkbox", { name: "Browser notifications" })); });
  expect(requestPermission).toHaveBeenCalledTimes(1);
  expect(notify).not.toHaveBeenCalled();
});

it("notifies only once for a new observed injury transition after opting in", async () => {
  vi.useFakeTimers();
  const notify = vi.fn();
  class FakeNotification {
    static permission = "granted";
    static async requestPermission() { return "granted"; }
    constructor(title: string) { notify(title); }
  }
  vi.stubGlobal("Notification", FakeNotification);
  let injuries: InjuriesResponse = injuryChange.before;
  const data = fixtures["mid-third"];
  vi.stubGlobal("fetch", vi.fn(async (path: string) => {
    const responses: Record<string, unknown> = {
      "/api/live": data.live, [`/api/game/${data.game.game.id}`]: data.game,
      "/api/season": data.season, "/api/injuries": injuries,
    };
    return new Response(JSON.stringify(responses[path]));
  }));
  render(<LiveScreen />);
  await act(async () => { await vi.advanceTimersByTimeAsync(0); });
  await act(async () => { fireEvent.click(screen.getByRole("checkbox", { name: "Browser notifications" })); });
  injuries = injuryChange.after;
  await act(async () => { await vi.advanceTimersByTimeAsync(120_000); });
  expect(screen.getByRole("list", { name: "Smart alerts" }).textContent).toContain("Avery Reed");
  expect(notify).toHaveBeenCalledTimes(1);
  await act(async () => { await vi.advanceTimersByTimeAsync(120_000); });
  expect(notify).toHaveBeenCalledTimes(1);
});
