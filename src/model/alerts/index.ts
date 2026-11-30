import type { InjuryReport, Play, Score, Side } from "../../contract/types";

type PlayAlertKind = "run" | "clutch" | "heater";

export type Alert =
  | { id: string; kind: PlayAlertKind; message: string; play: Play }
  | { id: string; kind: "injury"; message: string; play: null; updatedAt: string };

function addPoints(score: Score, side: Side, points: number): Score {
  return { ...score, [side]: score[side] + points };
}

function scoring(play: Play, previous: Score | null) {
  if (play.scoreAfter && previous) {
    const home = play.scoreAfter.home - previous.home;
    const away = play.scoreAfter.away - previous.away;
    if (home > 0 && away === 0) return { side: "home" as const, points: home };
    if (away > 0 && home === 0) return { side: "away" as const, points: away };
    return null;
  }
  return play.kind === "shot" && play.points > 0 ? { side: play.team, points: play.points } : null;
}

/** One alert per run, clutch entry, or heater threshold crossed. Oldest first. */
export function playAlerts(plays: readonly Play[], names: Record<Side, string> = { home: "Home", away: "Away" }): Alert[] {
  const alerts: Alert[] = [];
  let previous: Score | null = null;
  let runSide: Side | null = null;
  let run = 0;
  let clutch = false;
  const streaks = new Map<string, number>();
  const quarterPoints = new Map<string, number>();
  const processed = new Set<string>();
  for (const play of plays) {
    if (processed.has(play.id)) continue;
    processed.add(play.id);
    const add = (kind: PlayAlertKind, message: string, suffix = "") =>
      alerts.push({ id: JSON.stringify([kind, play.id, suffix]), kind, message, play });
    const basket = scoring(play, previous);
    if (basket) {
      const priorRun = runSide === basket.side ? run : 0;
      runSide = basket.side;
      run = priorRun + basket.points;
      if (priorRun < 8 && run >= 8) add("run", `${names[runSide]} goes on a ${run}–0 run`);
      if (previous && !play.scoreAfter) {
        previous = addPoints(previous, basket.side, basket.points);
      }
    } else if (previous && play.scoreAfter
      && (play.scoreAfter.home !== previous.home || play.scoreAfter.away !== previous.away)) {
      runSide = null;
      run = 0;
    }
    previous = play.scoreAfter ?? previous;
    if (previous && play.clock !== null) {
      const inClutch = play.period >= 4 && play.clock <= 300 && Math.abs(previous.home - previous.away) <= 5;
      if (inClutch && !clutch) add("clutch", "Clutch time · five points or fewer");
      clutch = inClutch;
    }
    if (play.kind !== "shot" || !play.player) continue;
    const player = play.player;
    const shooter = JSON.stringify([play.team, player.id]);
    const quarter = JSON.stringify([shooter, play.period]);
    const streak = play.points > 0 ? (streaks.get(shooter) ?? 0) + 1 : 0;
    const priorPoints = quarterPoints.get(quarter) ?? 0;
    const points = priorPoints + play.points;
    streaks.set(shooter, streak);
    quarterPoints.set(quarter, points);
    if (priorPoints < 10 && points >= 10) {
      add("heater", `${player.name} scores ${points} in the period`);
    } else if (streak === 3) {
      add("heater", `${player.name} makes three straight`);
    }
  }
  return alerts;
}

const injuryKey = ({ team, player }: InjuryReport) => JSON.stringify([team.id, player.id]);

/** The first report for a player is a baseline. Only known-to-known transitions alert. */
export function injuryAlerts(before: readonly InjuryReport[], after: readonly InjuryReport[]): Alert[] {
  const previous = new Map(before.map((report) => [injuryKey(report), report]));
  return after.flatMap((report) => {
    const old = previous.get(injuryKey(report));
    if (!old?.status || !report.status || old.status === report.status || report.updatedAt < old.updatedAt) return [];
    return [{
      id: JSON.stringify(["injury", injuryKey(report), old.status, report.status, report.updatedAt]),
      kind: "injury", message: `${report.player.name} is ${report.status} (was ${old.status})`,
      play: null, updatedAt: report.updatedAt,
    }];
  });
}

/** The caller owns the seen set, so repeat polls cannot mutate the rule engine. */
export function newAlerts(alerts: readonly Alert[], seen: ReadonlySet<string>): Alert[] {
  const known = new Set(seen);
  return alerts.filter(({ id }) => {
    if (known.has(id)) return false;
    known.add(id);
    return true;
  });
}
