import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { contrastPairs } from "./tokens";
import { bayer4, ditherCells } from "./dither";
import { BigNumber } from "./BigNumber";
import { Chip } from "./Chip";
import { Tabs } from "./Tabs";
import { Shell } from "./Shell";

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

// WCAG 2.x relative luminance and contrast ratio, written from the spec text.
function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

describe("tokens", () => {
  it("measures contrast the WCAG way", () => {
    expect(contrast("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contrast("#777777", "#FFFFFF")).toBeCloseTo(4.48, 2);
  });

  it("names the text and chip colour pairs, including gold on near-black", () => {
    const names = contrastPairs.map((p) => p.name);
    expect(names).toEqual(expect.arrayContaining(["text on bg", "muted on surface", "gold on bg"]));
    expect(names.filter((n) => n.startsWith("chip ")).length).toBeGreaterThanOrEqual(4);
  });

  it.each(contrastPairs.map((p) => [p.name, p.fg, p.bg] as const))(
    "%s passes 4.5:1",
    (_name, fg, bg) => {
      expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
    },
  );
});

describe("dither", () => {
  it("uses the standard 4x4 Bayer matrix", () => {
    expect(bayer4).toEqual([
      [0, 8, 2, 10],
      [12, 4, 14, 6],
      [3, 11, 1, 9],
      [15, 7, 13, 5],
    ]);
  });

  it("lights cells in Bayer order as the level rises", () => {
    expect(ditherCells(0)).toEqual([]);
    expect(ditherCells(1)).toHaveLength(16);
    expect(ditherCells(0.25)).toHaveLength(4);
    // A quarter level lights the four lowest thresholds: 0, 1, 2 and 3.
    expect(ditherCells(0.25)).toEqual(
      expect.arrayContaining([
        { x: 0, y: 0 },
        { x: 2, y: 2 },
        { x: 2, y: 0 },
        { x: 0, y: 2 },
      ]),
    );
  });
});

describe("components", () => {
  it("BigNumber shows its value and label", () => {
    render(<BigNumber value="28-14" label="Record" />);
    expect(screen.getByText("28-14")).toBeTruthy();
    expect(screen.getByText("Record")).toBeTruthy();
  });

  it("Chip carries its tone and text", () => {
    render(<Chip tone="gold">A</Chip>);
    expect(screen.getByText("A").getAttribute("data-tone")).toBe("gold");
  });

  it("Tabs switch the visible panel", () => {
    render(
      <Tabs
        label="Box score views"
        tabs={[
          { id: "box", label: "Box score", panel: <p>box panel</p> },
          { id: "plays", label: "Plays", panel: <p>plays panel</p> },
        ]}
      />,
    );
    expect(screen.getByText("box panel")).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: "Plays" }));
    expect(screen.getByText("plays panel")).toBeTruthy();
    expect(screen.queryByText("box panel")).toBeNull();
    expect(screen.getByRole("tab", { name: "Plays" }).getAttribute("aria-selected")).toBe("true");
  });
});

describe("Shell", () => {
  const registry = [
    { path: "/", label: "Live", element: <p>live</p> },
    { path: "/season", label: "Season", element: <p>season</p> },
  ];

  it("builds the tab bar from the registry and marks the current screen", () => {
    render(
      <Shell routes={registry} path="/season">
        <p>content</p>
      </Shell>,
    );
    const nav = screen.getByRole("navigation", { name: "Screens" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((l) => l.textContent)).toEqual(["Live", "Season"]);
    expect(links.map((l) => l.getAttribute("href"))).toEqual(["/", "/season"]);
    expect(within(nav).getByRole("link", { name: "Season" }).getAttribute("aria-current")).toBe("page");
    expect(within(nav).getByRole("link", { name: "Live" }).getAttribute("aria-current")).toBeNull();
    expect(screen.getByText("content")).toBeTruthy();
  });

  it("navigates in place when a tab is clicked", () => {
    let popped = false;
    window.addEventListener("popstate", () => (popped = true), { once: true });
    render(<Shell routes={registry} path="/" />);
    fireEvent.click(screen.getByRole("link", { name: "Season" }));
    expect(window.location.pathname).toBe("/season");
    expect(popped).toBe(true);
  });
});
