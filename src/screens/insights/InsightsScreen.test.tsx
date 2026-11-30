import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { playerInsights } from "../../model/insights";
import { InsightCards, InsightsScreen } from "./InsightsScreen";

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

const cards = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>(".card")];

async function open(fixture: string) {
  window.history.replaceState(null, "", `/insights?fixture=${fixture}`);
  const { container } = render(<InsightsScreen />);
  await screen.findAllByText("Pace", { exact: false });
  return container;
}

describe("Insights screen", () => {
  it("labels the screen and every card not advice", async () => {
    const root = await open("mid-third");
    await screen.findByText(/reached 20 points in 7 of the last 9 games/);
    // The screen's own card (with the threshold picker), four player cards and two team cards.
    const all = cards(root);
    expect(all).toHaveLength(7);
    for (const card of all) expect(within(card).getByText("Not advice")).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1, name: "Insights" })).toBeTruthy();
  });

  it("contains no outbound link", async () => {
    const root = await open("mid-third");
    await screen.findByText(/reached 20 points/);
    const external = [...root.querySelectorAll("[href]")].map((el) => el.getAttribute("href"))
      .filter((href) => href !== null && /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(href));
    expect(external).toEqual([]);
    expect(root.querySelectorAll("a")).toHaveLength(0);
  });

  it("recounts the hit rate when the threshold changes", async () => {
    await open("mid-third");
    await screen.findByText(/reached 20 points in 7 of the last 9 games/);
    fireEvent.click(screen.getByRole("radio", { name: "25" }));
    expect(await screen.findByText(/reached 25 points in 4 of the last 9 games/)).toBeTruthy();
    expect((screen.getByRole("radio", { name: "25" }) as HTMLInputElement).checked).toBe(true);
  });

  it("says team trends are not available when the season has none, never a short sample", async () => {
    // The sparse fixture's season has `trends: []`, as the live season API does today (#36).
    window.history.replaceState(null, "", "/insights?fixture=sparse");
    const { container: root } = render(<InsightsScreen />);
    expect(await screen.findByText("Team trends are not available yet")).toBeTruthy();
    expect(screen.queryByText("Not enough games yet")).toBeNull();
    expect(screen.queryByRole("heading", { name: /pace|defense/i })).toBeNull();
    expect(screen.getByText(/No players on the roster yet/)).toBeTruthy();
    for (const card of cards(root)) expect(within(card).getByText("Not advice")).toBeTruthy();
  });
});

describe("Insight cards", () => {
  it("show the not-enough-games state for short logs, without a chart", () => {
    const short = { player: { id: "p1", name: "Player One" },
      games: [12, 30, 18].map((points, i) => ({ gameId: `g${i}`, date: `2026-11-0${i + 1}`,
        opponent: { id: "t1", name: "Synthetic Stars", abbreviation: "SYN" }, side: "home" as const,
        stats: { points, minutes: 30, usagePct: 20 } })) };
    const { container } = render(<InsightCards insights={playerInsights(short, 20)} />);
    const all = cards(container);
    expect(all).toHaveLength(4);
    for (const card of all) {
      expect(within(card).getByText("Not advice")).toBeTruthy();
      expect(within(card).getByText("Not enough games yet")).toBeTruthy();
    }
    expect(container.querySelector("svg")).toBeNull();
  });
});
