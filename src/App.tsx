import { useEffect, useState } from "react";
import { routes as registry, type ScreenRoute } from "./routes";
import { Shell } from "./design/Shell";
import { Gallery } from "./design/Gallery";
import "./design/tokens.css";

export interface AppProps {
  /** The screen registry; defaults to the one in `src/routes.ts`. */
  routes?: ScreenRoute[];
}

/** The design fixture page's path: every component of the look, outside the tab bar. */
export const designPath = "/design";

function currentPath(): string {
  return window.location.pathname;
}

/** Renders the registry entry whose path is the current one, inside the shell. */
export function App({ routes = registry }: AppProps) {
  const [path, setPath] = useState(currentPath);

  useEffect(() => {
    const onPopState = () => setPath(currentPath());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  return (
    <Shell routes={routes} path={path}>
      {path === designPath ? <Gallery /> : null}
      {routes.map((route) =>
        route.path === path ? <section key={route.path}>{route.element}</section> : null,
      )}
    </Shell>
  );
}
