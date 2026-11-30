import type { ChartSpec } from "../contract/chart";
import { LineChart } from "./LineChart";

/** A line with a dithered area under it, and an even line (win probability's 50%). */
export function AreaChart({ spec }: { spec: ChartSpec }) {
  return <LineChart spec={spec} fill />;
}
