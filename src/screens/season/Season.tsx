import { useId } from "react";
import { Chart } from "../../charts";
import type { ChartSpec } from "../../contract/chart";
import type { SeasonResponse } from "../../contract/routes";
import type { GameSummary, TeamTrend } from "../../contract/types";
import { useSeason } from "../../data/client";
import { BigNumber, Card, Chip } from "../../design";
import "./season.css";

const pacific = { timeZone: "America/Los_Angeles" };
const date = new Intl.DateTimeFormat("en-US", { ...pacific, month: "short", day: "numeric" });
const time = new Intl.DateTimeFormat("en-US", { ...pacific, hour: "numeric", minute: "2-digit" });

function timestamp(iso: string, separator: string) {
  const value = new Date(iso);
  return Number.isNaN(value.valueOf()) ? "Time unavailable" : `${date.format(value)}${separator}${time.format(value)} PT`;
}

function Standings({ season }: { season: SeasonResponse }) {
  const title = season.conference ? `${season.conference} standings` : "Conference standings";
  const titleId = useId();
  return (
    <Card title={<span id={titleId}>{title}</span>}>
      {season.standings.length ? (
        <table className="season-standings" aria-labelledby={titleId}>
          <thead>
            <tr><th scope="col">Seed</th><th scope="col">Team</th><th scope="col">W</th><th scope="col">L</th></tr>
          </thead>
          <tbody>
            {season.standings.toSorted((a, b) => a.seed - b.seed).map(({ team, seed, wins, losses }) => (
              <tr key={team.id} data-season-team={team.id === season.team.id || undefined}>
                <td>{seed}</td><th scope="row">{team.name}</th><td>{wins}</td><td>{losses}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <p className="season-note">Standings unavailable.</p>}
    </Card>
  );
}

function Games({ season, recent = false }: { season: SeasonResponse; recent?: boolean }) {
  const title = recent ? "Last 10 games" : "Next five games";
  const titleId = useId();
  const teamId = season.team.id;
  const games = season.schedule
    .filter((game) => (game.home.id === teamId || game.away.id === teamId) &&
      game.status === (recent ? "final" : "scheduled"))
    .toSorted((a, b) => (Date.parse(a.startsAt) - Date.parse(b.startsAt)) * (recent ? -1 : 1))
    .slice(0, recent ? 10 : 5);
  return (
    <Card title={<span id={titleId}>{title}</span>}>
      {games.length ? (
        <ul className="season-games" role="list" aria-labelledby={titleId}>
          {games.map((game) => <GameRow key={game.id} game={game} teamId={teamId} recent={recent} />)}
        </ul>
      ) : <p className="season-note">{recent ? "No completed games available." : "No upcoming games scheduled."}</p>}
    </Card>
  );
}

function GameRow({ game, teamId, recent }: { game: GameSummary; teamId: string; recent: boolean }) {
  const home = game.home.id === teamId;
  const matchup = home ? `vs ${game.away.name}` : `at ${game.home.name}`;
  const score = recent ? game.score : null;
  const points = home ? score?.home : score?.away;
  const against = home ? score?.away : score?.home;
  const result = points === undefined || against === undefined ? null : points - against;
  return (
    <li>
      {result !== null && result !== 0 ? (
        <Chip tone={result > 0 ? "good" : "bad"} title={result > 0 ? "Win" : "Loss"}>{result > 0 ? "W" : "L"}</Chip>
      ) : null}
      <div>
        <strong>{score ? `${points}–${against} ${matchup}` : matchup}</strong>
        <time dateTime={game.startsAt}>{timestamp(game.startsAt, " · ")}</time>
      </div>
    </li>
  );
}

const trendMetrics = [
  { field: "netRating", title: "Monthly net rating", label: "Net rating", unit: "points per 100 possessions" },
  { field: "offensiveRank", title: "Offense rank", label: "Offense", unit: "rank" },
  { field: "defensiveRank", title: "Defense rank", label: "Defense", unit: "rank" },
] as const;

function TrendCharts({ trends }: { trends: TeamTrend[] }) {
  const months = trends.toSorted((a, b) => a.month.localeCompare(b.month));
  const charts = trendMetrics.filter(({ field }) => months.some((month) => month[field] !== null));
  return (
    <section className="season-trends" aria-label="Team trends">
      <h2>Team trends</h2>
      {charts.length ? (
        <div className="season-chart-grid">
          {charts.map(({ field, title, label, unit }) => {
            const spec: ChartSpec = {
              kind: field === "netRating" ? "line" : "bar",
              title,
              axes: { x: { label: "Month" }, y: { label, unit } },
              series: [{ column: 1, label }],
              table: {
                columns: ["Month", `${label} (${unit})`],
                rows: months.map((month) => [month.month, month[field]]),
              },
              markPeak: field === "netRating",
            };
            return <Card key={field}><Chart spec={spec} /></Card>;
          })}
        </div>
      ) : <Card><p className="season-note">Trends coming soon.</p></Card>}
    </section>
  );
}

export function Season() {
  const { data, loading, error } = useSeason();
  if (!data) {
    return (
      <div className="season">
        <h1>Season</h1>
        <Card>
          {loading ? <p role="status">Loading season…</p> : <p role="alert">Season data is unavailable.</p>}
        </Card>
      </div>
    );
  }

  const seed = data.standings.find(({ team }) => team.id === data.team.id)?.seed;
  const { sources } = data;
  return (
    <div className="season">
      <h1>Season</h1>
      <Card title={data.team.name} dither>
        <div className="season-numbers">
          <BigNumber value={data.record ? `${data.record.wins}–${data.record.losses}` : "—"} label="Season record" tone="gold" size="huge" />
          <BigNumber value={seed === undefined ? "—" : `#${seed}`} label={data.conference ? `${data.conference} seed` : "Conference seed"} size="huge" />
        </div>
      </Card>
      <p className="season-note season-freshness">
        <time dateTime={data.updatedAt}>Updated {timestamp(data.updatedAt, ", ")}</time>
        {" · "}{sources.selected.name}
      </p>
      {error ? <p role="status" className="season-note">Refresh unavailable. Showing the last update.</p> : null}
      {sources.kind === "compared" && sources.disagreements.length > 0 ? (
        <p className="season-note">Sources disagree. Showing {sources.selected.name}.</p>
      ) : null}
      <div className="season-details">
        <Standings season={data} />
        <div className="season-schedule">
          <Games season={data} />
          <Games season={data} recent />
        </div>
      </div>
      <TrendCharts trends={data.trends} />
    </div>
  );
}
