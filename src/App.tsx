import { useEffect, useState } from "react";
import { routes as registry, type ScreenRoute } from "./routes";

export interface AppProps {
  /** The screen registry; defaults to the one in `src/routes.ts`. */
  routes?: ScreenRoute[];
}

function currentPath(): string {
  return window.location.pathname;
}

/** Renders one route per registry entry: the entry whose path is the current one. */
export function App({ routes = registry }: AppProps) {
  const [path, setPath] = useState(currentPath);

  useEffect(() => {
    const onPopState = () => setPath(currentPath());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  return (
    <main>
      {routes.map((route) =>
        route.path === path ? <section key={route.path}>{route.element}</section> : null,
      )}
    </main>
  );
}
