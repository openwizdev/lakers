import type { Team } from "../../contract/types";

/** Shown for a value the sources didn't report. */
export const missing = "—";

/** The Lakers by abbreviation, which is the same in every source and fixture. */
export const isLakers = (team: Team) => team.abbreviation === "LAL";

/** Seconds left in a period as `m:ss`. */
export function formatClock(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) return missing;
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

/** Q1 to Q4, then OT, 2OT and so on. */
export function periodLabel(period: number | null): string {
  if (period === null || period < 1) return missing;
  if (period <= 4) return `Q${period}`;
  return period === 5 ? "OT" : `${period - 4}OT`;
}

function format(iso: string, options: Intl.DateTimeFormatOptions): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? missing : new Intl.DateTimeFormat(undefined, options).format(date);
}

/** A time of day in the viewer's zone, such as "8:30 PM". */
export const formatTime = (iso: string) => format(iso, { hour: "numeric", minute: "2-digit" });

/** A game's date, such as "Sun, Nov 15". */
export const formatDay = (iso: string) => format(iso, { weekday: "short", month: "short", day: "numeric" });
