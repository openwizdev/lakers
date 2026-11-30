import { notAvailable, type Source, type SourceResult } from "../../../src/contract/source";
import { injuryStatuses, type BoxScore, type BoxScoreRow, type GameState, type GameStatus,
  type InjuryReport, type Play, type Player, type PlayerGame, type PlayerStats, type Score,
  type ShootingLine, type Side, type Standing, type Team } from "../../../src/contract/types";

const site = "https://site.api.espn.com/apis/site/v2/sports/basketball/nba";
const standingsUrl = "https://site.api.espn.com/apis/v2/sports/basketball/nba/standings";
const logUrl = "https://site.api.espn.com/apis/common/v3/sports/basketball/nba/athletes";
export const lakers: Team = { id: "13", name: "Los Angeles Lakers", abbreviation: "LAL" };

export type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;
type Fields = Record<string, unknown>;

export function fields(value: unknown): Fields {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) return value as Fields;
  return {};
}

export function rows(value: unknown): Fields[] {
  return Array.isArray(value) ? value.map(fields) : [];
}

const string = (value: unknown) => typeof value === "string" && value.trim() ? value : null;
const id = (value: unknown) => string(value) ?? (typeof value === "number" && Number.isSafeInteger(value) ? String(value) : null);

export function number(value: unknown): number | null {
  if (typeof value !== "number" && (typeof value !== "string" || !/^[+-]?\d+(?:\.\d+)?$/.test(value.trim()))) return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

export function count(value: unknown): number | null {
  const numeric = number(value);
  return numeric !== null && Number.isSafeInteger(numeric) && numeric >= 0 ? numeric : null;
}

function scoreCount(value: unknown): number | null {
  const score = fields(value);
  return count(value) ?? count(score.value) ?? count(score.displayValue);
}

export function score(home: unknown, away: unknown): Score | null {
  const h = scoreCount(home);
  const a = scoreCount(away);
  return h === null || a === null ? null : { home: h, away: a };
}

export function clock(value: unknown): number | null {
  const text = string(value);
  if (!text) return null;
  const match = /^(\d+):([0-5]\d(?:\.\d+)?)$/.exec(text);
  if (match) return Number(match[1]) * 60 + Number(match[2]);
  const seconds = number(text);
  return seconds !== null && seconds >= 0 ? seconds : null;
}

export function iso(value: unknown): string | null {
  const text = string(value);
  const time = text ? Date.parse(text) : NaN;
  return Number.isFinite(time) ? new Date(time).toISOString() : null;
}

const eastern = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York",
  year: "numeric", month: "2-digit", day: "2-digit" });

export function nbaDate(time: string | Date): string {
  const parts = eastern.formatToParts(new Date(time));
  const part = (type: string) => parts.find((part) => part.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export async function readJson(fetcher: Fetcher, url: string) {
  const response = await fetcher(url, { signal: AbortSignal.timeout(5000) });
  if (response.status === 404) return { payload: {}, updatedAt: new Date().toISOString() };
  if (!response.ok) throw new Error("Data provider request failed");
  const body: unknown = await response.json();
  return { payload: fields(body),
    updatedAt: iso(response.headers.get("last-modified")) ?? iso(response.headers.get("date")) ?? new Date().toISOString() };
}

export function available<Data>(data: Data, updatedAt: string): SourceResult<Data> {
  return { kind: "available", updatedAt, data };
}

function team(value: unknown): Team | null {
  const data = fields(value);
  const teamId = id(data.id);
  const name = string(data.displayName) ?? string(data.name);
  const abbreviation = string(data.abbreviation);
  return teamId && name && abbreviation ? { id: teamId, name, abbreviation } : null;
}

function player(value: unknown): Player | null {
  const data = fields(value);
  const playerId = id(data.id);
  const name = string(data.displayName) ?? string(data.fullName) ?? string(data.name);
  return playerId && name ? { id: playerId, name } : null;
}

function gameState(event: Fields): GameState | null {
  const competition = rows(event.competitions)[0] ?? {};
  const competitors = rows(competition.competitors);
  const home = competitors.find((entry) => entry.homeAway === "home");
  const away = competitors.find((entry) => entry.homeAway === "away");
  const homeTeam = team(home?.team);
  const awayTeam = team(away?.team);
  const gameId = id(event.id) ?? id(competition.id);
  const startsAt = iso(competition.date) ?? iso(event.date);
  const status = fields(competition.status ?? event.status);
  const type = fields(status.type);
  const code = string(type.name) ?? "";
  let gameStatus: GameStatus;
  if (/POSTPONED|CANCEL|SUSPEND/.test(code)) gameStatus = "postponed";
  else if (type.completed === true || type.state === "post") gameStatus = "final";
  else if (type.state === "in") gameStatus = "live";
  else if (type.state === "pre") gameStatus = "scheduled";
  else return null;
  if (!homeTeam || !awayTeam || !gameId || !startsAt) return null;
  const homeLines: unknown[] = Array.isArray(home?.linescores) ? home.linescores : [];
  const awayLines: unknown[] = Array.isArray(away?.linescores) ? away.linescores : [];
  const possession = id(fields(competition.situation).possession);
  return {
    id: gameId, startsAt, home: homeTeam, away: awayTeam, status: gameStatus,
    score: gameStatus === "scheduled" ? null : score(home?.score, away?.score),
    period: count(status.period) || null,
    clock: gameStatus === "scheduled" ? null : clock(status.displayClock) ?? clock(status.clock),
    possession: possession === homeTeam.id ? "home" : possession === awayTeam.id ? "away" : null,
    periodScores: Array.from({ length: Math.max(homeLines.length, awayLines.length) }, (_, i) =>
      score(homeLines[i], awayLines[i])),
  };
}

const forLakers = (game: GameState) => game.home.id === lakers.id || game.away.id === lakers.id;

function games(value: unknown) {
  return rows(value).map(gameState).filter((game) => game !== null).filter(forLakers)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

const countingStats = {
  PTS: "points", REB: "rebounds", AST: "assists", STL: "steals", BLK: "blocks", TO: "turnovers",
} as const;

export function shooting(made: unknown, attempted: unknown): ShootingLine | null {
  const m = count(made);
  const a = count(attempted);
  return m !== null && a !== null && m <= a ? { made: m, attempted: a } : null;
}

function stats(labels: unknown, values: unknown): PlayerStats {
  if (!Array.isArray(labels) || !Array.isArray(values)) return {};
  const columns = new Map<unknown, unknown>(labels.map((label, index) => [label, values[index]]));
  const result: PlayerStats = {};
  for (const [label, key] of Object.entries(countingStats)) {
    const value = count(columns.get(label));
    if (value !== null) result[key] = value;
  }
  const minutes = clock(columns.get("MIN"));
  if (minutes !== null) result.minutes = String(columns.get("MIN")).includes(":") ? minutes / 60 : minutes;
  const plusMinus = number(columns.get("+/-"));
  if (plusMinus !== null) result.plusMinus = plusMinus;
  const usage = number(columns.get("USG%"));
  if (usage !== null && usage >= 0 && usage <= 100) result.usagePct = usage;
  for (const [label, key] of [["FG", "fieldGoals"], ["3PT", "threePointers"], ["FT", "freeThrows"]] as const) {
    const [made, attempted] = string(columns.get(label))?.split("-") ?? [];
    const line = shooting(made, attempted);
    if (line) result[key] = line;
  }
  return result;
}

function side(game: GameState, teamId: string | null): Side | null {
  return teamId === game.home.id ? "home" : teamId === game.away.id ? "away" : null;
}

function boxScore(payload: Fields, game: GameState): BoxScore | null {
  const groups = rows(fields(payload.boxscore).players);
  if (!groups.length) return null;
  const box: BoxScore = { home: [], away: [] };
  for (const group of groups) {
    const teamSide = side(game, id(fields(group.team).id));
    if (!teamSide) continue;
    const entries = new Map<string, BoxScoreRow>();
    for (const section of rows(group.statistics)) {
      for (const entry of rows(section.athletes)) {
        const athlete = player(entry.athlete);
        if (!athlete) continue;
        entries.set(athlete.id, {
          player: athlete, starter: typeof entry.starter === "boolean" ? entry.starter : null,
          stats: { ...entries.get(athlete.id)?.stats, ...stats(section.labels ?? section.names, entry.stats) },
        });
      }
    }
    box[teamSide] = [...entries.values()];
  }
  return box;
}

function play(entry: Fields, game: GameState): Play | null {
  const playId = id(entry.id);
  const period = count(fields(entry.period).number);
  const description = string(entry.text);
  if (!playId || !period || !description) return null;
  const teamSide = side(game, id(fields(entry.team).id));
  const [first, second] = rows(entry.participants).map((participant) => player(participant.athlete));
  const state = { id: playId, period, description, clock: clock(fields(entry.clock).displayValue),
    scoreAfter: score(entry.homeScore, entry.awayScore), possession: side(game, id(entry.possession)),
    player: first ?? null };
  const type = string(fields(entry.type).text) ?? "";
  if (teamSide && /substitution/i.test(type)) {
    const reversed = second && description.startsWith(second.name + " enters");
    return { ...state, kind: "substitution", team: teamSide, points: 0,
      player: reversed ? second : first ?? null, playerOut: (reversed ? first : second) ?? null };
  }
  if (teamSide && entry.shootingPlay === true) {
    return { ...state, kind: "shot", team: teamSide, points: entry.scoringPlay === false ? 0 : count(entry.scoreValue) ?? 0 };
  }
  return { ...state, kind: "other", team: teamSide, points: 0 };
}

function record(value: unknown) {
  const match = /^(\d+)-(\d+)$/.exec(string(value) ?? "");
  return match ? { wins: Number(match[1]), losses: Number(match[2]) } : null;
}

function standings(payload: Fields) {
  for (const conference of rows(payload.children)) {
    const entries = rows(fields(conference.standings).entries);
    if (!entries.some((entry) => id(fields(entry.team).id) === lakers.id)) continue;
    const standings: Standing[] = [];
    for (const entry of entries) {
      const club = team(entry.team);
      const values = new Map(rows(entry.stats).map((stat) => [stat.name, stat.value]));
      const wins = count(values.get("wins"));
      const losses = count(values.get("losses"));
      const seed = count(values.get("playoffSeed"));
      if (club && wins !== null && losses !== null && seed) standings.push({ team: club, wins, losses, seed });
    }
    return { standings: standings.sort((a, b) => a.seed - b.seed), conference: string(conference.name) };
  }
  return { standings: [], conference: null };
}

function playerGames(payload: Fields): PlayerGame[] {
  const metadata = fields(payload.events);
  const games = new Map<string, PlayerGame>();
  for (const season of rows(payload.seasonTypes)) {
    for (const category of rows(season.categories)) {
      for (const entry of rows(category.events)) {
        const gameId = id(entry.eventId);
        if (!gameId) continue;
        const event = fields(metadata[gameId]);
        const opponent = team(event.opponent);
        const date = iso(event.gameDate);
        const side = event.atVs === "vs" ? "home" : event.atVs === "@" ? "away" : null;
        if (opponent && date && side) games.set(gameId, { gameId, opponent, date, side, stats: stats(payload.labels, entry.stats) });
      }
    }
  }
  return [...games.values()].sort((a, b) => a.date.localeCompare(b.date));
}

function injuries(payload: Fields): InjuryReport[] {
  const reports: InjuryReport[] = [];
  for (const group of rows(payload.injuries)) {
    if (id(group.id) !== lakers.id) continue;
    for (const entry of rows(group.injuries)) {
      const athlete = player(entry.athlete);
      const updatedAt = iso(entry.date);
      if (!athlete || !updatedAt) continue;
      const status = string(entry.status)?.toLowerCase();
      reports.push({ player: athlete, team: lakers, updatedAt, detail: string(entry.shortComment),
        status: status === "day-to-day" ? "questionable" : injuryStatuses.find((value) => value === status) ?? null });
    }
  }
  return reports;
}

export function createEspnSource(fetcher: Fetcher = (url, init) => fetch(url, init)): Source {
  const read = (url: string) => readJson(fetcher, url);
  const schedule = () => read(`${site}/teams/13/schedule`);
  const roster = () => read(`${site}/teams/13/roster`);
  const summary = (id: string) => read(`${site}/summary?event=${encodeURIComponent(id)}`);
  return {
    name: "ESPN",
    async scoreboard(date) {
      const [board, teamSchedule] = await Promise.all([
        read(`${site}/scoreboard?dates=${encodeURIComponent(date.replaceAll("-", ""))}`),
        schedule().catch(() => null),
      ]);
      if (!Array.isArray(board.payload.events)) return notAvailable;
      const today = games(board.payload.events);
      const game = today.find((game) => game.status === "live") ?? today.find((game) => game.status === "final") ?? null;
      const recent = games(teamSchedule?.payload.events);
      const lastGame = recent.findLast((entry) => entry.status === "final" && nbaDate(entry.startsAt) <= date)
        ?? today.findLast((entry) => entry.status === "final") ?? null;
      const nextGame = [...today, ...recent].sort((a, b) => a.startsAt.localeCompare(b.startsAt))
        .find((entry) => entry.status === "scheduled" && nbaDate(entry.startsAt) >= date) ?? null;
      return available({ game, lastGame, nextGame }, board.updatedAt);
    },
    async game(id) {
      const { payload, updatedAt } = await summary(id);
      const game = gameState(fields(payload.header));
      return game ? available({ game, boxScore: boxScore(payload, game) }, updatedAt) : notAvailable;
    },
    async plays(id) {
      const { payload, updatedAt } = await summary(id);
      const game = gameState(fields(payload.header));
      if (!game || !Array.isArray(payload.plays)) return notAvailable;
      const plays = rows(payload.plays).map((entry) => play(entry, game)).filter((entry) => entry !== null);
      plays.sort((a, b) => a.period - b.period || (b.clock ?? -1) - (a.clock ?? -1));
      return available(plays, updatedAt);
    },
    async season() {
      const [{ payload, updatedAt }, table, rosterResult] = await Promise.all([
        schedule(), read(standingsUrl).catch(() => null), roster().catch(() => null),
      ]);
      const club = team(payload.team);
      if (!club) return notAvailable;
      const conference = standings(table?.payload ?? {});
      const current = conference.standings.find((entry) => entry.team.id === club.id);
      return available({ team: club,
        record: record(fields(payload.team).recordSummary) ?? (current ? { wins: current.wins, losses: current.losses } : null),
        ...conference, schedule: games(payload.events), trends: [],
        roster: rows(rosterResult?.payload.athletes).map(player).filter((item) => item !== null),
      }, updatedAt);
    },
    async playerLog(id) {
      const { payload, updatedAt } = await read(`${logUrl}/${encodeURIComponent(id)}/gamelog`);
      if (!Array.isArray(payload.seasonTypes)) return notAvailable;
      const athlete = player(payload.athlete) ?? rows((await roster()).payload.athletes)
        .map(player).find((entry) => entry?.id === id);
      return athlete ? available({ player: athlete, games: playerGames(payload) }, updatedAt) : notAvailable;
    },
    async injuries() {
      const { payload, updatedAt } = await read(`${site}/injuries?team=13`);
      return Array.isArray(payload.injuries) ? available(injuries(payload), updatedAt) : notAvailable;
    },
  };
}
