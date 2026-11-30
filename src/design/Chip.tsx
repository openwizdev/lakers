import type { ReactNode } from "react";
import type { ChipTone } from "./tokens";

export interface ChipProps {
  tone?: ChipTone;
  /** Read instead of the chip's short text, such as "Rating A". */
  title?: string;
  children: ReactNode;
}

/** A small coloured rating chip. Its text carries the meaning, never its colour alone. */
export function Chip({ tone = "neutral", title, children }: ChipProps) {
  return (
    <span className="chip" data-tone={tone} title={title}>
      {children}
    </span>
  );
}
