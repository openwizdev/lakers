import type { ReactNode } from "react";
import { ditherBackground } from "./dither";
import { colors } from "./tokens";

/** A faint dither along the panel's top edge, fading out downwards. */
const ditherFill = `linear-gradient(to bottom, rgba(21, 18, 29, 0.55), rgba(21, 18, 29, 1) 70%), ${ditherBackground(colors.purpleDither, 0.5)}`;

export interface CardProps {
  title?: ReactNode;
  /** Small text beside the title: an updated time, a source note. */
  meta?: ReactNode;
  /** `raised` stacks the card one layer higher, for a panel over a panel. */
  layer?: "base" | "raised";
  dither?: boolean;
  children?: ReactNode;
}

/** A frosted, layered panel. */
export function Card({ title, meta, layer = "base", dither = false, children }: CardProps) {
  return (
    <section
      className="card"
      data-layer={layer}
      data-dither={dither || undefined}
      style={dither ? { backgroundImage: ditherFill } : undefined}
    >
      {title || meta ? (
        <header className="card-head">
          {title ? <h2 className="card-title">{title}</h2> : null}
          {meta ? <span className="card-meta">{meta}</span> : null}
        </header>
      ) : null}
      {children}
    </section>
  );
}
