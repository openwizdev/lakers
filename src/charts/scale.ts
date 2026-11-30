import type { ChartSpec } from "../contract/chart";

/** A chart's drawing box in CSS px, and the plot area inside it. */
export interface Geometry {
  width: number;
  height: number;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/** The width a chart draws at before it has measured its container. */
export const defaultWidth = 358;

/**
 * The box for a container `width` px wide: the chart draws at its real size,
 * so labels stay 12px at every width. Height follows width within limits.
 */
export function geometry(width: number): Geometry {
  const w = Math.max(240, Math.round(width));
  const height = Math.round(Math.min(280, Math.max(170, w * 0.42)));
  return { width: w, height, x0: 10, x1: w - 40, y0: 26, y1: height - 26 };
}

/** The value of series column `column` in each row, null for a gap. */
export function seriesValues(spec: ChartSpec, column: number): (number | null)[] {
  return spec.table.rows.map((row) => {
    const v = row[column];
    return typeof v === "number" && Number.isFinite(v) ? v : null;
  });
}

/**
 * The y domain: the spec's, or the data's range, padded. Bars always include
 * zero (a spec's own domain is widened to it), so every bar grows from a zero
 * baseline and its length stays proportional to its value, even when every
 * value is negative.
 */
export function yDomain(spec: ChartSpec): [number, number] {
  const given = spec.axes.y.domain;
  if (given) return spec.kind === "bar" ? [Math.min(0, given[0]), Math.max(0, given[1])] : [given[0], given[1]];
  const values = spec.series.flatMap((s) => seriesValues(spec, s.column)).filter((v): v is number => v !== null);
  if (values.length === 0) return [0, 1];
  let lo = Math.min(...values);
  let hi = Math.max(...values);
  if (spec.kind === "bar") {
    lo = Math.min(0, lo);
    hi = Math.max(0, hi);
    if (lo === hi) hi = 1;
    const pad = (hi - lo) * 0.1;
    // Pad only away from zero, to leave room for the value labels.
    return [lo < 0 ? lo - pad : 0, hi > 0 ? hi + pad : 0];
  }
  if (lo === hi) {
    lo -= 1;
    hi += 1;
  }
  const pad = (hi - lo) * 0.1;
  return [lo - pad, hi + pad];
}

export function yScale(spec: ChartSpec, g: Geometry): (v: number) => number {
  const [lo, hi] = yDomain(spec);
  return (v) => g.y1 - ((Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo)) * (g.y1 - g.y0);
}

/** Row i's x position: by its numeric x value when every row has one, else evenly spaced. */
export function xScale(spec: ChartSpec, g: Geometry): (i: number) => number {
  const xs = spec.table.rows.map((r) => r[0]);
  const n = xs.length;
  if (xs.every((x): x is number => typeof x === "number") && n > 1) {
    const lo = Math.min(...xs);
    const hi = Math.max(...xs);
    if (hi > lo) return (i) => g.x0 + ((xs[i]! - lo) / (hi - lo)) * (g.x1 - g.x0);
  }
  return (i) => (n <= 1 ? (g.x0 + g.x1) / 2 : g.x0 + (i / (n - 1)) * (g.x1 - g.x0));
}

/** A value as people read it: "71%", "34", "2.5". */
export function formatValue(v: number, unit?: string): string {
  const n = Math.round(v * 10) / 10;
  return unit === "%" ? `${n}%` : `${n}`;
}

/** Splits a series into runs of consecutive points, breaking at gaps. */
export function segments(values: readonly (number | null)[]): { i: number; v: number }[][] {
  const out: { i: number; v: number }[][] = [];
  let run: { i: number; v: number }[] = [];
  values.forEach((v, i) => {
    if (v === null) {
      if (run.length) out.push(run);
      run = [];
    } else run.push({ i, v });
  });
  if (run.length) out.push(run);
  return out;
}
