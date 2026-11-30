import type { ChartSpec } from "../../contract/chart";
import type { PlayerGameLog, PlayerStats, SeasonSnapshot, ShootingLine, Side } from "../../contract/types";
import type { AskRequest, Stat } from "./index";

type GameRequest = Exclude<AskRequest, { kind: "team-monthly" }>;
type ChartRows = ChartSpec["table"]["rows"];
type Reading = { total: number; weight: number };
type Sample = { date: string; side: Side; reading: Reading | null };

const gameDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const monthDate = new Intl.DateTimeFormat("en-US", { month: "short", year: "2-digit", timeZone: "UTC" });

function dateLabel(date: string, formatter: Intl.DateTimeFormat) {
  const parsed = new Date(date);
  return Number.isFinite(parsed.getTime()) ? formatter.format(parsed) : date;
}

function shooting(line: ShootingLine | null | undefined): Reading | null {
  return line && line.attempted > 0 ? { total: line.made * 100, weight: line.attempted } : null;
}

function scalar(value: number | undefined): Reading | null {
  return value === undefined ? null : { total: value, weight: 1 };
}

function playerReading(stats: PlayerStats, stat: Stat) {
  return stat === "threePointers" ? shooting(stats.threePointers) : scalar(stats[stat]);
}

function value(reading: Reading | null) {
  return reading ? reading.total / reading.weight : null;
}

function gameRows(samples: readonly Sample[], { side, span }: GameRequest): ChartRows {
  const matching = side ? samples.filter((sample) => sample.side === side) : samples;
  if (span.kind !== "monthly") {
    const selected = span.kind === "recent" ? matching.slice(-span.count) : matching;
    return selected.map(({ date, reading }) => [dateLabel(date, gameDate), value(reading)]);
  }

  const months = new Map<string, Reading | null>();
  for (const { date, reading } of matching) {
    const month = date.slice(0, 7);
    const current = months.get(month);
    months.set(month, current && reading
      ? { total: current.total + reading.total, weight: current.weight + reading.weight }
      : current ?? reading);
  }
  return Array.from(months, ([month, reading]) => [dateLabel(month, monthDate), value(reading)]);
}

export function playerRows(log: PlayerGameLog, request: Extract<AskRequest, { kind: "player" }>): ChartRows {
  if (log.player.id !== request.playerId) return [];
  return gameRows(log.games.map(({ date, side, stats }) => ({
    date, side, reading: playerReading(stats, request.stat),
  })), request);
}

export function teamRows(season: SeasonSnapshot, request: Exclude<AskRequest, { kind: "player" }>): ChartRows {
  if (request.kind === "team-monthly") {
    return [...season.trends].sort((a, b) => a.month.localeCompare(b.month))
      .map(({ month, threePointers }) => [dateLabel(month, monthDate), value(shooting(threePointers))]);
  }

  const samples: Sample[] = [];
  for (const game of season.schedule) {
    if (game.status !== "final") continue;
    const side = game.home.id === season.team.id ? "home" : game.away.id === season.team.id ? "away" : null;
    if (!side) continue;
    const points = game.score?.[side];
    const opponent = game.score?.[side === "home" ? "away" : "home"];
    const stat = request.stat === "plusMinus" && points !== undefined && opponent !== undefined
      ? points - opponent : points;
    samples.push({ date: game.startsAt, side, reading: scalar(stat) });
  }
  samples.sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  return gameRows(samples, request);
}
