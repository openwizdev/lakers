import type { MouseEvent, ReactNode } from "react";
import type { ScreenRoute } from "../routes";
import { ditherHeaderBackground } from "./dither";
import { colors } from "./tokens";

const headerBackground = ditherHeaderBackground(colors.purpleDither);

export interface ShellProps {
  /** The screen registry: one tab per entry. */
  routes: readonly Pick<ScreenRoute, "path" | "label">[];
  /** The current path, to mark the active tab. */
  path: string;
  children?: ReactNode;
}

/** Moves to `href` without a page load; the app listens for `popstate`. */
function navigate(e: MouseEvent<HTMLAnchorElement>, href: string) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  if (window.location.pathname !== href) window.history.pushState(null, "", href);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

/**
 * The phone-first shell: a dithered header, the screen, and a bottom tab bar
 * built from the registry. At desktop widths the tab bar becomes a side rail
 * and the content widens (see `tokens.css`).
 */
export function Shell({ routes, path, children }: ShellProps) {
  return (
    <div className="shell">
      <header className="shell-head" style={{ backgroundImage: headerBackground }}>
        <span className="shell-mark" aria-hidden="true" />
        <span className="shell-title">Lakers</span>
      </header>
      <main className="shell-main">{children}</main>
      <nav className="shell-nav" aria-label="Screens">
        {routes.map((r) => (
          <a
            key={r.path}
            href={r.path}
            className="shell-tab"
            aria-current={r.path === path ? "page" : undefined}
            onClick={(e) => navigate(e, r.path)}
          >
            {r.label}
          </a>
        ))}
      </nav>
    </div>
  );
}
