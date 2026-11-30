import { cacheControl, type EdgeCache } from "../cache";
import { notAvailable, type Source } from "../../../src/contract/source";
import type { BoxScore, BoxScoreRow, GameDetail, GameState, GameStatus, Play, Player, PlayerStats, Scoreboard, Side } from "../../../src/contract/types";
import { available, count, fields, iso, nbaDate, number, readJson, rows, score, shooting, type Fetcher } from "./espn";

const cdn = "https://cdn.nba.com/static/json/liveData";
const statuses: Partial<Record<number, GameStatus>> = { 1: "scheduled", 2: "live", 3: "final" };

function duration(value: unknown): number | null {
  if (typeof value !== "string") return null;
  const match = /^PT(?:(\d+)M)?(\d+(?:\.\d+)?)S$/.exec(value);
  return match ? Number(match[1] ?? 0) * 60 + Number(match[2]) : null;
}

const nbaTeamCodes = new Map([
  ["GS", "GSW"], ["NY", "NYK"], ["NO", "NOP"],
  ["SA", "SAS"], ["UTAH", "UTA"], ["WSH", "WAS"],
]);

function nbaTeamCode(espnCode: string): string {
  return nbaTeamCodes.get(espnCode) ?? espnCode;
}

function teamMatches(raw: ReturnType<typeof fields>, game: GameState) {
  return fields(raw.homeTeam).teamTricode === nbaTeamCode(game.home.abbreviation)
    && fields(raw.awayTeam).teamTricode === nbaTeamCode(game.away.abbreviation);
}

function gameState(raw: ReturnType<typeof fields>, primary: GameState): GameState | null {
  const start = iso(raw.gameTimeUTC);
  const status = statuses[count(raw.gameStatus) ?? 0];
  if (!start || !status || !teamMatches(raw, primary)) return null;
  const home = fields(raw.homeTeam);
  const away = fields(raw.awayTeam);
  const periods = (team: ReturnType<typeof fields>) =>
    new Map(rows(team.periods).map((line) => [count(line.period), line.score]));
  const homePeriods = periods(home);
  const awayPeriods = periods(away);
  const period = count(raw.period) || null;
  const periodCount = Math.max(homePeriods.size, awayPeriods.size);
  return {
    id: primary.id, startsAt: start, home: primary.home, away: primary.away, status,
    score: status === "scheduled" ? null : score(home.score, away.score),
    clock: status === "scheduled" ? null : duration(raw.gameClock),
    period, possession: null,
    periodScores: Array.from({ length: periodCount }, (_, i) => score(homePeriods.get(i + 1), awayPeriods.get(i + 1))),
  };
}

function stats(raw: ReturnType<typeof fields>): PlayerStats {
  const result: PlayerStats = {};
  const seconds = duration(raw.minutes);
  if (seconds !== null) result.minutes = seconds / 60;
  for (const [key, value] of [
    ["points", raw.points], ["rebounds", raw.reboundsTotal], ["assists", raw.assists],
    ["steals", raw.steals], ["blocks", raw.blocks], ["turnovers", raw.turnovers],
  ] as const) {
    const numeric = count(value);
    if (numeric !== null) result[key] = numeric;
  }
  const plusMinus = number(raw.plusMinusPoints);
  if (plusMinus !== null) result.plusMinus = plusMinus;
  for (const key of ["fieldGoals", "threePointers", "freeThrows"] as const) {
    const line = shooting(raw[`${key}Made`], raw[`${key}Attempted`]);
    if (line) result[key] = line;
  }
  return result;
}

function normalizedName(value: unknown) {
  return typeof value === "string"
    ? value.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]/g, "")
    : "";
}

function boxScore(raw: ReturnType<typeof fields>, primary: BoxScore | null) {
  const players = new Map<number, Player>();
  const box: BoxScore = { home: [], away: [] };
  let complete = Boolean(primary);
  for (const side of ["home", "away"] as const) {
    const group = rows(fields(raw[`${side}Team`]).players);
    for (const entry of group) {
      const name = normalizedName(entry.name ?? `${entry.firstName ?? ""} ${entry.familyName ?? ""}`);
      const matches = primary?.[side].filter(({ player }) => name && normalizedName(player.name) === name) ?? [];
      const athlete = matches.length === 1 ? matches[0]?.player : undefined;
      const playerId = count(entry.personId);
      if (!athlete || !playerId) {
        complete = false;
        continue;
      }
      players.set(playerId, athlete);
      const starter = entry.starter === "1" || entry.starter === 1 ? true
        : entry.starter === "0" || entry.starter === 0 ? false : null;
      const row: BoxScoreRow = { player: athlete, starter, stats: stats(fields(entry.statistics)) };
      box[side].push(row);
    }
    if (!group.length && (primary?.[side].length ?? 0) > 0) complete = false;
  }
  return { box: complete && (box.home.length || box.away.length) ? box : null, players };
}

function plays(raw: ReturnType<typeof fields>, actions: ReturnType<typeof rows>, players: Map<number, Player>): Play[] {
  const home = count(fields(raw.homeTeam).teamId);
  const away = count(fields(raw.awayTeam).teamId);
  const side = (value: unknown): Side | null => {
    const teamId = count(value);
    return teamId !== null && teamId === home ? "home" : teamId !== null && teamId === away ? "away" : null;
  };
  const result: Play[] = [];
  // actionNumber orders events even when several share a clock.
  for (const entry of actions.sort((a, b) => (count(a.actionNumber) ?? 0) - (count(b.actionNumber) ?? 0))) {
    const actionId = count(entry.actionNumber);
    const period = count(entry.period);
    if (actionId === null || !period || typeof entry.description !== "string") continue;
    const team = side(entry.teamId);
    const athlete = players.get(count(entry.personId) ?? 0) ?? null;
    const base = { id: String(actionId), period, clock: duration(entry.clock), description: entry.description,
      scoreAfter: score(entry.scoreHome, entry.scoreAway), possession: side(entry.possession) };
    const points = entry.actionType === "2pt" ? 2 : entry.actionType === "3pt" ? 3 : entry.actionType === "freethrow" ? 1 : 0;
    if (team && points) {
      result.push({ ...base, kind: "shot", team, player: athlete, points: entry.shotResult === "Made" ? points : 0 });
    } else if (team && entry.actionType === "substitution") {
      const entering = entry.subType === "in";
      const previous = result.at(-1);
      if (entering && previous?.kind === "substitution" && previous.team === team
          && previous.period === period && previous.clock === base.clock && previous.player === null) {
        result.pop();
        result.push({ ...base, kind: "substitution", team, player: athlete, playerOut: previous.playerOut, points: 0 });
      } else {
        result.push({ ...base, kind: "substitution", team,
          player: entering ? athlete : null, playerOut: entry.subType === "out" ? athlete : null, points: 0 });
      }
    } else result.push({ ...base, kind: "other", team, player: athlete, points: 0 });
  }
  return result;
}

export function createNbaSource(
  primary: Source,
  fetcher: Fetcher = (url, init) => fetch(url, init),
  identities?: { cache: EdgeCache | undefined; origin: string },
): Source {
  // Game identity is stable for the day and outlives the short score cache.
  // A saved ESPN reading is used for identity only, never for the NBA score.
  async function identity<Data>(kind: "scoreboard" | "game", key: string, fresh: Data | null): Promise<Data | null> {
    if (!identities?.cache) return fresh;
    const url = new URL(`/_data-cache/v1/nba-identity/${kind}/${encodeURIComponent(key)}`, identities.origin).toString();
    try {
      if (fresh) {
        await identities.cache.put(url, Response.json(fresh, { headers: { "Cache-Control": cacheControl(86_400) } }));
        return fresh;
      }
      const cached = await identities.cache.match(url);
      return cached ? await cached.json<Data>() : null;
    } catch {
      return fresh;
    }
  }
  const read = (path: string) => readJson(fetcher, `${cdn}/${path}.json`);
  async function board() {
    const { payload, updatedAt } = await read("scoreboard/todaysScoreboard_00");
    const scoreboard = fields(payload.scoreboard);
    const date = scoreboard.gameDate;
    return typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)
      ? { date, games: rows(scoreboard.games), updatedAt } : null;
  }
  function match(games: ReturnType<typeof rows>, state: GameState) {
    const matching = games.filter((game) => {
      const start = iso(game.gameTimeUTC);
      return start && nbaDate(start) === nbaDate(state.startsAt) && teamMatches(game, state);
    });
    return matching.length === 1 ? matching[0] : undefined;
  }
  async function detail(id: string) {
    const [nba, espn] = await Promise.all([board(), primary.game(id).catch(() => notAvailable)]);
    if (!nba) return null;
    const espnDetail = espn.kind === "available" && espn.data.game.id === id ? espn.data : null;
    const espnBoard = espnDetail ? null : await primary.scoreboard(nba.date).catch(() => notAvailable);
    const fromBoard = espnBoard?.kind === "available" && espnBoard.data.game?.id === id
      ? { game: espnBoard.data.game, boxScore: null } : null;
    const saved = await identity<GameDetail>("game", id, espnDetail ?? fromBoard);
    const lastBoard = saved ? null : await identity<Scoreboard>("scoreboard", nba.date, null);
    const canonical = saved?.game ?? lastBoard?.game;
    if (!canonical || canonical.id !== id) return null;
    const nbaId = match(nba.games, canonical)?.gameId;
    if (typeof nbaId !== "string" || !/^\d+$/.test(nbaId)) return null;
    const { payload, updatedAt } = await read(`boxscore/boxscore_${nbaId}`);
    const raw = fields(payload.game);
    const game = gameState(raw, canonical);
    if (!game || raw.gameId !== nbaId) return null;
    const { box, players } = boxScore(raw, saved?.boxScore ?? null);
    return { nbaId, raw, game, box, players, updatedAt };
  }
  return {
    name: "NBA",
    async scoreboard(date) {
      const nba = await board();
      if (!nba || date !== nba.date) return notAvailable;
      const espn = await primary.scoreboard(date).catch(() => notAvailable);
      const canonical = await identity<Scoreboard>("scoreboard", date, espn.kind === "available" ? espn.data : null);
      if (!canonical?.game) return notAvailable;
      const raw = match(nba.games, canonical.game);
      const game = raw && gameState(raw, canonical.game);
      return game ? available({ ...canonical, game }, nba.updatedAt) : notAvailable;
    },
    async game(id) {
      const result = await detail(id);
      return result ? available<GameDetail>({ game: result.game, boxScore: result.box }, result.updatedAt) : notAvailable;
    },
    async plays(id) {
      const result = await detail(id);
      if (!result) return notAvailable;
      const { payload, updatedAt } = await read(`playbyplay/playbyplay_${result.nbaId}`);
      const game = fields(payload.game);
      if (game.gameId !== result.nbaId || !Array.isArray(game.actions)) return notAvailable;
      return available(plays(result.raw, rows(game.actions), result.players), updatedAt);
    },
    async season() { return notAvailable; },
    async playerLog() { return notAvailable; },
    async injuries() { return notAvailable; },
  };
}
