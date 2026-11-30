import type { ChartSpec } from "../contract/chart";
import { DitherPattern, Frame, ReferenceLines, usePatternId } from "./Frame";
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
          return (
            <g key={`${s.column}-${i}`}>
              <rect x={left} y={top} width={barW - 2} height={Math.abs(base - y(v))} fill={`url(#${pattern}-${si})`} />
              <rect x={left} y={top} width={barW - 2} height={2} fill={color} />
              <text
                data-mark
                x={left + (barW - 2) / 2}
                y={top - 6}
                textAnchor="middle"
                fill={k > 1 ? color : "var(--text)"}
                className="chart-label"
              >
                {k > 1 ? `${s.label} ${formatValue(v, unit)}` : formatValue(v, unit)}
              </text>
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
