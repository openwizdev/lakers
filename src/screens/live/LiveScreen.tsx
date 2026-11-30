import { useState } from "react";
import type { GameResponse, LiveResponse } from "../../contract/routes";
import type { GameSummary, LiveGame, Play, Score, Side } from "../../contract/types";
import { useGame, useLive } from "../../data/client";
import { BigNumber, Card, Chip } from "../../design";
import { formatClock, formatDay, formatTime, isLakers, missing, periodLabel } from "./format";
import { DetailState, disagreementLines, Updated } from "./freshness";
import { livePanels, type LivePanel } from "./panels";
import "./live.css";

/** Plays shown before "Show all". */
const feedStart = 30;

const sides = ["away", "home"] as const;

const scoreText = (score: Score | null, side: Side) => score ? String(score[side]) : missing;
const statusChip = (status: GameSummary["status"]) => status === "live"
  ? <Chip tone="bad">LIVE</Chip>
  : <Chip tone={status === "final" ? "gold" : "neutral"}>{status.toUpperCase()}</Chip>;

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

function SourceNote({ game }: { game: LiveGame }) {
  const lines = disagreementLines(game.sources, game);
  if (lines.length === 0) return null;
  return (
    <div className="live-note" role="note">
      <strong>The sources disagree.</strong> Showing {game.sources.selected.name}.
      <ul>
        {lines.map((line) => <li key={line}>{line}</li>)}
      </ul>
    </div>
  );
}

function Scoreboard({ live, error }: { live: LiveResponse & { game: LiveGame }; error: Error | null }) {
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
        <Updated data={live} error={error} />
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

function PlayList({ game, plays }: { game: LiveGame; plays: readonly Play[] }) {
  const [all, setAll] = useState(false);
  if (plays.length === 0) return <p className="live-empty">No plays yet.</p>;
  const newest = [...plays].reverse();
  const shown = all ? newest : newest.slice(0, feedStart);
  return (
    <>
      <ol className="live-plays" aria-label="Plays">
        {shown.map((play) => <PlayRow key={play.id} play={play} game={game} />)}
      </ol>
      {newest.length > shown.length ? (
        <button type="button" className="live-more" onClick={() => setAll(true)}>
          Show all {newest.length} plays
        </button>
      ) : null}
    </>
  );
}

function PlayFeed({ live, game, detail, error }: {
  live: LiveResponse; game: LiveGame; detail: GameResponse | null; error: Error | null;
}) {
  return (
    <Card title="Plays" meta="Newest first">
      <DetailState live={live} game={detail} gameError={error} what="the plays">
        {(loaded) => <PlayList game={game} plays={loaded.plays} />}
      </DetailState>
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

function NoGame({ live, error }: { live: LiveResponse; error: Error | null }) {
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
      <Updated data={live} error={error} />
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

  const game = data.game;
  const settled = game === null || detail.data?.game.id === game.id || detail.error !== null;
  return (
    <div className="live" data-testid={settled ? "live-ready" : undefined}>
      {game === null ? <NoGame live={data} error={live.error} /> : (
        <>
          <ScoreStrip game={game} />
          <Scoreboard live={{ ...data, game }} error={live.error} />
          <SourceNote game={game} />
          <div className="live-cols">
            <div className="live-col">
              {panels.map(({ id, Panel }) => <Panel key={id} live={data} game={detail.data} gameError={detail.error} />)}
            </div>
            <div className="live-col">
              <PlayFeed key={game.id} live={data} game={game} detail={detail.data} error={detail.error} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
