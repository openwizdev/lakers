import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { App } from "../../App";
import { fixtures } from "../../contract/fixtures";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
});

it("shows the fixture season from the Season tab", async () => {
  window.history.replaceState(null, "", "/season?fixture=no-game");
  render(<App />);

  expect(await screen.findByRole("heading", { name: "Los Angeles Lakers" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Season" }).getAttribute("aria-current")).toBe("page");
  expect(screen.getByText("8–4")).toBeTruthy();
  expect(screen.getByText("#2")).toBeTruthy();
  const standings = within(screen.getByRole("table", { name: "West standings" }));
  expect(standings.getByRole("row", { name: "2 Los Angeles Lakers 8 4" }).hasAttribute("data-season-team")).toBe(true);
  expect(standings.getByRole("row", { name: "1 Bay City Comets 9 3" }).hasAttribute("data-season-team")).toBe(false);
  expect(screen.getByText("at Bay City Comets")).toBeTruthy();
  expect(screen.getByText("104–102 vs Bay City Comets")).toBeTruthy();
  for (const [name, row] of [
    ["Monthly net rating", "2026-11 5.3"],
    ["Offense rank", "2026-10 11"],
    ["Defense rank", "2026-11 9"],
  ]) {
    expect(within(screen.getByRole("table", { name })).getByRole("row", { name: row })).toBeTruthy();
  }
  expect(screen.getByText(/Updated Nov 13/)).toBeTruthy();
});

it("explains the empty schedule in the sparse fixture", async () => {
  window.history.replaceState(null, "", "/season?fixture=sparse");
  render(<App />);

  expect(await screen.findByText("No upcoming games scheduled.")).toBeTruthy();
  expect(screen.getByText("No completed games available.")).toBeTruthy();
});

it("shows a coming-soon state when the season API has no trends", async () => {
  vi.stubGlobal("fetch", async () => Response.json({ ...fixtures["no-game"].season, trends: [] }));
  window.history.replaceState(null, "", "/season");
  render(<App />);

  expect(await screen.findByText("Trends coming soon.")).toBeTruthy();
  expect(screen.queryAllByRole("figure")).toHaveLength(0);
});

it("orders games by date and caps upcoming games and last-ten form", async () => {
  const season = fixtures["no-game"].season;
  const [final, scheduled] = season.schedule;
  if (!final || !scheduled) throw new Error("Expected two fixture games");
  const games = Array.from({ length: 12 }, (_, index) => {
    const day = String(12 - index).padStart(2, "0");
    return [
      { ...scheduled, id: `next-${day}`, startsAt: `2026-12-${day}T23:00:00Z` },
      { ...final, id: `final-${day}`, startsAt: `2026-11-${day}T23:00:00Z` },
    ];
  }).flat();
  vi.stubGlobal("fetch", async () => Response.json({ ...season, schedule: games }));
  window.history.replaceState(null, "", "/season");
  render(<App />);

  const upcoming = within(await screen.findByRole("list", { name: "Next five games" }));
  const recent = within(screen.getByRole("list", { name: "Last 10 games" }));
  const times = (list: ReturnType<typeof within>) =>
    list.getAllByRole("listitem").map((item: HTMLElement) => item.querySelector("time")?.dateTime.slice(5, 10));
  expect(times(upcoming)).toEqual(["12-01", "12-02", "12-03", "12-04", "12-05"]);
  expect(times(recent)).toEqual(["11-12", "11-11", "11-10", "11-09", "11-08", "11-07", "11-06", "11-05", "11-04", "11-03"]);
});
