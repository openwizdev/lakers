import { createElement, type ReactNode } from "react";
import { LineupsScreen } from "./screens/lineups/LineupsScreen";

/** One screen: where it lives, its tab label, and what it renders. */
export interface ScreenRoute {
  path: string;
  label: string;
  element: ReactNode;
}

/** The screen registry. Each screen ticket adds its one line here. */
export const routes: ScreenRoute[] = [
  { path: "/lineups", label: "Lineups", element: createElement(LineupsScreen) },
];
