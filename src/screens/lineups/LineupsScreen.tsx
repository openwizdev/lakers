import { useMemo } from "react";
import { Chart } from "../../charts";
import type { ChartSpec } from "../../contract/chart";
import type { GameResponse } from "../../contract/routes";
import type { Side } from "../../contract/types";
import { useGame, useLive } from "../../data/client";
import { BigNumber, Card, Chip, Tabs } from "../../design";
import type { Disagreement } from "../../contract/source";
import { closers, gameStints, signed, summarize, type Lineup, type Reconstruction } from "../../model/lineups";
import "./lineups.css";

/** The Lakers' side in this game; home when neither team is the Lakers. */
function lakersSide(game: GameResponse): Side {
  return game.game.away.abbreviation === "LAL" ? "away" : "home";
}

/** Player id to the name people know them by: the last name. */
function surnames(game: GameResponse): Map<string, string> {
  const names = new Map<string, string>();
  const add = (id: string, name: string) => names.set(id, name.split(" ").slice(1).join(" ") || name);
  for (const row of [...(game.boxScore?.home ?? []), ...(game.boxScore?.away ?? [])]) add(row.player.id, row.player.name);
  for (const play of game.plays) {
    if (play.player) add(play.player.id, play.player.name);
    if (play.kind === "substitution" && play.playerOut) add(play.playerOut.id, play.playerOut.name);
  }
  return names;
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, "0")}`;
const tone = (value: number | null) => (value === null || value === 0 ? undefined : value > 0 ? "good" : "bad");

interface Row {
  tag: string;
  five: string;
  lineup: Lineup;
}

function Stat({ value, label, sign }: { value: string; label: string; sign?: number | null }) {
  return (
    <span className="lineups-stat">
      <b data-tone={tone(sign ?? null)}>{value}</b>
      <span>{label}</span>
    </span>
  );
}

function LineupList({ rows }: { rows: readonly Row[] }) {
  return (
    <ol className="lineups-rows" aria-label="Lineups">
      {rows.map(({ tag, five, lineup }) => (
        <li key={tag} className="lineups-row">
          <span className="lineups-tag">{tag}</span>
          <div>
            <p className="lineups-five">{five}</p>
            <div className="lineups-stats">
              <Stat value={clock(lineup.seconds)} label="Minutes" />
              <Stat value={signed(lineup.plusMinus, 0)} label="Plus-minus" sign={lineup.plusMinus} />
              <Stat value={lineup.netRating === null ? "—" : signed(lineup.netRating)} label="Net rating" sign={lineup.netRating} />
              {lineup.smallSample ? <Chip title="Under 5 minutes together">Small sample</Chip> : null}
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}

const unavailable: Record<NonNullable<Reconstruction["problem"]>, string> = {
  "no-starters": "No lineup data for this game yet: it needs the starting five.",
  "no-plays": "No lineup data for this game yet: its play-by-play isn't available.",
  "unpaired-substitution": "Lineups unavailable: a substitution in the feed couldn't be matched, so minutes and points can't be credited safely.",
};

const fieldNames: Record<Disagreement["field"], string> = {
  "score.home": "home score",
  "score.away": "away score",
  period: "period",
  clock: "clock",
  finalResult: "final result",
};

/** Says so when the two sources disagree, and which one the screen shows. */
function Disagreement({ game }: { game: GameResponse }) {
  const sources = [game.sources, game.game.sources].find((s) => s.kind === "compared" && s.disagreements.length > 0);
  if (sources?.kind !== "compared") return null;
  const fields = [...new Set(sources.disagreements.map((d) => fieldNames[d.field]))].join(", ");
  return (
    <p className="lineups-sub lineups-warning">
      Sources disagree on {fields}. Showing {sources.selected.name}; minutes and ratings may shift.
    </p>
  );
}

/** The Lineup lab for one game: who should close, the lineups in two sorts, and their plus-minus. */
export function LineupsView({ game }: { game: GameResponse }) {
  const { rows, pick, problem } = useMemo(() => {
    const names = surnames(game);
    const { stints, problem } = gameStints(game, lakersSide(game));
    const lineups = summarize(stints);
    const byMinutes = [...lineups].sort((a, b) => b.seconds - a.seconds);
    const rows: Row[] = byMinutes.map((lineup, i) => ({
      tag: `L${i + 1}`,
      five: lineup.playerIds.map((id) => names.get(id) ?? id).join(" · "),
      lineup,
    }));
    return { rows, pick: closers(lineups)[0] ?? null, problem };
  }, [game]);

  const { home, away, status } = game.game;
  const heading = (
    <div className="lineups-head">
      <h1 className="lineups-title">Lineup lab</h1>
      <p className="lineups-sub">
        {home.abbreviation} vs {away.abbreviation} · {status === "final" ? "Final" : status === "live" ? "Live" : "Not started"}
        {" · "}Updated {new Date(game.updatedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
      </p>
      <Disagreement game={game} />
    </div>
  );

  if (rows.length === 0 || !pick) {
    return (
      <div className="lineups">
        {heading}
        <Card title="Lineups">
          <p className="lineups-empty">{unavailable[problem ?? "no-starters"]}</p>
        </Card>
      </div>
    );
  }

  const byNet = [...rows].sort((a, b) =>
    Number(a.lineup.netRating === null) - Number(b.lineup.netRating === null)
    || (b.lineup.netRating ?? 0) - (a.lineup.netRating ?? 0));
  const picked = rows.find((r) => r.lineup === pick.lineup)!;
  const plusMinus: ChartSpec = {
    kind: "bar",
    title: "Plus-minus by lineup",
    axes: { x: { label: "Lineup" }, y: { label: "Plus-minus" } },
    series: [{ column: 1, label: "Plus-minus" }],
    table: { columns: ["Lineup", "Plus-minus"], rows: rows.map((r) => [r.tag, r.lineup.plusMinus] as const) },
  };

  return (
    <div className="lineups">
      {heading}
      <div className="lineups-wide">
        <Card title="Who should close" meta={<Chip tone={pick.lineup.smallSample ? "neutral" : "gold"}>
          {pick.lineup.smallSample ? "Small sample" : "Pick"}</Chip>} dither>
          <div className="lineups-pick">
            {pick.lineup.netRating === null
              ? <BigNumber tone="gold" value={signed(pick.lineup.plusMinus, 0)} label="Plus-minus" />
              : <BigNumber tone="gold" value={signed(pick.lineup.netRating)} label="Net rating" />}
            <div>
              <p className="lineups-five">{picked.five}</p>
              <p className="lineups-reason">{pick.reason}</p>
            </div>
          </div>
        </Card>
      </div>
      <Card title="Lineups" meta={`${rows.length} ${rows.length === 1 ? "lineup" : "lineups"}`}>
        <Tabs
          label="Sort lineups"
          tabs={[
            { id: "minutes", label: "By minutes", panel: <LineupList rows={rows} /> },
            { id: "net", label: "By net rating", panel: <LineupList rows={byNet} /> },
          ]}
        />
      </Card>
      <Card>
        <Chart spec={plusMinus} />
      </Card>
    </div>
  );
}

/** The Lineups tab: the live game's lineups, or the last game's when none is on. */
export function LineupsScreen() {
  const live = useLive();
  const id = live.data ? (live.data.game?.id ?? live.data.lastGame?.id ?? null) : null;
  const game = useGame(id);
  const error = live.error ?? game.error;

  if (game.data) return <LineupsView game={game.data} />;
  return (
    <div className="lineups">
      <div className="lineups-head">
        <h1 className="lineups-title">Lineup lab</h1>
      </div>
      <Card title="Lineups">
        <p className="lineups-empty">
          {error ? `Couldn't load lineups: ${error.message}.` : live.data && id === null ? "No game to show yet." : "Loading lineups…"}
        </p>
      </Card>
    </div>
  );
}
