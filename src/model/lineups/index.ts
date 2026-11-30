import type { GameResponse } from "../../contract/routes";
import type { GameState, LineupStint, Play, Side } from "../../contract/types";

/** A lineup with fewer minutes together than this is a small sample. */
export const smallSampleMinutes = 5;

const regulationPeriods = 4;
const periodSeconds = (period: number) => (period <= regulationPeriods ? 720 : 300);

/** Elapsed game seconds at `clock` seconds left in `period`, overtime included. */
export function elapsed(period: number, clock: number): number {
  let total = 0;
  for (let p = 1; p < period; p++) total += periodSeconds(p);
  return total + periodSeconds(period) - Math.min(clock, periodSeconds(period));
}

/** Elapsed seconds so far: the whole game once it is final. */
function gameEnd(game: GameState): number {
  const period = game.period ?? game.periodScores.length;
  if (game.status === "final") return elapsed(Math.max(regulationPeriods, period), 0);
  if (game.status !== "live" || period < 1) return 0;
  return elapsed(period, game.clock ?? periodSeconds(period));
}

const other = (side: Side): Side => (side === "home" ? "away" : "home");

export interface StintInput {
  side: Side;
  /** The side's five starters' player ids. */
  starters: readonly string[];
  /** Chronological order, oldest first. */
  plays: readonly Play[];
  /** Elapsed game seconds at which the last stint ends. */
  endsAt: number;
}

export interface Reconstruction {
  /** Empty whenever `problem` is set: unknown lineups are never credited to a five. */
  stints: LineupStint[];
  problem: "no-starters" | "no-plays" | "unpaired-substitution" | null;
}

/** The side's five-player stints; see `reconstruct`. */
export function buildStints(input: StintInput): LineupStint[] {
  return reconstruct(input).stints;
}

/**
 * The side's five-player stints, rebuilt from its substitutions. A change may
 * arrive as one paired record or as separate out and in records: those at one
 * stoppage pair up in order. A change that can't be paired by the next
 * stoppage, or that doesn't fit who is on the floor, leaves the lineups
 * unknown. Points count to the stint on the floor; possessions are estimated
 * from the plays' possession changes (null when no play carries one).
 */
export function reconstruct({ side, starters, plays, endsAt }: StintInput): Reconstruction {
  if (starters.length !== 5 || new Set(starters).size !== 5) return { stints: [], problem: "no-starters" };
  if (plays.length === 0) return { stints: [], problem: "no-plays" };
  const unpaired: Reconstruction = { stints: [], problem: "unpaired-substitution" };
  const tracked = plays.some((p) => p.possession !== null);
  const stints: LineupStint[] = [];
  let five = [...starters];
  let current = open(0);
  let holder: Side | null = null;
  // One-sided changes waiting for their partner, all at one stoppage.
  let pending: { stoppage: string; at: number | null; outs: string[]; ins: string[] } | null = null;

  function open(startsAt: number): LineupStint {
    return { team: side, playerIds: [...five].sort() as LineupStint["playerIds"], startsAt, endsAt: startsAt,
      pointsFor: 0, pointsAgainst: 0, possessionsFor: tracked ? 0 : null, possessionsAgainst: tracked ? 0 : null };
  }
  function close(at: number) {
    current.endsAt = Math.max(current.startsAt, Math.min(at, endsAt));
    const hasPlay = current.pointsFor || current.pointsAgainst || current.possessionsFor || current.possessionsAgainst;
    if (current.endsAt > current.startsAt || hasPlay) stints.push(current);
  }

  for (const play of plays) {
    const at = play.clock === null ? null : elapsed(play.period, play.clock);
    const stoppage = `${play.period}:${play.clock}`;
    if (pending && play.clock !== null && stoppage !== pending.stoppage) return unpaired;
    if (play.kind === "substitution" && play.team === side) {
      if (!play.player && !play.playerOut) continue;
      pending ??= { stoppage, at, outs: [], ins: [] };
      if (play.playerOut) pending.outs.push(play.playerOut.id);
      if (play.player) pending.ins.push(play.player.id);
      while (pending.outs.length > 0 && pending.ins.length > 0) {
        const leaving = pending.outs.shift()!;
        const entering = pending.ins.shift()!;
        const slot = five.indexOf(leaving);
        if (slot === -1 || five.includes(entering)) return unpaired;
        five = five.map((id, i) => (i === slot ? entering : id));
        const start = pending.at ?? current.startsAt;
        close(start);
        current = open(Math.max(current.startsAt, Math.min(start, endsAt)));
      }
      if (pending.outs.length === 0 && pending.ins.length === 0) pending = null;
      continue;
    }
    if (play.kind === "shot" && play.points > 0) {
      if (play.team === side) current.pointsFor += play.points;
      else current.pointsAgainst += play.points;
    }
    if (tracked && play.possession !== null) {
      // A possession ends when the ball goes to the other side after a play by,
      // or a spell with the ball for, the side that had it.
      for (const team of [side, other(side)]) {
        if (play.possession === other(team) && (play.team === team || holder === team)) {
          if (team === side) current.possessionsFor! += 1;
          else current.possessionsAgainst! += 1;
        }
      }
      holder = play.possession;
    }
  }
  if (pending) return unpaired;
  close(endsAt);
  return { stints, problem: null };
}

/** The side's stints for a game: its box score's five starters, to the game's end so far. */
export function gameStints(game: GameResponse, side: Side): Reconstruction {
  const starters = (game.boxScore?.[side] ?? []).filter((row) => row.starter).map((row) => row.player.id);
  return reconstruct({ side, starters, plays: game.plays, endsAt: gameEnd(game.game) });
}

export interface Lineup {
  team: Side;
  /** Sorted, so the same five always read the same. */
  playerIds: LineupStint["playerIds"];
  seconds: number;
  pointsFor: number;
  pointsAgainst: number;
  plusMinus: number;
  /** The average of its possessions for and against; null when not counted. */
  possessions: number | null;
  /** Points per 100 possessions. */
  offensiveRating: number | null;
  defensiveRating: number | null;
  netRating: number | null;
  smallSample: boolean;
}

/** One lineup per five, in order of first appearance. */
export function summarize(stints: readonly LineupStint[]): Lineup[] {
  const byFive = new Map<string, LineupStint[]>();
  for (const stint of stints) {
    const key = `${stint.team}:${[...stint.playerIds].sort().join(",")}`;
    byFive.set(key, [...(byFive.get(key) ?? []), stint]);
  }
  return [...byFive.values()].map((group) => {
    const sum = (pick: (s: LineupStint) => number) => group.reduce((total, s) => total + pick(s), 0);
    const counted = group.every((s) => s.possessionsFor !== null && s.possessionsAgainst !== null);
    const raw = counted ? (sum((s) => s.possessionsFor!) + sum((s) => s.possessionsAgainst!)) / 2 : 0;
    const possessions = counted && raw > 0 ? raw : null;
    const per100 = (points: number) => (possessions === null ? null : round((points / possessions) * 100));
    const pointsFor = sum((s) => s.pointsFor);
    const pointsAgainst = sum((s) => s.pointsAgainst);
    const seconds = sum((s) => s.endsAt - s.startsAt);
    return {
      team: group[0]!.team,
      playerIds: [...group[0]!.playerIds].sort() as LineupStint["playerIds"],
      seconds,
      pointsFor,
      pointsAgainst,
      plusMinus: pointsFor - pointsAgainst,
      possessions,
      offensiveRating: per100(pointsFor),
      defensiveRating: per100(pointsAgainst),
      netRating: per100(pointsFor - pointsAgainst),
      smallSample: seconds < smallSampleMinutes * 60,
    };
  });
}

const round = (value: number) => Math.round(value * 10) / 10;

/** A signed number with one decimal: "+12.5", "−3.0". */
export function signed(value: number, decimals = 1): string {
  const text = Math.abs(value).toFixed(decimals);
  return value > 0 ? `+${text}` : value < 0 ? `−${text}` : text;
}

const minutes = (seconds: number) => `${Math.round(seconds / 60)} min`;

export interface Closer {
  lineup: Lineup;
  /** One line on why it ranks where it does. */
  reason: string;
}

/**
 * Who should close: lineups with enough minutes first, by net rating (then
 * plus-minus, then minutes); small samples after them, each flagged.
 */
export function closers(lineups: readonly Lineup[]): Closer[] {
  const rank = (a: Lineup, b: Lineup) =>
    Number(a.smallSample) - Number(b.smallSample)
    || Number(a.netRating === null) - Number(b.netRating === null)
    || (b.netRating ?? 0) - (a.netRating ?? 0)
    || b.plusMinus - a.plusMinus
    || b.seconds - a.seconds;
  return [...lineups].sort(rank).map((lineup, index) => ({ lineup, reason: reason(lineup, index) }));
}

function reason(lineup: Lineup, index: number): string {
  const rating = lineup.netRating === null
    ? `${signed(lineup.plusMinus, 0)} plus-minus (no possession count)`
    : `${signed(lineup.netRating)} net rating`;
  if (lineup.smallSample) {
    return `Small sample: ${rating} in only ${minutes(lineup.seconds)} together, under ${smallSampleMinutes} min.`;
  }
  const place = index === 0 ? "Best" : `No. ${index + 1}`;
  return `${place} of the lineups with ${smallSampleMinutes}+ min together: ${rating} over ${minutes(lineup.seconds)}.`;
}
