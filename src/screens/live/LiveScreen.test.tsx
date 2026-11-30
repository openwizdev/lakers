import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fixtures } from "../../contract/fixtures";
import { routes } from "../../routes";
import { LiveScreen } from "./LiveScreen";
import { livePanels, type LivePanel } from "./panels";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
});

/** Renders the Live screen in fixture mode, after its data has loaded. */
async function renderFixture(name: string, panels?: LivePanel[]) {
  window.history.replaceState(null, "", `/?fixture=${name}`);
  render(<LiveScreen panels={panels} />);
  await screen.findByTestId("live-ready");
}

/** Answers /api/live from `live` and /api/game/:id from `game` (a body, or a status code for an error). */
function stubApi(live: unknown, game: () => unknown) {
  vi.stubGlobal("fetch", vi.fn(async (path: string) => {
    const body = path === "/api/live" ? live : game();
    return typeof body === "number" ? Response.json({ error: "synthetic outage" }, { status: body }) : Response.json(body);
  }));
}
const panel = (title: string) => within(screen.getByRole("heading", { name: title }).closest("section")!);

const board = () => screen.getByRole("region", { name: "Scoreboard" });
const playTexts = () => within(screen.getByRole("list", { name: "Plays" }))
  .getAllByRole("listitem").map((item) => item.textContent ?? "");

describe("Live screen in fixture mode", () => {
  it("shows a game in progress: big scores, period, clock, quarters and freshness", async () => {
    await renderFixture("mid-third");
    const scores = within(board());
    expect(scores.getByLabelText("Los Angeles Lakers score").textContent).toBe("74");
    expect(scores.getByLabelText("Bay City Comets score").textContent).toBe("69");
    expect(scores.getByLabelText("Period").textContent).toBe("Q3");
    expect(scores.getByText("5:51")).toBeTruthy();
    expect(scores.getByText("LIVE")).toBeTruthy();
    const quarters = within(screen.getByRole("table", { name: "Score by period" }));
    expect(quarters.getByRole("row", { name: /^LAL 25 29 20 – 74$/ })).toBeTruthy();
    expect(quarters.getByRole("row", { name: /^BCC 24 25 20 – 69$/ })).toBeTruthy();
    expect(scores.getByText(/^Updated .+ · Fixture A$/)).toBeTruthy();
    const strip = within(screen.getByRole("status", { name: "Score strip" }));
    expect(strip.getByText("Q3 · 5:51")).toBeTruthy();
  });

  it("lists plays newest first and highlights scoring plays", async () => {
    await renderFixture("close-finish");
    expect(within(board()).getByText("FINAL")).toBeTruthy();
    const texts = playTexts();
    expect(texts[0]).toContain("Avery Reed makes the go-ahead three");
    expect(texts[1]).toContain("Riley Lane makes a three");
    const first = within(screen.getByRole("list", { name: "Plays" })).getAllByRole("listitem")[0]!;
    expect(first.dataset.scoring).toBe("true");
    expect(within(first).getByText("+3")).toBeTruthy();
    expect(within(first).getByText("Q4 0:04")).toBeTruthy();
    expect(within(first).getByText("102–104")).toBeTruthy();
  });

  it("shows the last result and the next game when no game is on", async () => {
    await renderFixture("no-game");
    expect(screen.getByRole("heading", { name: "No game on" })).toBeTruthy();
    const last = within(screen.getByRole("region", { name: "Last game" }));
    expect(last.getByText("W")).toBeTruthy();
    expect(last.getByLabelText("Los Angeles Lakers score").textContent).toBe("104");
    expect(last.getByLabelText("Bay City Comets score").textContent).toBe("102");
    const next = within(screen.getByRole("region", { name: "Next game" }));
    expect(next.getByText("LAL @ BCC")).toBeTruthy();
    expect(screen.queryByRole("region", { name: "Scoreboard" })).toBeNull();
  });

  it("keeps a long feed short until asked for all of it", async () => {
    await renderFixture("long-feed");
    expect(playTexts()).toHaveLength(30);
    fireEvent.click(screen.getByRole("button", { name: "Show all 151 plays" }));
    expect(playTexts()).toHaveLength(151);
    expect(playTexts()[0]).toContain("Avery Reed makes a jump shot");
  });

  it("notes a source disagreement with both values", async () => {
    await renderFixture("disagreement");
    const note = within(screen.getByText("The sources disagree.").closest<HTMLElement>("[role=note]")!);
    expect(note.getByText("The sources disagree.")).toBeTruthy();
    expect(note.getByText("LAL score: 74 here, 76 from Fixture B")).toBeTruthy();
    expect(note.getByText("Clock: 5:51 here, 5:57 from Fixture B")).toBeTruthy();
  });

  it("shows no disagreement note when the sources agree", async () => {
    await renderFixture("mid-third");
    expect(screen.queryByRole("note")).toBeNull();
  });

  it("renders missing, zero and sparse games without broken text", async () => {
    await renderFixture("missing");
    expect(within(board()).getByLabelText("Clock").textContent).toBe("—");
    expect(document.body.textContent).not.toMatch(/undefined|null|NaN/);
    cleanup();
    await renderFixture("zero");
    expect(within(board()).getByText("12:00")).toBeTruthy();
    expect(screen.getByText("No plays yet.")).toBeTruthy();
    cleanup();
    await renderFixture("sparse");
    expect(screen.getByText("No plays yet.")).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/undefined|null|NaN/);
  });

  it("renders registered panels in order, under the score", async () => {
    const panels: LivePanel[] = [
      { id: "first", Panel: ({ live }) => <p>first panel {live.game?.id}</p> },
      { id: "second", Panel: ({ game }) => <p>second panel {game?.plays.length}</p> },
    ];
    await renderFixture("mid-third", panels);
    const first = await screen.findByText("first panel game-mid-third");
    const second = await screen.findByText("second panel 1");
    expect(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(board().compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("registers the box score panel and the Live screen at the root path", () => {
    expect(livePanels.map((panel) => panel.id)).toContain("boxscore");
    expect(routes.find((route) => route.path === "/")?.label).toBe("Live");
  });
});

describe("Live screen against the API", () => {
  it("updates as the game advances", async () => {
    vi.useFakeTimers();
    let state: "mid-third" | "close-finish" = "mid-third";
    vi.stubGlobal("fetch", vi.fn(async (path: string) =>
      Response.json(path === "/api/live" ? fixtures[state].live : fixtures[state].game)));
    render(<LiveScreen />);
    await act(async () => vi.advanceTimersByTimeAsync(0));
    expect(within(board()).getByLabelText("Los Angeles Lakers score").textContent).toBe("74");
    state = "close-finish";
    await act(async () => vi.advanceTimersByTimeAsync(10_000));
    expect(within(board()).getByLabelText("Los Angeles Lakers score").textContent).toBe("104");
    expect(within(board()).getByText("FINAL")).toBeTruthy();
  });

  it("says when the game detail can't load, in both detail panels", async () => {
    stubApi(fixtures["mid-third"].live, () => 502);
    render(<LiveScreen />);
    expect(await screen.findByText("Couldn't load the plays: synthetic outage. Retrying.")).toBeTruthy();
    expect(panel("Box score").getByText("Couldn't load the box score: synthetic outage. Retrying.")).toBeTruthy();
    expect(screen.queryByText(/^Loading/)).toBeNull();
  });

  it("keeps loaded detail on a failed refresh and marks it stale", async () => {
    vi.useFakeTimers();
    let fail = false;
    stubApi(fixtures["mid-third"].live, () => fail ? 502 : fixtures["mid-third"].game);
    render(<LiveScreen />);
    await act(async () => vi.advanceTimersByTimeAsync(0));
    fail = true;
    await act(async () => vi.advanceTimersByTimeAsync(10_000));
    for (const title of ["Plays", "Box score"]) {
      expect(panel(title).getByText(/^Updated .+ · Fixture A · Couldn't refresh: synthetic outage\. Retrying\.$/)).toBeTruthy();
    }
    expect(panel("Plays").getByText("Avery Reed makes a jump shot")).toBeTruthy();
    expect(panel("Box score").getByText("Avery Reed")).toBeTruthy();
  });

  it("labels the detail panels with the detail's own time, source and disagreements", async () => {
    const reading = { name: "Detail source", updatedAt: "2026-11-14T04:20:00Z" };
    const mid = fixtures["mid-third"].game;
    const detail = { ...mid, updatedAt: reading.updatedAt, sources: { kind: "compared", selected: reading,
      other: { name: "Detail backup", updatedAt: "2026-11-14T04:19:00Z" },
      disagreements: [{ field: "score.away", selectedValue: 69, otherValue: 71 }] } };
    stubApi(fixtures["mid-third"].live, () => detail);
    render(<LiveScreen />);
    await screen.findByText("Avery Reed makes a jump shot");
    expect(within(board()).getByText(/^Updated .+ · Fixture A$/)).toBeTruthy();
    for (const title of ["Plays", "Box score"]) {
      expect(panel(title).getByText(/^Updated .+ · Detail source$/)).toBeTruthy();
      expect(panel(title).getByRole("note").textContent)
        .toBe("Sources disagree: BCC score: 69 here, 71 from Detail backup");
    }
  });

  it("says when the data can't load", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: "synthetic outage" }, { status: 503 })));
    render(<LiveScreen />);
    expect(await screen.findByText(/Couldn't load the game: synthetic outage/)).toBeTruthy();
  });
});
