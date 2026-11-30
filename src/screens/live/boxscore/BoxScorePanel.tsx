import type { BoxScoreRow, PlayerStats, ShootingLine, Team } from "../../../contract/types";
import { Card, Chip, Tabs, type ChipTone } from "../../../design";
import { isLakers, missing } from "../format";
import { DetailState } from "../freshness";
import type { LivePanelProps } from "../panels";
import { gameScore } from "./gameScore";
import "./boxscore.css";

const counts = [
  ["MIN", "minutes"], ["PTS", "points"], ["REB", "rebounds"], ["AST", "assists"],
  ["STL", "steals"], ["BLK", "blocks"], ["TO", "turnovers"],
] as const satisfies readonly (readonly [string, keyof PlayerStats])[];
const splits = [
  ["FG", "fieldGoals"], ["3PT", "threePointers"], ["FT", "freeThrows"],
] as const satisfies readonly (readonly [string, keyof PlayerStats])[];

const split = (line: ShootingLine | undefined) => line ? `${line.made}-${line.attempted}` : missing;

function tone(score: number): ChipTone {
  if (score >= 15) return "gold";
  if (score >= 10) return "purple";
  return score < 0 ? "bad" : "neutral";
}

function ScoreChip({ stats }: { stats: PlayerStats }) {
  const score = gameScore(stats);
  if (score === null) return <Chip title="No game score">{missing}</Chip>;
  const text = score.toFixed(1);
  return <Chip tone={tone(score)} title={`Game score ${text}`}>{text}</Chip>;
}

function TeamTable({ team, rows }: { team: Team; rows: BoxScoreRow[] }) {
  if (rows.length === 0) return <p className="live-empty">No players reported for {team.abbreviation} yet.</p>;
  return (
    <div className="box-scroll">
      <table className="box-table" aria-label="Box score">
        <thead>
          <tr>
            <th scope="col" className="box-player">Player</th>
            <th scope="col"><abbr title="Game score">GmSc</abbr></th>
            {[...counts, ...splits].map(([label]) => <th scope="col" key={label}>{label}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ player, starter, stats }) => (
            <tr key={player.id} className={starter === false ? "box-bench" : undefined}>
              <th scope="row" className="box-player">
                <span className="box-player-in">
                  <span className="box-name" title={player.name}>{player.name}</span>
                </span>
              </th>
              <td><ScoreChip stats={stats} /></td>
              {counts.map(([label, key]) => (
                <td key={label} className={key === "points" ? "box-pts" : undefined}>{stats[key] ?? missing}</td>
              ))}
              {splits.map(([label, key]) => <td key={label}>{split(stats[key])}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The slide-up box score: a Lakers or opponent toggle and a row per player with a game-score chip. */
export function BoxScorePanel({ live, game, gameError }: LivePanelProps) {
  const current = live.game;
  if (!current) return null;
  const sides = (["home", "away"] as const)
    .map((side) => ({ side, team: current[side] }))
    .sort((a, b) => Number(isLakers(b.team)) - Number(isLakers(a.team)));
  return (
    <div className="box">
      <Card title="Box score" layer="raised">
        <DetailState live={live} game={game} gameError={gameError} what="the box score">
          {({ boxScore: box }) => box ? (
            <>
              <Tabs
                label="Team"
                tabs={sides.map(({ side, team }) => ({
                  id: side,
                  label: team.abbreviation,
                  panel: <TeamTable team={team} rows={box[side]} />,
                }))}
              />
              <p className="box-key">GmSc: a simple game score from the counting stats. {missing} means not reported.</p>
            </>
          ) : <p className="live-empty">No box score yet.</p>}
        </DetailState>
      </Card>
    </div>
  );
}
