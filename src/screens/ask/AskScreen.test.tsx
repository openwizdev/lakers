import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { App } from "../../App";

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

function openAsk(fixture = "mid-third") {
  window.history.replaceState(null, "", `/ask?fixture=${fixture}`);
  render(<App />);
}

describe("Ask screen", () => {
  it.each([
    ["Reed points last 5 games", "Avery Reed · Points · Last 5 games", ["0", "23", "29", "20", "25"]],
    ["Reed assists this season", "Avery Reed · Assists · This season", ["0", "1", "2", "3", "4", "0", "1", "2", "3", "4"]],
    ["Lakers 3PT% by month", "Lakers · 3PT% · By month", ["34.7%", "38.9%"]],
  ])("answers %s from the fixture", async (example, title, values) => {
    openAsk();
    fireEvent.click(await screen.findByRole("button", { name: example }));
    expect(await screen.findByRole("img", { name: title })).toBeTruthy();
    const table = screen.getByRole("table", { name: "Chart data" });
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows.map((row) => within(row).getAllByRole("cell")[1]?.textContent)).toEqual(values);
    expect(screen.getByText(/Updated Nov 14/)).toBeTruthy();
  });

  it("submits through the question form and preserves focus on refusal", async () => {
    openAsk();
    await screen.findByRole("button", { name: "Reed points last 5 games" });
    const input = screen.getByRole("searchbox", { name: "Your question" });
    expect(input.getAttribute("enterkeyhint")).toBe("search");
    input.focus();
    fireEvent.change(input, { target: { value: "Who should close?" } });
    fireEvent.submit(screen.getByRole("search", { name: "Ask the stats" }));
    const refusal = await screen.findByText(/couldn’t answer/);
    expect(within(refusal.parentElement!).getAllByRole("button")).toHaveLength(3);
    expect(document.activeElement).toBe(input);
  });

  it("shows an empty answer for a supported question with sparse data", async () => {
    openAsk("sparse");
    fireEvent.click(await screen.findByRole("button", { name: "Lakers 3PT% by month" }));
    expect(await screen.findByText("No matching stats are available.")).toBeTruthy();
    expect(screen.queryByRole("img")).toBeNull();
  });

});
