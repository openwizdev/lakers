import type { ChartSpec } from "../../contract/chart";
import type { Player, Side } from "../../contract/types";

export const stats = {
  points: { label: "Points", aliases: /^(points?|pts)(?= |$)/ },
  rebounds: { label: "Rebounds", aliases: /^(rebounds?|reb)(?= |$)/ },
  assists: { label: "Assists", aliases: /^(assists?|ast)(?= |$)/ },
  minutes: { label: "Minutes", aliases: /^(minutes?|min)(?= |$)/ },
  plusMinus: { label: "Plus-minus", aliases: /^(plus[- ]minus|\+\/-)(?= |$)/ },
  threePointers: {
    label: "3PT%",
    aliases: /^(3pt%|3[- ]point percentage|three[- ]point percentage|shot from three)(?= |$)/,
  },
};

export type Stat = keyof typeof stats;
type Span = { kind: "recent"; count: number } | { kind: "season" } | { kind: "monthly" };
type Range = { span: Span; side?: Side };
type TeamGameStat = "points" | "plusMinus";

export type AskRequest =
  | ({ kind: "player"; playerId: string; stat: Stat } & Range)
  | ({ kind: "team-games"; stat: TeamGameStat } & Range)
  | { kind: "team-monthly" };

export type AskResult =
  | { kind: "chart"; request: AskRequest; spec: ChartSpec }
  | { kind: "refusal"; examples: readonly string[] };

function normalize(text: string) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[’‘]/g, "'").replace(/[‐‑–−]/g, "-").trim().replace(/\s+/g, " ");
}

function surname(name: string) {
  return normalize(name).replace(/ (?:jr\.?|sr\.?|ii|iii|iv)$/, "").split(" ").at(-1);
}

function findPlayer(name: string, roster: readonly Player[]) {
  const full = roster.filter((player) => normalize(player.name) === name);
  const matches = full.length ? full : roster.filter((player) =>
    surname(player.name) === name || normalize(player.name).split(" ")[0] === name,
  );
  return matches.length === 1 ? matches[0] : undefined;
}

export function exampleQuestions(roster: readonly Player[]): readonly string[] {
  const player = roster[0];
  if (!player) return ["Lakers points last 5 games", "Lakers plus-minus this season", "Lakers 3PT% by month"];
  const last = surname(player.name);
  const name = last && findPlayer(last, roster) === player
    ? player.name.split(" ").findLast((part) => normalize(part) === last) ?? player.name
    : player.name;
  return [`${name} points last 5 games`, `${name} assists this season`, "Lakers 3PT% by month"];
}

const statKeys: readonly Stat[] = ["points", "rebounds", "assists", "minutes", "plusMinus", "threePointers"];
const numberWords = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
  "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];
const splitPattern = /(?:at home|on the road|home|away)/;

function toSide(text: string | undefined): Side | undefined {
  if (!text) return undefined;
  return text.endsWith("home") ? "home" : "away";
}

function parseRange(text: string): Range | undefined {
  const leading = text.match(new RegExp(`^(${splitPattern.source})(?: |$)`));
  const trailing = leading ? null : text.match(new RegExp(`(?:^| )(${splitPattern.source})$`));
  const split = leading ?? trailing;
  const side = toSide(split?.[1]);
  const spanText = (leading ? text.slice(leading[0].length) : text.slice(0, trailing?.index ?? text.length))
    .trim().replace(/^in (?:the )?|^over (?:the )?|^the /, "");
  if (!spanText || spanText === "this season") return { span: { kind: "season" }, side };
  if (spanText === "by month") return { span: { kind: "monthly" }, side };

  const recent = spanText.match(/^last ([a-z]+|[1-9]\d*)(?: (home|away))? (game|games)$/);
  if (!recent?.[1] || (side && recent[2])) return undefined;
  const count = /^\d+$/.test(recent[1]) ? Number(recent[1]) : numberWords.indexOf(recent[1]) + 1;
  if (!Number.isSafeInteger(count) || count < 1 || (count === 1) !== (recent[3] === "game")) return undefined;
  return { span: { kind: "recent", count }, side: side ?? toSide(recent[2]) };
}

function chart(subject: string, stat: Stat, { span, side }: Range): ChartSpec {
  const monthly = span.kind === "monthly";
  const axis = monthly ? "Month" : "Game";
  const label = stats[stat].label;
  const time = span.kind === "recent" ? `Last ${span.count} ${span.count === 1 ? "game" : "games"}`
    : monthly ? "By month" : "This season";
  const split = side ? ` · ${side === "home" ? "Home" : "Away"}` : "";
  return {
    kind: monthly ? "bar" : "line",
    title: `${subject} · ${label} · ${time}${split}`,
    axes: { x: { label: axis }, y: stat === "threePointers" ? { label, unit: "%", domain: [0, 100] } : { label } },
    series: [{ column: 1, label }],
    table: { columns: [axis, label], rows: [] },
    markPeak: !monthly,
  };
}

const teamNames = new Set(["lakers", "the lakers", "la lakers", "los angeles lakers", "lal"]);

export function parseQuestion(question: string, roster: readonly Player[]): AskResult {
  const text = normalize(question).replace(/[?.!]+$/, "")
    .replace(/^(?:show me |how has |how many |what are )/, "");
  const words = text.split(" ");
  for (let length = 1; length < words.length; length++) {
    const subject = words.slice(0, length).join(" ").replace(/'s$/, "");
    const team = teamNames.has(subject);
    const player = team ? undefined : findPlayer(subject, roster);
    if (!team && !player) continue;

    const rest = words.slice(length).join(" ");
    for (const stat of statKeys) {
      const match = rest.match(stats[stat].aliases);
      if (!match) continue;
      const range = parseRange(rest.slice(match[0].length).trim());
      if (!range) continue;
      const spec = chart(player?.name ?? "Lakers", stat, range);
      if (player) return { kind: "chart", spec, request: { kind: "player", playerId: player.id, stat, ...range } };
      if (stat === "points" || stat === "plusMinus") {
        return { kind: "chart", spec, request: { kind: "team-games", stat, ...range } };
      }
      if (stat === "threePointers" && range.span.kind === "monthly" && !range.side) {
        return { kind: "chart", spec, request: { kind: "team-monthly" } };
      }
    }
  }
  return { kind: "refusal", examples: exampleQuestions(roster) };
}
