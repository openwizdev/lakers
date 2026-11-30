import type { Player } from "../../contract/types";

export function parseQuestion(_question: string, _roster: readonly Player[]): unknown {
  return { kind: "refusal" };
}
