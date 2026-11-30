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

  it("renders inside the shell, whose tab bar lists the registry", () => {
    window.history.replaceState(null, "", "/season");
    const registry: ScreenRoute[] = [
      { path: "/", label: "Live", element: <p>live</p> },
      { path: "/season", label: "Season", element: <p>season war room</p> },
    ];

    render(<App routes={registry} />);

    const nav = screen.getByRole("navigation", { name: "Screens" });
    expect(nav.textContent).toBe("LiveSeason");
    expect(screen.getByText("season war room")).toBeTruthy();
  });

  it("serves the design fixture page at /design, outside the tab bar", () => {
    window.history.replaceState(null, "", "/design");

    render(<App routes={[]} />);

    expect(screen.getByRole("heading", { name: "Design kit" })).toBeTruthy();
    expect(screen.getAllByRole("figure")).toHaveLength(3);
  });

  it("registers each screen once, at its own path with a tab label", () => {
    const paths = routes.map((route) => route.path);
    expect(new Set(paths).size).toBe(paths.length);
    for (const route of routes) {
      expect(route.path.startsWith("/")).toBe(true);
      expect(route.label.length).toBeGreaterThan(0);
    }
  });
});
