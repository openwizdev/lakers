import type { ChartSpec } from "../contract/chart";
import { DitherPattern, Frame, ReferenceLines, XLabels, usePatternId } from "./Frame";
import { fillColor, seriesColor } from "./palette";
import { formatValue, segments, seriesValues, xScale, yScale, type Geometry } from "./scale";

/** A slim line per series, labelled at its end, with its peak marked when the spec asks. */
export function LineChart({ spec, fill = false }: { spec: ChartSpec; fill?: boolean }) {
  const pattern = usePatternId();
  const refs = spec.referenceLines ?? defaultReference(spec);
  return (
    <Frame spec={spec}>
      {(g) => (
        <>
          <defs>
            <DitherPattern id={pattern} color={fillColor} level={fill ? 0.5 : 0.3} />
          </defs>
          <ReferenceLines spec={spec} g={g} lines={refs} />
          {spec.series.map((s, si) => (
            <Series key={s.column} spec={spec} g={g} index={si} pattern={pattern} />
          ))}
          <XLabels spec={spec} g={g} x={xScale(spec, g)} />
        </>
      )}
    </Frame>
  );
}

function Series({ spec, g, index, pattern }: { spec: ChartSpec; g: Geometry; index: number; pattern: string }) {
  const s = spec.series[index]!;
  const x = xScale(spec, g);
  const y = yScale(spec, g);
  const unit = spec.axes.y.unit;
  const runs = segments(seriesValues(spec, s.column));
  const color = seriesColor(index);
  const points = runs.flat();
  const last = points[points.length - 1];
  const before = points[points.length - 2];
  // Label the end above the line when it rises into the end, below when it falls.
  const endDy = before && last && last.v < before.v ? 18 : -10;
  const peak = spec.markPeak && points.length ? points.reduce((a, b) => (b.v > a.v ? b : a)) : undefined;
  const area = (run: { i: number; v: number }[]) =>
    `M${x(run[0]!.i)},${g.y1} ${run.map((p) => `L${x(p.i)},${y(p.v)}`).join(" ")} L${x(run[run.length - 1]!.i)},${g.y1} Z`;

  return (
    <g>
      {index === 0 ? runs.map((run, ri) => <path key={`f${ri}`} className="chart-fill" d={area(run)} fill={`url(#${pattern})`} />) : null}
      {runs.map((run, ri) => (
        <path
          key={ri}
          data-series={s.column}
          className="chart-line"
          d={run.map((p, k) => `${k ? "L" : "M"}${x(p.i)},${y(p.v)}`).join(" ")}
          stroke={color}
        />
      ))}
      {runs
        .filter((r) => r.length === 1)
        .map((r) => (
          <circle key={`d${r[0]!.i}`} cx={x(r[0]!.i)} cy={y(r[0]!.v)} r={2.5} fill={color} />
        ))}
      {peak ? (
        <g data-peak="true">
          <circle cx={x(peak.i)} cy={y(peak.v)} r={4.5} fill={color} stroke="var(--bg)" strokeWidth={2} />
          <text data-mark x={x(peak.i)} y={y(peak.v) - 10} textAnchor="middle" fill={color} className="chart-label">
            {peak === last ? `${s.label} ${formatValue(peak.v, unit)}` : formatValue(peak.v, unit)}
          </text>
        </g>
      ) : null}
      {last && last !== peak ? (
        <>
          <circle cx={x(last.i)} cy={y(last.v)} r={3.5} fill={color} />
          <text data-mark x={x(last.i)} y={y(last.v) + endDy} textAnchor="end" fill={color} className="chart-label">
            {`${s.label} ${formatValue(last.v, unit)}`}
          </text>
        </>
      ) : null}
    </g>
  );
}

/** An area chart's even line: 50% on a percentage scale, unless the spec gives its own. */
function defaultReference(spec: ChartSpec): { value: number; label: string }[] {
  if (spec.kind !== "area") return [];
  const hi = spec.axes.y.domain?.[1];
  if (hi === 100) return [{ value: 50, label: "50%" }];
  if (hi === 1) return [{ value: 0.5, label: "50%" }];
  return [];
}
