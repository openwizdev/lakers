import { describe, expect, it } from "vitest";
import { fixtures } from "../../contract/fixtures";
import { parseQuestion } from "./index";

const { roster } = fixtures["mid-third"].season;
const reed = { kind: "player", playerId: "h1" };
const team = { kind: "team-games" };

describe("Ask questions", () => {
  it.each([
    ["Reed points last 5 games", reed, "Points", "Last 5 games", "Game"],
    ["Avery Reed PTS last 1 game", reed, "Points", "Last 1 game", "Game"],
    [" REED   points this season? ", reed, "Points", "This season", "Game"],
    ["RÉÉD rebounds this season", reed, "Rebounds", "This season", "Game"],
    ["Reed assists this season", reed, "Assists", "This season", "Game"],
    ["show me Reed's minutes", reed, "Minutes", "This season", "Game"],
    ["Reed plus-minus by month", reed, "Plus-minus", "By month", "Month"],
    ["Reed +/- last 4 games", reed, "Plus-minus", "Last 4 games", "Game"],
    ["Reed 3PT% home", { ...reed, side: "home" }, "3PT%", "This season · Home", "Game"],
    ["Reed 3 point percentage away this season", { ...reed, side: "away" }, "3PT%", "This season · Away", "Game"],
    ["how has Reed shot from three in the last ten games?", reed, "3PT%", "Last 10 games", "Game"],
    ["Reed rebounds last two away games", { ...reed, side: "away" }, "Rebounds", "Last 2 games · Away", "Game"],
    ["Reed AST at home by month", { ...reed, side: "home" }, "Assists", "By month · Home", "Month"],
    ["Reed MIN on the road", { ...reed, side: "away" }, "Minutes", "This season · Away", "Game"],
    ["Reed REB last 12 games at home", { ...reed, side: "home" }, "Rebounds", "Last 12 games · Home", "Game"],
    ["Rowan Bell minutes this season", { kind: "player", playerId: "h6" }, "Minutes", "This season", "Game"],
    ["Montgomery-Wellington points", { kind: "player", playerId: "h5" }, "Points", "This season", "Game"],
    ["Lakers points last 3 games", team, "Points", "Last 3 games", "Game"],
    ["LA Lakers plus minus away", { ...team, side: "away" }, "Plus-minus", "This season · Away", "Game"],
    ["Los Angeles Lakers points by month", team, "Points", "By month", "Month"],
    ["LAL points home last 4 games", { ...team, side: "home" }, "Points", "Last 4 games · Home", "Game"],
    ["Lakers 3PT% by month", { kind: "team-monthly" }, "3PT%", "By month", "Month"],
  ])("parses %s", (question, request, stat, span, axis) => {
    expect(parseQuestion(question, roster)).toMatchObject({
      kind: "chart",
      request,
      spec: {
        kind: axis === "Month" ? "bar" : "line",
        title: expect.stringContaining(` · ${stat} · ${span}`),
        axes: { x: { label: axis }, y: { label: stat } },
        series: [{ column: 1, label: stat }],
        table: { columns: [axis, stat], rows: [] },
      },
    });
  });

  it.each([
    "", "Who should close?", "trade Reed points", "Reed points in 2020",
    "Reed points last 0 games", "Reed points last 3 game", "Reed points last 1.5 games",
    "Reed points this season by month last 2 games", "Reed points home away",
    "Reed points last 1 games vs Boston", "Lakers rebounds this season",
    "Lakers 3PT% by month home", "Lakers 3PT% last 10 games",
    "Lakers 3PT% and points by month", "Do we bet on the Lakers?",
  ])("refuses %j with usable examples", (question) => {
    expect(parseQuestion(question, roster)).toMatchObject({
      kind: "refusal",
      examples: ["Reed points last 5 games", "Reed assists this season", "Lakers 3PT% by month"],
    });
  });

  it("prefers an exact full name and refuses an ambiguous surname", () => {
    const shared = [...roster, { id: "another", name: "Taylor Reed" }];
    expect(parseQuestion("Reed points", shared)).toMatchObject({ kind: "refusal" });
    expect(parseQuestion("Avery Reed points", shared)).toMatchObject({
      request: { kind: "player", playerId: "h1" },
    });
  });
});
