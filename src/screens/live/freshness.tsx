import type { ReactNode } from "react";
import type { GameResponse, LiveResponse } from "../../contract/routes";
import type { CrossCheck, Disagreement } from "../../contract/source";
import type { Freshness, GameState, Side } from "../../contract/types";
import { formatClock, formatTime, missing, periodLabel } from "./format";

/** "Updated <time> · <source>", and the refresh error while the data shown is stale. */
export function Updated({ data, error }: { data: Freshness; error: Error | null }) {
  const stale = error ? ` · Couldn't refresh: ${error.message}. Retrying.` : "";
  return <p className="live-fresh">{`Updated ${formatTime(data.updatedAt)} · ${data.sources.selected.name}${stale}`}</p>;
}

function fieldValue(d: Disagreement, game: GameState, value: number | Side | null): string {
  if (value === null) return missing;
  if (d.field === "clock") return formatClock(value as number);
  if (d.field === "period") return periodLabel(value as number);
  if (d.field === "finalResult") return `${game[value as Side].abbreviation} win`;
  return String(value);
}

function fieldName(d: Disagreement, game: GameState): string {
  switch (d.field) {
    case "score.home": return `${game.home.abbreviation} score`;
    case "score.away": return `${game.away.abbreviation} score`;
    case "period": return "Period";
    case "clock": return "Clock";
    case "finalResult": return "Result";
  }
}

/** One line per field the two sources disagree on; none when they agree or only one answered. */
export function disagreementLines(check: CrossCheck, game: GameState): string[] {
  if (check.kind !== "compared") return [];
  return check.disagreements.map((d) =>
    `${fieldName(d, game)}: ${fieldValue(d, game, d.selectedValue)} here, ${fieldValue(d, game, d.otherValue)} from ${check.other.name}`);
}

/** The detail panels' own state: loading, failed, or loaded with its own time, source and disagreements. */
export function DetailState({ live, game, gameError, what, children }: {
  live: LiveResponse;
  game: GameResponse | null;
  gameError: Error | null;
  /** What the panel shows, for its messages: "the plays", "the box score". */
  what: string;
  children: (detail: GameResponse) => ReactNode;
}) {
  const detail = live.game && game?.game.id === live.game.id ? game : null;
  if (!detail) {
    return (
      <p className="live-empty">
        {gameError ? `Couldn't load ${what}: ${gameError.message}. Retrying.` : `Loading ${what}…`}
      </p>
    );
  }
  const lines = disagreementLines(detail.sources, detail.game);
  return (
    <>
      {lines.length > 0 ? (
        <p className="live-note live-note-compact" role="note">{`Sources disagree: ${lines.join("; ")}`}</p>
      ) : null}
      {children(detail)}
      <Updated data={detail} error={gameError} />
    </>
  );
}
