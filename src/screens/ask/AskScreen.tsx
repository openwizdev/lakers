import { useState, type FormEvent } from "react";
import { Chart } from "../../charts";
import { formatValue } from "../../charts/scale";
import type { ChartSpec } from "../../contract/chart";
import type { SeasonResponse } from "../../contract/routes";
import type { Freshness } from "../../contract/types";
import { usePlayerLog, useSeason } from "../../data/client";
import { BigNumber, Card } from "../../design";
import { exampleQuestions, parseQuestion, type AskResult } from "../../model/ask";
import { playerRows, teamRows } from "../../model/ask/answer";
import "./ask.css";

type ChartAnswer = Extract<AskResult, { kind: "chart" }>;
const updatedTime = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
  hourCycle: "h23", timeZone: "UTC",
});

function SourceNote({ updatedAt, sources }: Freshness) {
  const date = new Date(updatedAt);
  const updated = Number.isFinite(date.getTime()) ? `Updated ${updatedTime.format(date)} UTC` : "Update time unavailable";
  return (
    <p className="ask-source">
      <time dateTime={updatedAt}>{updated}</time>
      {sources.kind === "compared" && sources.disagreements.length > 0
        ? ` · Sources disagree. Showing ${sources.selected.name}.`
        : null}
    </p>
  );
}

function AnswerChart({ spec, rows, data }: {
  spec: ChartSpec;
  rows: ChartSpec["table"]["rows"];
  data: Freshness;
}) {
  const values = rows.flatMap(([, number]) => number == null ? [] : [number]);
  const peak = values.reduce<number | null>((highest, number) =>
    highest === null ? number : Math.max(highest, number), null);
  return (
    <Card layer="raised" title={spec.title}>
      {peak === null ? <p>No matching stats are available.</p> : (
        <div className="ask-result">
          <BigNumber tone="gold" value={formatValue(peak, spec.axes.y.unit)}
            label={spec.axes.y.unit === "%" ? "Peak 3PT%" : `Peak ${spec.axes.y.label.toLowerCase()}`} />
          <Chart spec={{ ...spec, table: { ...spec.table, rows } }} />
        </div>
      )}
      <SourceNote {...data} />
    </Card>
  );
}

function Answer({ answer, season }: { answer: ChartAnswer; season: SeasonResponse }) {
  const { request, spec } = answer;
  const log = usePlayerLog(request.kind === "player" ? request.playerId : null);
  if (request.kind !== "player") {
    return <AnswerChart spec={spec} data={season} rows={teamRows(season, request)} />;
  }
  if (log.error) return <p>Couldn’t load player stats. Try again in a moment.</p>;
  if (!log.data) return <p>Loading player stats…</p>;
  return <AnswerChart spec={spec} data={log.data} rows={playerRows(log.data, request)} />;
}

function ExampleButtons({ questions, onAsk }: {
  questions: readonly string[];
  onAsk: (question: string) => void;
}) {
  return (
    <div className="ask-examples">
      {questions.map((question) => (
        <button key={question} type="button" onClick={() => onAsk(question)}>{question}</button>
      ))}
    </div>
  );
}

export function AskScreen() {
  const season = useSeason();
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<AskResult | null>(null);

  function ask(text: string) {
    if (!season.data || !text.trim()) return;
    setQuestion(text);
    setAnswer(parseQuestion(text, season.data.roster));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    ask(question);
  }

  return (
    <div className="ask-screen">
      <h1 id="ask-title">Ask the stats</h1>
      <Card dither>
        <form role="search" aria-labelledby="ask-title" onSubmit={submit}>
          <label htmlFor="ask-question">Your question</label>
          <div className="ask-field">
            <input id="ask-question" type="search" enterKeyHint="search" autoComplete="off"
              value={question} onChange={(event) => setQuestion(event.target.value)} />
            <button type="submit" disabled={!season.data || !question.trim()}>Ask</button>
          </div>
        </form>
        {season.data && <ExampleButtons questions={exampleQuestions(season.data.roster)} onAsk={ask} />}
      </Card>
      <div aria-live="polite" className="ask-answer">
        {season.error && <p>Couldn’t load season data. Try again in a moment.</p>}
        {season.loading && <p>Loading season data…</p>}
        {answer?.kind === "refusal" && (
          <Card>
            <p>We couldn’t answer that question. Try one of these.</p>
            <ExampleButtons questions={answer.examples} onAsk={ask} />
          </Card>
        )}
        {answer?.kind === "chart" && season.data && <Answer answer={answer} season={season.data} />}
      </div>
    </div>
  );
}
