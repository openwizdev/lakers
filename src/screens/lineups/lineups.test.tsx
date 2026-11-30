import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { fixtures } from "../../contract/fixtures";
import type { GameResponse } from "../../contract/routes";
import { routes } from "../../routes";
import { LineupsScreen, LineupsView } from "./LineupsScreen";

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

/** Each lineup row's text, in order, for the selected sort. */
function rows(sort: "By minutes" | "By net rating") {
  fireEvent.click(screen.getByRole("tab", { name: sort }));
  const list = within(screen.getByRole("tabpanel")).getByRole("list", { name: "Lineups" });
  return within(list).getAllByRole("listitem").map((li) => li.textContent ?? "");
}

// The lineups fixture plus one late change: Sky Ortiz in for Avery Reed with
// 2:00 left, just before the opponent's three. L3 plays two minutes, -3.
const base = fixtures.lineups.game;
const lateChange: GameResponse = {
  ...base,
  plays: [
    ...base.plays.slice(0, 2),
    { id: "late-sub", kind: "substitution", team: "home", period: 4, clock: 120, points: 0, scoreAfter: { home: 2, away: 0 },
      possession: null, player: { id: "h7", name: "Sky Ortiz" }, playerOut: { id: "h1", name: "Avery Reed" },
      description: "Sky Ortiz replaces Avery Reed" },
    ...base.plays.slice(2),
  ],
};

describe("Lineup lab", () => {
  it("is registered as the Lineups tab", () => {
    expect(routes.find((r) => r.path === "/lineups")?.label).toBe("Lineups");
  });

  it("renders the lineups fixture in fixture mode with both sorts", async () => {
    window.history.replaceState(null, "", "/lineups?fixture=lineups");
    render(<LineupsScreen />);
    await screen.findByRole("heading", { name: "Who should close" });
    for (const sort of ["By minutes", "By net rating"] as const) {
      const [first, second] = rows(sort);
      expect(first).toContain("Reed · Vale · Mills · Brooks · Montgomery-Wellington");
      expect(first).toMatch(/24:00.*\+2.*\+400\.0/);
      expect(second).toContain("Reed · Vale · Mills · Brooks · Bell");
      expect(second).toMatch(/24:00.*−3.*−600\.0/);
    }
  });

  it("orders by minutes or net rating, and the pick explains itself in one line", () => {
    render(<LineupsView game={lateChange} />);
    expect(rows("By minutes").map((r) => r.slice(0, 2))).toEqual(["L1", "L2", "L3"]);
    expect(rows("By net rating").map((r) => r.slice(0, 2))).toEqual(["L1", "L3", "L2"]);
    const pick = screen.getByRole("heading", { name: "Who should close" }).closest("section")!;
    expect(pick.textContent).toContain("Montgomery-Wellington");
    expect(within(pick).getByText(/net rating/i, { selector: "p" }).textContent).toContain("+400.0");
  });

  it("puts the small-sample chip on lineups under five minutes, and only there", () => {
    render(<LineupsView game={lateChange} />);
    const flagged = rows("By minutes").map((r) => r.includes("Small sample"));
    expect(flagged).toEqual([false, false, true]);
  });

  it("says so when the game has no lineup data", () => {
    render(<LineupsView game={{ ...base, boxScore: null }} />);
    expect(screen.getByText(/no lineup data/i)).toBeTruthy();
  });

  it("R1: with no play-by-play it shows no lineups and no pick", () => {
    render(<LineupsView game={{ ...base, plays: [] }} />);
    expect(screen.queryByRole("heading", { name: "Who should close" })).toBeNull();
    expect(screen.getByText(/play-by-play/i)).toBeTruthy();
  });

  it("R2: a substitution split into out and in records keeps both lineups", () => {
    const [, swap] = base.plays;
    if (swap?.kind !== "substitution") throw new Error("the fixture's second play is its substitution");
    const split: GameResponse = { ...base, plays: [base.plays[0]!, { ...swap, id: "out", player: null },
      { ...swap, id: "in", playerOut: null }, base.plays[2]!] };
    render(<LineupsView game={split} />);
    const [first, second] = rows("By minutes");
    expect([first, second].map((r) => r?.match(/24:00/) !== null)).toEqual([true, true]);
    expect(second).toContain("Bell");
  });

  it.each([
    ["with lineups", base],
    ["without lineup data", { ...base, boxScore: null }],
  ])("R3: shows when the sources disagree, %s", (_, game) => {
    render(<LineupsView game={{ ...game, sources: fixtures.disagreement.game.sources }} />);
    const note = screen.getByText(/sources disagree/i);
    expect(note.textContent).toMatch(/home score.*clock.*Fixture A/);
  });
});
