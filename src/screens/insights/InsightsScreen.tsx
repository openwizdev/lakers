import { useState } from "react";
import type { ChartSpec } from "../../contract/chart";
import { Chart } from "../../charts";
import { usePlayerLog, useSeason } from "../../data/client";
import { BigNumber, Card, Chip, Tabs } from "../../design";
import { ordinal, playerInsights, recentWindow, teamInsights, type Insight, type InsightGame } from "../../model/insights";
import "./insights.css";

/** The hit-rate thresholds the picker offers, in points. */
export const thresholds = [10, 15, 20, 25, 30] as const;
const defaultThreshold = 20;
const chartGames = 10;

function NotAdvice() {
  return <Chip tone="gold" title="These are trends from past games, not advice">Not advice</Chip>;
}

/** "11-04" becomes "11/4", so ten bars' labels fit a phone. Month labels pass through. */
const shortLabel = (label: string) => label.replace(/^(\d{2})-(\d{2})$/, (_, m: string, d: string) => `${Number(m)}/${Number(d)}`);
const one = (value: number) => (Math.round(value * 10) / 10).toFixed(1);
const signed = (value: number) => `${value > 0 ? "+" : value < 0 ? "−" : ""}${one(Math.abs(value))}`;
const tone = (change: number, shown: string) => (Number(shown.replace("−", "-")) === 0 ? "level" : change > 0 ? "good" : "bad");

function lineSpec(title: string, series: string, unit: string, games: readonly InsightGame[],
  reference?: { value: number; label: string }, kind: ChartSpec["kind"] = "line"): ChartSpec {
  return {
    kind,
    title,
    axes: { x: { label: "Game" }, y: { label: title, unit } },
    series: [{ column: 1, label: series }],
    table: { columns: ["Game", series], rows: games.slice(-chartGames).map((g) => [shortLabel(g.label), g.value] as const) },
    referenceLines: reference ? [reference] : [],
    markPeak: kind === "line",
  };
}

interface Headline {
  value: string;
  label: string;
  change?: { text: string; tone: string };
  chart?: ChartSpec;
}

function headline(insight: Insight): Headline | null {
  if (insight.status !== "trend") return null;
  switch (insight.kind) {
    case "recent-form":
    case "usage":
    case "minutes": {
      const unit = insight.kind === "usage" ? "%" : "";
      const text = signed(insight.change);
      const level = tone(insight.change, text) === "level";
      const change = {
        text: `${level ? "level with" : `${text}${unit} vs`} ${one(insight.season)}${unit} season`,
        tone: tone(insight.change, text),
      };
      const label = `last ${recentWindow} games`;
      if (insight.kind === "minutes") return { value: one(insight.recent), label, change };
      const chart = insight.kind === "usage"
        ? lineSpec("Usage by game", "Usage", "%", insight.games)
        : lineSpec("Points by game", "Points", "points", insight.games, { value: insight.season, label: "Season" });
      return { value: `${one(insight.recent)}${unit}`, label, change, chart };
    }
    case "hit-rate":
      return {
        value: `${Math.round(insight.rate)}%`,
        label: `${insight.hits} of ${insight.games.length} games`,
        chart: lineSpec("Points by game", "Points", "points", insight.games, { value: insight.threshold, label: String(insight.threshold) }, "bar"),
      };
    case "team-pace": {
      const [before, last] = insight.games.slice(-2);
      const text = signed(insight.change);
      return {
        value: one(insight.latest),
        label: last?.label ?? "",
        change: { text: `${text} vs ${before?.label ?? ""}`, tone: tone(insight.change, text) },
        chart: { ...lineSpec("Pace by month", "Pace", "", insight.games), axes: { x: { label: "Month" }, y: { label: "Pace" } } },
      };
    }
    case "team-defense": {
      const last = insight.games[insight.games.length - 1];
      const moved = insight.change === 0 ? "level" : `${insight.change > 0 ? "up" : "down"} ${Math.abs(insight.change)}`;
      return {
        value: ordinal(insight.latest),
        label: last?.label ?? "",
        change: { text: `${moved} from ${ordinal(insight.previous)}`, tone: insight.change === 0 ? "level" : insight.change > 0 ? "good" : "bad" },
      };
    }
  }
}

function InsightCard({ insight }: { insight: Insight }) {
  const head = headline(insight);
  if (insight.status === "unavailable") {
    return (
      <Card title={insight.title} meta={<NotAdvice />}>
        <p className="insight-short">Not available yet</p>
        <p className="insight-sentence">{insight.sentence}</p>
      </Card>
    );
  }
  if (!head) {
    const unit = insight.kind === "team-pace" || insight.kind === "team-defense" ? "months" : "games";
    return (
      <Card title={insight.title} meta={<NotAdvice />}>
        <p className="insight-short">Not enough games yet</p>
        <p className="insight-sentence">
          This trend needs {insight.status === "short" ? insight.needed : 0} {unit} with stats; {insight.games.length} so far.
        </p>
      </Card>
    );
  }
  return (
    <Card title={insight.title} meta={<NotAdvice />} dither={Boolean(head.chart)}>
      <div className="insight-lead">
        <BigNumber value={head.value} label={head.label} tone="gold" />
        {head.change ? <span className="insight-change" data-tone={head.change.tone}>{head.change.text}</span> : null}
      </div>
      {head.chart ? <Chart spec={head.chart} /> : null}
      <p className="insight-sentence">{insight.sentence}</p>
    </Card>
  );
}

/** One card per insight, each labelled not advice. */
export function InsightCards({ insights }: { insights: readonly Insight[] }) {
  return (
    <div className="insights-grid">
      {insights.map((insight) => <InsightCard key={insight.kind} insight={insight} />)}
    </div>
  );
}

/**
 * The team's cards. With no monthly numbers at all (the live season API has none yet), one card
 * says so, instead of two cards that read as a short sample.
 */
function TeamCards({ insights }: { insights: readonly Insight[] }) {
  if (insights.every((insight) => insight.status === "unavailable")) {
    return (
      <Card title="Team trends" meta={<NotAdvice />}>
        <p className="insight-short">Team trends are not available yet</p>
        <p className="insight-sentence">Pace and defense by month will show here once the season data has them.</p>
      </Card>
    );
  }
  return <InsightCards insights={insights} />;
}

function PlayerCards({ id, threshold }: { id: string; threshold: number }) {
  const log = usePlayerLog(id);
  if (log.data) return <InsightCards insights={playerInsights(log.data, threshold)} />;
  return <p className="insights-note">{log.error ? `Could not load this player's games: ${log.error.message}` : "Loading games…"}</p>;
}

function ThresholdPicker({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return (
    <fieldset className="insights-thresholds">
      <legend>Hit-rate threshold</legend>
      {thresholds.map((t) => (
        <label key={t} className="insights-threshold">
          <input type="radio" name="insights-threshold" value={t} checked={t === value} onChange={() => onChange(t)} />
          <span>{t}</span>
        </label>
      ))}
      <span className="insights-unit">points</span>
    </fieldset>
  );
}

/**
 * The Insights tab: trend cards per player and for the team, from past games.
 * Every card says *Not advice*, and nothing on the screen links out.
 */
export function InsightsScreen() {
  const season = useSeason();
  const [threshold, setThreshold] = useState<number>(defaultThreshold);
  const roster = season.data?.roster ?? [];
  return (
    <div className="insights">
      <Card>
        <div className="insights-lead">
          <h1 className="insights-title">Insights</h1>
          <NotAdvice />
        </div>
        <p className="insight-sentence">
          Trends from past games for fantasy and betting-minded fans. These are numbers, not advice, and nothing here links out.
        </p>
        <ThresholdPicker value={threshold} onChange={setThreshold} />
      </Card>
      {season.data ? (
        <>
          {roster.length ? (
            <Tabs
              label="Players"
              tabs={roster.map((player) => ({
                id: player.id,
                label: player.name,
                panel: <PlayerCards id={player.id} threshold={threshold} />,
              }))}
            />
          ) : (
            <Card title="Players" meta={<NotAdvice />}>
              <p className="insight-sentence">No players on the roster yet.</p>
            </Card>
          )}
          <TeamCards insights={teamInsights(season.data)} />
        </>
      ) : (
        <p className="insights-note">{season.error ? `Could not load the season: ${season.error.message}` : "Loading insights…"}</p>
      )}
    </div>
  );
}
