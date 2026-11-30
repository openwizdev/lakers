import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { ChartSpec } from "../contract/chart";
import { ditherCells } from "../design/dither";
import { colors } from "../design/tokens";
import { defaultWidth, formatValue, geometry, yScale, type Geometry } from "./scale";

/** A stable, URL-safe id for this chart's pattern. */
export function usePatternId(): string {
  return `dither-${useId().replace(/[^A-Za-z0-9_-]/g, "")}`;
}

/** A dither pattern tile in `color`, for `fill="url(#id)"`; 2px pixels. */
export function DitherPattern({ id, color, level = 0.5 }: { id: string; color: string; level?: number }) {
  return (
    <pattern id={id} width={8} height={8} patternUnits="userSpaceOnUse">
      {ditherCells(level).map((c) => (
        <rect key={`${c.x}-${c.y}`} x={c.x * 2} y={c.y * 2} width={2} height={2} fill={color} />
      ))}
    </pattern>
  );
}

/**
 * A value label on a mark, on an opaque surface-coloured backing, so it keeps
 * its contrast where it sits over the dither texture or a line.
 */
export function MarkLabel({
  x,
  y,
  fill,
  anchor = "middle",
  sub = false,
  children,
}: {
  x: number;
  y: number;
  fill: string;
  anchor?: "start" | "middle" | "end";
  sub?: boolean;
  children: string;
}) {
  // 12px bold text: about 7px a character, plus 4px padding on each side.
  const width = children.length * 7 + 8;
  const left = anchor === "start" ? x - 4 : anchor === "end" ? x - width + 4 : x - width / 2;
  return (
    <>
      <rect x={left} y={y - 12} width={width} height={16} rx={3} fill={colors.surface} />
      <text data-mark x={x} y={y} textAnchor={anchor} fill={fill} className={sub ? "chart-label chart-label-sub" : "chart-label"}>
        {children}
      </text>
    </>
  );
}

/** The chart's x labels: the first, the middle and the last row. */
export function XLabels({ spec, g, x }: { spec: ChartSpec; g: Geometry; x: (i: number) => number }) {
  const n = spec.table.rows.length;
  const picks = [...new Set([0, Math.floor((n - 1) / 2), n - 1])].filter((i) => i >= 0 && i < n);
  return (
    <g className="chart-axis">
      {picks.map((i) => (
        <text key={i} x={x(i)} y={g.height - 8} textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"}>
          {String(spec.table.rows[i]![0])}
        </text>
      ))}
    </g>
  );
}

/** Dashed reference lines across the plot, each labelled at its right end. */
export function ReferenceLines({
  spec,
  g,
  lines,
}: {
  spec: ChartSpec;
  g: Geometry;
  lines: readonly { value: number; label: string }[];
}) {
  const y = yScale(spec, g);
  return (
    <g className="chart-ref">
      {lines.map((l) => (
        <g key={l.value} data-reference={l.value}>
          <line x1={g.x0} x2={g.x1} y1={y(l.value)} y2={y(l.value)} strokeDasharray="4 4" />
          <text x={g.x1 + 4} y={y(l.value) + 4}>
            {l.label}
          </text>
        </g>
      ))}
    </g>
  );
}

/** The data table behind the chart: hidden on screen, read by screen readers. */
function DataTable({ spec }: { spec: ChartSpec }) {
  const unit = spec.axes.y.unit;
  return (
    <table className="vh">
      <caption>{spec.title}</caption>
      <thead>
        <tr>
          {spec.table.columns.map((c) => (
            <th key={c} scope="col">
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {spec.table.rows.map((row, r) => (
          <tr key={r}>
            {row.map((cell, c) => (
              <td key={c}>
                {cell === null ? "—" : typeof cell === "number" && c > 0 ? formatValue(cell, unit) : String(cell)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** The container's width, followed as it resizes; `defaultWidth` until measured. */
function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(defaultWidth);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      if (el.clientWidth > 0) setWidth(el.clientWidth);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, width };
}

/**
 * The figure every chart sits in: its title, the SVG and its data table. The
 * SVG draws at its container's real width, so it never overflows and its
 * labels keep their size from 390 px phones to desktops.
 */
export function Frame({ spec, children }: { spec: ChartSpec; children: (g: Geometry) => ReactNode }) {
  const titleId = `${usePatternId()}-title`;
  const { ref, width } = useWidth();
  const g = geometry(width);
  return (
    <figure className="chart" data-kind={spec.kind} aria-labelledby={titleId}>
      <figcaption id={titleId} className="chart-title">
        {spec.title}
      </figcaption>
      <div ref={ref} className="chart-box">
        <svg role="img" aria-label={spec.title} viewBox={`0 0 ${g.width} ${g.height}`} width="100%" className="chart-svg">
          {children(g)}
        </svg>
      </div>
      <DataTable spec={spec} />
    </figure>
  );
}
