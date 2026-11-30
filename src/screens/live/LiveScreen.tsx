import { useState } from "react";
import type { GameResponse, LiveResponse } from "../../contract/routes";
import type { Disagreement } from "../../contract/source";
import type { Freshness, GameSummary, LiveGame, Play, Score, Side } from "../../contract/types";
import { useGame, useLive } from "../../data/client";
import { BigNumber, Card, Chip } from "../../design";
import { formatClock, formatDay, formatTime, isLakers, missing, periodLabel } from "./format";
import { livePanels, type LivePanel } from "./panels";
import "./live.css";

/** Plays shown before "Show all". */
const feedStart = 30;

const sides = ["away", "home"] as const;

const scoreText = (score: Score | null, side: Side) => score ? String(score[side]) : missing;
const statusChip = (status: GameSummary["status"]) => status === "live"
  ? <Chip tone="bad">LIVE</Chip>
  : <Chip tone={status === "final" ? "gold" : "neutral"}>{status.toUpperCase()}</Chip>;

function Updated({ data, stale }: { data: Freshness; stale: boolean }) {
  return (
    <p className="live-fresh">
      Updated {formatTime(data.updatedAt)} · {data.sources.selected.name}
      {stale ? " · Couldn't refresh; retrying" : null}
    </p>
  );
}

function ScoreStrip({ game }: { game: LiveGame }) {
  return (
    <div className="live-strip" role="status" aria-label="Score strip">
      <span>
        {game.status === "live" ? <><span className="live-dot" aria-hidden="true" />LIVE</> : game.status.toUpperCase()}
      </span>
      <span className="live-strip-clock">{periodLabel(game.period)} · {formatClock(game.clock)}</span>
      <span className="live-strip-teams">
        {sides.map((side) => (
          <span key={side} className="live-strip-team" data-lakers={isLakers(game[side]) || undefined}>
            <span>{game[side].abbreviation}</span>
            <span className="live-strip-score">{scoreText(game.score, side)}</span>
          </span>
        ))}
      </span>
    </div>
  );
}

function TeamScore({ game, side }: { game: GameSummary & { possession?: Side | null }; side: Side }) {
  const team = game[side];
  const lakers = isLakers(team);
  return (
    <div className="live-team">
      <span className="live-team-abbr">
        {game.possession === side ? <span className="live-ball" title="Possession" aria-label="Possession" /> : null}
        {team.abbreviation}
      </span>
      <div aria-label={`${team.name} score`} role="group">
        <BigNumber value={scoreText(game.score, side)} tone={lakers ? "gold" : "plain"} size="huge" />
      </div>
      <span className="live-team-name">{team.name}</span>
    </div>
  );
}

function PeriodTable({ game }: { game: LiveGame }) {
  const count = Math.max(4, game.periodScores.length);
  const periods = Array.from({ length: count }, (_, i) => i + 1);
  return (
    <table className="live-periods" aria-label="Score by period">
      <thead>
        <tr>
          <th scope="col"><span className="vh">Team</span></th>
          {periods.map((p) => <th scope="col" key={p}>{periodLabel(p)}</th>)}
          <th scope="col">T</th>
        </tr>
      </thead>
      <tbody>
        {sides.map((side) => (
          <tr key={side} data-lakers={isLakers(game[side]) || undefined}>
            <th scope="row">{game[side].abbreviation}</th>
            {periods.map((p) => {
              const score = game.periodScores[p - 1];
              return <td key={p}>{score ? score[side] : "–"}</td>;
            })}
            <td className="live-total">{scoreText(game.score, side)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function fieldValue(d: Disagreement, game: LiveGame, value: number | Side | null): string {
  if (value === null) return missing;
  if (d.field === "clock") return formatClock(value as number);
  if (d.field === "period") return periodLabel(value as number);
  if (d.field === "finalResult") return `${game[value as Side].abbreviation} win`;
  return String(value);
}

function fieldName(d: Disagreement, game: LiveGame): string {
  switch (d.field) {
    case "score.home": return `${game.home.abbreviation} score`;
    case "score.away": return `${game.away.abbreviation} score`;
    case "period": return "Period";
    case "clock": return "Clock";
    case "finalResult": return "Result";
  }
}

function SourceNote({ game }: { game: LiveGame }) {
  const check = game.sources;
  if (check.kind !== "compared" || check.disagreements.length === 0) return null;
  return (
    <div className="live-note" role="note">
      <strong>The sources disagree.</strong> Showing {check.selected.name}.
      <ul>
        {check.disagreements.map((d) => (
          <li key={d.field}>
            {`${fieldName(d, game)}: ${fieldValue(d, game, d.selectedValue)} here, ${fieldValue(d, game, d.otherValue)} from ${check.other.name}`}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Scoreboard({ live, stale }: { live: LiveResponse & { game: LiveGame }; stale: boolean }) {
  const { game } = live;
  return (
    <Card dither>
      <div role="region" aria-label="Scoreboard" className="live-board-wrap">
        <div className="live-board">
          <TeamScore game={game} side="away" />
          <div className="live-mid">
            {statusChip(game.status)}
            <span className="live-period" aria-label="Period">{periodLabel(game.period)}</span>
            <span className="live-clock" aria-label="Clock">{formatClock(game.clock)}</span>
          </div>
          <TeamScore game={game} side="home" />
        </div>
        <PeriodTable game={game} />
        <Updated data={live} stale={stale} />
      </div>
    </Card>
  );
}

function PlayRow({ play, game }: { play: Play; game: LiveGame }) {
  const scoring = play.kind === "shot" && play.points > 0;
  return (
    <li className="live-play" data-scoring={scoring || undefined}>
      <span className="live-play-time">{periodLabel(play.period)} {formatClock(play.clock)}</span>
      <span className="live-play-text">{play.description}</span>
      <span className="live-play-score">
        {scoring ? <Chip tone="gold" title={`${play.team === null ? "" : game[play.team].abbreviation} scores`}>+{play.points}</Chip> : null}
        {play.scoreAfter ? `${play.scoreAfter.away}–${play.scoreAfter.home}` : null}
      </span>
    </li>
  );
}

function PlayFeed({ game, detail }: { game: LiveGame; detail: GameResponse | null }) {
  const [all, setAll] = useState(false);
  const plays = detail?.game.id === game.id ? [...detail.plays].reverse() : null;
  const shown = plays && !all ? plays.slice(0, feedStart) : plays;
  return (
    <Card title="Plays" meta="Newest first">
      {plays === null ? <p className="live-empty">Loading plays…</p> : null}
      {plays?.length === 0 ? <p className="live-empty">No plays yet.</p> : null}
      {shown && shown.length > 0 ? (
        <ol className="live-plays" aria-label="Plays">
          {shown.map((play) => <PlayRow key={play.id} play={play} game={game} />)}
        </ol>
      ) : null}
      {plays && shown && plays.length > shown.length ? (
        <button type="button" className="live-more" onClick={() => setAll(true)}>
          Show all {plays.length} plays
        </button>
      ) : null}
    </Card>
  );
}

function GameRecap({ title, game }: { title: string; game: GameSummary | null }) {
  const lakersSide = game ? sides.find((side) => isLakers(game[side])) : undefined;
  const other = lakersSide === "home" ? "away" : "home";
  const result = game?.score && lakersSide && game.status === "final"
    ? game.score[lakersSide] > game.score[other] ? "W" : "L" : null;
  return (
    <Card title={title}>
      <div role="region" aria-label={title} className="live-recap">
        {game === null ? <p className="live-empty">Not on the schedule yet.</p> : (
          <>
            <span className="live-sub">{formatDay(game.startsAt)} · {formatTime(game.startsAt)}</span>
            <span className="live-when">{game.away.abbreviation} @ {game.home.abbreviation}</span>
            {game.score ? (
              <div className="live-board">
                <TeamScore game={game} side="away" />
                <div className="live-mid">
                  {result ? <Chip tone={result === "W" ? "good" : "bad"}>{result}</Chip> : statusChip(game.status)}
                </div>
                <TeamScore game={game} side="home" />
              </div>
            ) : (
              <span className="live-sub">{game.status === "scheduled" ? "Tip-off" : game.status} at {formatTime(game.startsAt)}</span>
            )}
          </>
        )}
      </div>
    </Card>
  );
}

function NoGame({ live, stale }: { live: LiveResponse; stale: boolean }) {
  return (
    <>
      <Card dither>
        <h1 className="live-off-title">No game on</h1>
        <p className="live-sub">Here is the last result and the next game.</p>
      </Card>
      <div className="live-off">
        <GameRecap title="Last game" game={live.lastGame} />
        <GameRecap title="Next game" game={live.nextGame} />
      </div>
      <Updated data={live} stale={stale} />
    </>
  );
}

export interface LiveScreenProps {
  /** The panels under the score; defaults to the registry in `panels.ts`. */
  panels?: readonly LivePanel[];
}

/** The Live tab: the score strip, big numbers, quarters, panels and the play feed. */
export function LiveScreen({ panels = livePanels }: LiveScreenProps) {
  const live = useLive();
  const gameId = live.data?.game?.id ?? null;
  const detail = useGame(gameId);
  const data = live.data;

  if (!data) {
    return (
      <div className="live">
        <Card>
          <p className="live-empty">
            {live.error ? `Couldn't load the game: ${live.error.message}. Retrying.` : "Loading the game…"}
          </p>
        </Card>
      </div>
    );
  }

  const stale = live.error !== null;
  const game = data.game;
  const settled = game === null || detail.data?.game.id === game.id || detail.error !== null;
  return (
    <div className="live" data-testid={settled ? "live-ready" : undefined}>
      {game === null ? <NoGame live={data} stale={stale} /> : (
        <>
          <ScoreStrip game={game} />
          <Scoreboard live={{ ...data, game }} stale={stale} />
          <SourceNote game={game} />
          <div className="live-cols">
            <div className="live-col">
              {panels.map(({ id, Panel }) => <Panel key={id} live={data} game={detail.data} />)}
            </div>
            <div className="live-col">
              <PlayFeed key={game.id} game={game} detail={detail.data} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
