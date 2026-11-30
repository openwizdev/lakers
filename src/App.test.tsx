import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { App } from "./App";
import { routes, type ScreenRoute } from "./routes";

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

describe("App", () => {
  it("renders the screen registered for the current path", () => {
    window.history.replaceState(null, "", "/season");
    const registry: ScreenRoute[] = [
      { path: "/season", label: "Season", element: <p>season war room</p> },
    ];

    render(<App routes={registry} />);

    expect(screen.getByText("season war room")).toBeTruthy();
  });

  it("renders only the entry whose path matches", () => {
    window.history.replaceState(null, "", "/ask");
    const registry: ScreenRoute[] = [
      { path: "/season", label: "Season", element: <p>season war room</p> },
      { path: "/ask", label: "Ask", element: <p>ask screen</p> },
    ];

    render(<App routes={registry} />);

    expect(screen.getByText("ask screen")).toBeTruthy();
    expect(screen.queryByText("season war room")).toBeNull();
  });

  it("starts with an empty registry", () => {
    expect(routes).toEqual([]);
  });
});
