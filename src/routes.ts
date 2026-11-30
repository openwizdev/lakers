import { createElement, type ReactNode } from "react";
import { LineupsScreen } from "./screens/lineups/LineupsScreen";
import { LiveScreen } from "./screens/live/LiveScreen";
import { Season } from "./screens/season/Season";
import { AskScreen } from "./screens/ask/AskScreen";
import { InsightsScreen } from "./screens/insights/InsightsScreen";

/** One screen: where it lives, its tab label, and what it renders. */
export interface ScreenRoute {
  path: string;
  label: string;
  element: ReactNode;
}

/** The screen registry. Each screen ticket adds its one line here. */
export const routes: ScreenRoute[] = [
  { path: "/", label: "Live", element: createElement(LiveScreen) },
  { path: "/season", label: "Season", element: createElement(Season) },
  { path: "/ask", label: "Ask", element: createElement(AskScreen) },
  { path: "/lineups", label: "Lineups", element: createElement(LineupsScreen) },
  { path: "/insights", label: "Insights", element: createElement(InsightsScreen) },
];
