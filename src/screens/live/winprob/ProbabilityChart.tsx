import { DitherPattern, Frame, ReferenceLines, usePatternId } from "../../../charts/Frame";
import { xScale, yScale } from "../../../charts/scale";
import type { ChartSpec } from "../../../contract/chart";
import { colors } from "../../../design/tokens";

interface Point { elapsed: number; probability: number }

export function ProbabilityChart({ points, lakers, opponent }: { points: Point[]; lakers: string; opponent: string }) {
  const purple = usePatternId();
  const gold = usePatternId();
  const spec: ChartSpec = {
    kind: "area",
    title: "Win probability",
    axes: { x: { label: "Elapsed seconds" }, y: { label: "Win probability", unit: "%", domain: [0, 100] } },
    series: [{ column: 1, label: lakers }, { column: 2, label: opponent }],
    table: {
      columns: ["Elapsed seconds", lakers, opponent],
      rows: points.map(({ elapsed, probability }) => [elapsed, probability * 100, (1 - probability) * 100]),
    },
  };
  return (
    <div className="live-prob-chart">
      <Frame spec={spec}>
        {(g) => {
          const x = xScale(spec, g);
          const y = yScale(spec, g);
          const boundary = points.map(({ probability }, i) => `${x(i)} ${y(100 * probability)}`).join(" L");
          const area = (edge: number) => `M${x(0)} ${edge} L${boundary} L${x(points.length - 1)} ${edge} Z`;
          return (
            <>
              <defs>
                <DitherPattern id={purple} color={colors.purpleDither} />
                <DitherPattern id={gold} color={colors.gold} level={0.2} />
              </defs>
              <path d={area(g.y0)} fill={`url(#${gold})`} className="live-prob-area" />
              <path d={area(g.y1)} fill={`url(#${purple})`} className="live-prob-area" />
              <path d={`M${boundary}`} stroke="var(--purple-text)" className="chart-line" />
              <ReferenceLines spec={spec} g={g} lines={[{ value: 50, label: "50%" }]} />
              <g className="chart-axis">
                <text x={g.x0} y={g.height - 8}>Tip-off</text>
                <text x={g.x1} y={g.height - 8} textAnchor="end">Latest</text>
              </g>
            </>
          );
        }}
      </Frame>
    </div>
  );
}
