import type { ReactNode } from "react";

export interface BigNumberProps {
  value: ReactNode;
  label?: ReactNode;
  /** `gold` for the headline number on a screen; `plain` otherwise. */
  tone?: "gold" | "plain";
  size?: "big" | "huge";
}

/** A big bold number over its small label. */
export function BigNumber({ value, label, tone = "plain", size = "big" }: BigNumberProps) {
  return (
    <div className="bn" data-tone={tone} data-size={size}>
      <span className="bn-value">{value}</span>
      {label ? <span className="bn-label">{label}</span> : null}
    </div>
  );
}
