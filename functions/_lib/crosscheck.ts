import type { Disagreement, SourceResult } from "../../src/contract/source";
import type { Freshness, GameState, Side } from "../../src/contract/types";

interface SourceRead<Data> {
  name: string;
  read: () => Promise<SourceResult<Data>>;
}

function finalResult(game: GameState): Side | null {
  if (game.status !== "final" || !game.score || game.score.home === game.score.away) return null;
  return game.score.home > game.score.away ? "home" : "away";
}

function disagreements(selected: GameState, other: GameState): Disagreement[] {
  const selectedHome = selected.score?.home ?? null;
  const otherHome = other.score?.home ?? null;
  const selectedAway = selected.score?.away ?? null;
  const otherAway = other.score?.away ?? null;
  const selectedFinal = finalResult(selected);
  const otherFinal = finalResult(other);
  const differences: Disagreement[] = [];
  if (selectedHome !== otherHome) differences.push({ field: "score.home", selectedValue: selectedHome, otherValue: otherHome });
  if (selectedAway !== otherAway) differences.push({ field: "score.away", selectedValue: selectedAway, otherValue: otherAway });
  if (selected.period !== other.period) differences.push({ field: "period", selectedValue: selected.period, otherValue: other.period });
  if (selected.clock !== other.clock) differences.push({ field: "clock", selectedValue: selected.clock, otherValue: other.clock });
  if (selectedFinal !== otherFinal) differences.push({ field: "finalResult", selectedValue: selectedFinal, otherValue: otherFinal });
  return differences;
}

export function sameGame(first: GameState, second: GameState): boolean {
  return first.id === second.id && first.home.id === second.home.id && first.away.id === second.away.id;
}

export type Comparison<Data> =
  | ({ kind: "available"; data: Data; alternative: Data | null } & Freshness)
  | { kind: "not-available" | "provider-failure" };

export async function compareSources<Data>(
  reads: readonly SourceRead<Data>[],
  game: (data: Data) => GameState | null = () => null,
): Promise<Comparison<Data>> {
  const outcomes = await Promise.allSettled(reads.map(async ({ name, read }) => {
    const result = await read();
    return result.kind === "available" ? { ...result, name, game: game(result.data) } : null;
  }));
  const available = outcomes.flatMap((outcome) => outcome.status === "fulfilled" && outcome.value ? [outcome.value] : []);
  available.sort((a, b) => Number(Boolean(b.game)) - Number(Boolean(a.game))
    || Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  const [selected, alternative] = available;
  if (!selected) return { kind: outcomes.some((outcome) => outcome.status === "rejected") ? "provider-failure" : "not-available" };
  const reading = { name: selected.name, updatedAt: selected.updatedAt };
  const matching = selected.game && alternative?.game && sameGame(selected.game, alternative.game);
  return {
    kind: "available",
    data: selected.data,
    alternative: alternative && (!selected.game || matching) ? alternative.data : null,
    updatedAt: selected.updatedAt,
    sources: matching && selected.game && alternative?.game
      ? { kind: "compared", selected: reading, other: { name: alternative.name, updatedAt: alternative.updatedAt },
        disagreements: disagreements(selected.game, alternative.game) }
      : { kind: "single-source", selected: reading },
  };
}
