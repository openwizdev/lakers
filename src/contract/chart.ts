export interface ChartAxis {
  label: string;
  /** For example, "%" or "points". */
  unit?: string;
  domain?: readonly [number, number];
}

export interface ChartSeries {
  /** Index into the table columns and row cells. */
  column: number;
  label: string;
}

export interface ChartSpec {
  kind: "line" | "bar" | "area";
  title: string;
  axes: { x: ChartAxis; y: ChartAxis };
  series: readonly ChartSeries[];
  /** A label or numeric x value followed by the series values. Null marks a gap. */
  table: {
    columns: readonly [string, ...string[]];
    rows: readonly (readonly [string | number, ...(number | null)[]])[];
  };
  referenceLines?: readonly { value: number; label: string }[];
  markPeak?: boolean;
}
