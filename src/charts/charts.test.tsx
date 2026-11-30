import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import type { ChartSpec } from "../contract/chart";
import { Chart, chartPalette } from "./index";
import { colors } from "../design/tokens";

afterEach(cleanup);

const line: ChartSpec = {
  kind: "line",
  title: "Points, last 5 games",
  axes: { x: { label: "Game" }, y: { label: "Points", unit: "points" } },
  series: [{ column: 1, label: "Player One" }],
  table: {
    columns: ["Game", "Points"],
    rows: [
      ["G1", 21],
      ["G2", 34],
      ["G3", null],
      ["G4", 18],
      ["G5", 25],
    ],
  },
  markPeak: true,
};

const bar: ChartSpec = {
  kind: "bar",
  title: "3PT% by month",
  axes: { x: { label: "Month" }, y: { label: "3PT%", unit: "%", domain: [0, 50] } },
  series: [{ column: 1, label: "Lakers" }],
  table: {
    columns: ["Month", "3PT%"],
    rows: [
      ["Oct", 36],
      ["Nov", 39],
      ["Dec", 34],
      ["Jan", 41],
    ],
  },
};

const area: ChartSpec = {
  kind: "area",
  title: "Win probability",
  axes: { x: { label: "Minute" }, y: { label: "Win probability", unit: "%", domain: [0, 100] } },
  series: [{ column: 1, label: "LAL" }],
  table: {
    columns: ["Minute", "LAL"],
    rows: [
      [0, 55],
      [12, 48],
      [24, 62],
      [36, 71],
    ],
  },
};

function figure(spec: ChartSpec) {
  render(<Chart spec={spec} />);
  return screen.getByRole("figure", { name: spec.title });
}

describe("Chart", () => {
  it.each([line, bar, area])("$kind draws an SVG that scales to its container", (spec) => {
    const svg = within(figure(spec)).getByRole("img", { name: spec.title });
    expect(svg.getAttribute("viewBox")).toMatch(/^0 0 \d+ \d+$/);
    expect(svg.getAttribute("width")).toBe("100%");
    expect(svg.querySelector("pattern")).not.toBeNull();
  });

  it.each([line, bar, area])("$kind keeps its data table readable by screen readers", (spec) => {
    const table = within(figure(spec)).getByRole("table", { name: spec.title });
    const header = within(table).getAllByRole("columnheader").map((c) => c.textContent);
    expect(header).toEqual([...spec.table.columns]);
    expect(within(table).getAllByRole("row")).toHaveLength(spec.table.rows.length + 1);
  });

  it("line marks its peak and skips the gap", () => {
    const fig = figure(line);
    const peak = fig.querySelector('[data-peak="true"]');
    expect(peak?.textContent).toContain("34");
    // A null splits the line into two segments.
    expect(fig.querySelectorAll('path[data-series="1"]')).toHaveLength(2);
    expect(within(fig).getByRole("table").textContent).toContain("—");
  });

  it("bar labels every bar with its value and unit", () => {
    const labels = [...figure(bar).querySelectorAll("svg text[data-mark]")].map((t) => t.textContent);
    expect(labels).toEqual(["36%", "39%", "34%", "41%"]);
  });

  it("area draws a 50% line and labels its last point with the series", () => {
    const fig = figure(area);
    expect(fig.querySelector('[data-reference="50"]')?.textContent).toContain("50%");
    const end = [...fig.querySelectorAll("svg text[data-mark]")].map((t) => t.textContent);
    expect(end).toContain("LAL 71%");
  });
});

describe("review fixes", () => {
  it("R1: all-negative bars grow from zero, so their lengths keep the values' 5:1 ratio", () => {
    const minus: ChartSpec = {
      ...bar,
      title: "Plus-minus by month",
      axes: { x: { label: "Month" }, y: { label: "+/-" } },
      table: { columns: ["Month", "+/-"], rows: [["Oct", -10], ["Nov", -2]] },
    };
    const heights = [...figure(minus).querySelectorAll('rect[fill^="url("]')].map((r) =>
      Number(r.getAttribute("height")),
    );
    expect(heights).toHaveLength(2);
    expect(heights[0]! / heights[1]!).toBeCloseTo(5, 5);
  });

  it("R1: a bar spec's own domain that leaves out zero still grows bars from zero", () => {
    const narrow: ChartSpec = { ...bar, axes: { ...bar.axes, y: { ...bar.axes.y, domain: [30, 50] } } };
    const heights = [...figure(narrow).querySelectorAll('rect[fill^="url("]')].map((r) =>
      Number(r.getAttribute("height")),
    );
    expect(heights[3]! / heights[2]!).toBeCloseTo(41 / 34, 5);
  });

  it("#41: at 390 px a negative bar's value label stays in the plot, clear of its category label", () => {
    // A 390 px phone: 16 px page gutters and 16 px card padding leave 326 px.
    const width = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(326);
    vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
    const minus: ChartSpec = {
      ...bar,
      title: "Plus-minus by lineup",
      axes: { x: { label: "Lineup" }, y: { label: "+/-" } },
      table: { columns: ["Lineup", "+/-"], rows: [["L1", 2], ["L2", -3]] },
    };
    const fig = figure(minus);
    width.mockRestore();
    vi.unstubAllGlobals();
    expect(fig.querySelector("svg")?.getAttribute("viewBox")).toMatch(/^0 0 326 \d+$/);
    const value = [...fig.querySelectorAll("svg text[data-mark]")].find((t) => t.textContent === "-3")!;
    const category = [...fig.querySelectorAll(".chart-axis text")].find((t) => t.textContent === "L2")!;
    const valueBottom = Number(value.getAttribute("y")) + 4;
    const categoryTop = Number(category.getAttribute("y")) - 12;
    expect(valueBottom).toBeLessThanOrEqual(categoryTop - 4);
    const backing = value.previousElementSibling;
    expect(backing?.tagName.toLowerCase()).toBe("rect");
    expect(contrastRatio(value.getAttribute("fill")!, backing!.getAttribute("fill")!)).toBeGreaterThanOrEqual(4.5);
  });

  it.each([line, area])("R2: $kind labels on the plot sit on an opaque backing that passes 4.5:1", (spec) => {
    const labels = [...figure(spec).querySelectorAll("svg text[data-mark]")];
    expect(labels.length).toBeGreaterThan(0);
    for (const text of labels) {
      const backing = text.previousElementSibling;
      expect(backing?.tagName.toLowerCase()).toBe("rect");
      expect(backing?.getAttribute("fill")).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(contrastRatio(text.getAttribute("fill")!, backing!.getAttribute("fill")!)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

function contrastRatio(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = toLinear(hex) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

// Viénot, Brettel and Mollon (1999) dichromat simulation in linear RGB.
const sims: Record<string, number[][]> = {
  protanopia: [[0.11238, 0.88762, 0], [0.11238, 0.88762, 0], [0.00401, -0.00401, 1]],
  deuteranopia: [[0.29275, 0.70725, 0], [0.29275, 0.70725, 0], [-0.02234, 0.02234, 1]],
  tritanopia: [[1, 0.14461, -0.14461], [0, 0.85924, 0.14076], [0, 0.85924, 0.14076]],
};
function toLinear(hex: string): number[] {
  const n = parseInt(hex.slice(1), 16);
  return [16, 8, 0].map((s) => {
    const c = ((n >> s) & 255) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
}
function lightness(rgb: number[]): number {
  const y = 0.2126 * rgb[0]! + 0.7152 * rgb[1]! + 0.0722 * rgb[2]!;
  return y > 216 / 24389 ? 116 * Math.cbrt(y) - 16 : (24389 / 27) * y;
}

describe("chart palette", () => {
  it.each(Object.keys(sims))("stays distinct from the background and itself under %s", (kind) => {
    const m = sims[kind]!;
    const sim = (hex: string) => {
      const c = toLinear(hex);
      return lightness(m.map((r) => r[0]! * c[0]! + r[1]! * c[1]! + r[2]! * c[2]!));
    };
    const ls = chartPalette.map(sim);
    for (const l of ls) expect(Math.abs(l - sim(colors.bg))).toBeGreaterThan(40);
    for (let i = 0; i < ls.length; i++)
      for (let j = i + 1; j < ls.length; j++) expect(Math.abs(ls[i]! - ls[j]!)).toBeGreaterThan(10);
  });
});
