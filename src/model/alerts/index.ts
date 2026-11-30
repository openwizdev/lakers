import type { InjuryReport, Play } from "../../contract/types";

export interface Alert {
  id: string;
  kind: "run" | "clutch" | "heater" | "injury";
  message: string;
  play: Play | null;
}

export function playAlerts(_plays: readonly Play[]): Alert[] { return []; }

export function newAlerts(
  _alerts: readonly Alert[], _seen: ReadonlySet<string>,
): Alert[] { return []; }

export function injuryAlerts(
  _before: readonly InjuryReport[], _after: readonly InjuryReport[],
): Alert[] { return []; }
