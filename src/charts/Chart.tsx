import type { ChartSpec } from "../contract/chart";
import { AreaChart } from "./AreaChart";
import { BarChart } from "./BarChart";
import { LineChart } from "./LineChart";

/** Renders any chart spec as its kind. */
export function Chart({ spec }: { spec: ChartSpec }) {
  switch (spec.kind) {
    case "line":
      return <LineChart spec={spec} />;
    case "bar":
      return <BarChart spec={spec} />;
    case "area":
      return <AreaChart spec={spec} />;
  }
}
