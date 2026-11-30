import { createElement, type ReactNode } from "react";
import { AskScreen } from "./screens/ask/AskScreen";

/** One screen: where it lives, its tab label, and what it renders. */
export interface ScreenRoute {
  path: string;
  label: string;
  element: ReactNode;
}

/** The screen registry. Each screen ticket adds its one line here. */
export const routes: ScreenRoute[] = [
  { path: "/ask", label: "Ask", element: createElement(AskScreen) },
];
