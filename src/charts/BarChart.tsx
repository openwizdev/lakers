import type { ChartSpec } from "../contract/chart";
import { colors } from "../design/tokens";
import { DitherPattern, Frame, MarkLabel, ReferenceLines, usePatternId } from "./Frame";
import { fillColor, seriesColor } from "./palette";
import { formatValue, seriesValues, yDomain, yScale, type Geometry } from "./scale";

/** Dithered bars with their value on each bar; grouped when there are several series. */
export function BarChart({ spec }: { spec: ChartSpec }) {
  const pattern = usePatternId();
  return (
    <Frame spec={spec}>
      {(g) => (
        <>
          <defs>
            {spec.series.map((s, si) => (
              <DitherPattern key={s.column} id={`${pattern}-${si}`} color={si === 0 ? fillColor : seriesColor(si)} level={0.5} />
            ))}
          </defs>
          <ReferenceLines spec={spec} g={g} lines={spec.referenceLines ?? []} />
          <Bars spec={spec} g={g} pattern={pattern} />
        </>
      )}
    </Frame>
  );
}

function Bars({ spec, g, pattern }: { spec: ChartSpec; g: Geometry; pattern: string }) {
  const y = yScale(spec, g);
  const unit = spec.axes.y.unit;
  const n = spec.table.rows.length;
  const k = spec.series.length;
  const band = (g.x1 - g.x0) / Math.max(n, 1);
  const barW = Math.min(64, band * 0.7) / Math.max(k, 1);
  const base = y(Math.max(0, yDomain(spec)[0]));
  const center = (i: number) => g.x0 + i * band + band / 2;

  return (
    <>
      {spec.series.map((s, si) => {
        const color = seriesColor(si);
        return seriesValues(spec, s.column).map((v, i) => {
          if (v === null) return null;
          const left = center(i) - (barW * k) / 2 + si * barW;
          const top = Math.min(y(v), base);
          const height = Math.abs(base - y(v));
          // A value label sits beyond the bar's end: above it, or below a negative bar.
          // A negative bar that ends too near the plot's floor for its label keeps
          // the label inside its end, on a backing, clear of the category labels.
          const below = top + height + 14;
          const inside = v < 0 && below + 4 > g.y1;
          const labelY = v < 0 ? (inside ? top + height - 6 : below) : top - 6;
          const text = k > 1 ? `${s.label} ${formatValue(v, unit)}` : formatValue(v, unit);
          const labelX = left + (barW - 2) / 2;
          return (
            <g key={`${s.column}-${i}`}>
              <rect x={left} y={top} width={barW - 2} height={height} fill={`url(#${pattern}-${si})`} />
              <rect x={left} y={v < 0 ? top + height - 2 : top} width={barW - 2} height={2} fill={color} />
              {inside ? (
                <MarkLabel x={labelX} y={labelY} fill={k > 1 ? color : colors.text}>
                  {text}
                </MarkLabel>
              ) : (
                <text data-mark x={labelX} y={labelY} textAnchor="middle" fill={k > 1 ? color : "var(--text)"} className="chart-label">
                  {text}
                </text>
              )}
            </g>
          );
        });
      })}
      <g className="chart-axis">
        {spec.table.rows.map((row, i) => (
          <text key={i} x={center(i)} y={g.height - 8} textAnchor="middle">
            {String(row[0])}
          </text>
        ))}
      </g>
    </>
  );
}
