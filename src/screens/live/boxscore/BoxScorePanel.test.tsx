import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { fixtures } from "../../../contract/fixtures";
import { BoxScorePanel } from "./BoxScorePanel";
import { gameScore } from "./gameScore";

afterEach(cleanup);

const mid = fixtures["mid-third"];
const rows = () => within(screen.getByRole("table", { name: "Box score" })).getAllByRole("row").slice(1);

describe("gameScore", () => {
  it.each([
    // 20 + 0.4·7 − 0.7·13 − 0.4·(4−3) + 0.5·6 + 1 + 0.7·4 + 0.7·0 − 2, worked by hand.
    ["a full line", mid.game.boxScore!.home[0]!.stats, 18.1],
    ["points only", { points: 18 }, 18],
    ["an observed zero", { minutes: 0, points: 0 }, 0],
    ["no stats at all", {}, null],
  ])("scores %s", (_, stats, expected) => {
    const score = gameScore(stats);
    if (expected === null) expect(score).toBeNull();
    else expect(score).toBeCloseTo(expected, 5);
  });
});

describe("BoxScorePanel", () => {
  it("shows the Lakers first and switches teams with the toggle", () => {
    render(<BoxScorePanel live={mid.live} game={mid.game} gameError={null} />);
    expect(screen.getByRole("tab", { name: "LAL", selected: true })).toBeTruthy();
    expect(rows()).toHaveLength(6);
    const first = within(rows()[0]!);
    expect(first.getByText("Avery Reed")).toBeTruthy();
    expect(first.getByTitle("Game score 18.1").textContent).toBe("18.1");
    expect(first.getByText("7-13")).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: "BCC" }));
    expect(rows()).toHaveLength(1);
    expect(within(rows()[0]!).getByText("Riley Lane")).toBeTruthy();
  });

  it("keeps long names whole for reading and shows missing stats as a dash", () => {
    render(<BoxScorePanel live={mid.live} game={mid.game} gameError={null} />);
    const long = rows().find((row) => row.textContent?.includes("Montgomery-Wellington"))!;
    expect(within(long).getByTitle("Jordan Montgomery-Wellington")).toBeTruthy();
    expect(within(long).getAllByText("—").length).toBeGreaterThanOrEqual(11);
    expect(document.body.textContent).not.toMatch(/undefined|null|NaN/);
  });

  it("says when there is no box score yet", () => {
    const sparse = fixtures.sparse;
    render(<BoxScorePanel live={sparse.live} game={sparse.game} gameError={null} />);
    expect(screen.getByText("No box score yet.")).toBeTruthy();
  });

  it("renders nothing with no game on", () => {
    const { container } = render(<BoxScorePanel live={fixtures["no-game"].live} game={null} gameError={null} />);
    expect(container.textContent).toBe("");
  });
});
