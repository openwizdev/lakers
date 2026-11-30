// Offline fit from NBA CDN play-by-play. See src/model/winprob/README.md.
import { createReadStream } from "node:fs";
import { writeFile } from "node:fs/promises";
import { basename } from "node:path";
import { createInterface } from "node:readline";
import process from "node:process";
import { URL } from "node:url";
import { logistic, winFeatures } from "../src/model/winprob/features.ts";

const fields = ["gameId", "timeActual", "orderNumber", "period", "clock",
  "scoreHome", "scoreAway", "teamId", "possession", "actionType", "subType"];

async function readGames(path) {
  const games = new Map();
  let columns;
  for await (const line of createInterface({ input: createReadStream(path), crlfDelay: Infinity })) {
    if (!columns) {
      const headers = line.split(",");
      columns = fields.map((field) => headers.indexOf(field));
      if (columns.includes(-1)) throw new Error("Expected NBA CDN archive columns");
      continue;
    }
    const cells = line.match(/(?:^|,)(?:"(?:[^"]|"")*"|[^,]*)/g);
    if (!cells || cells.length <= Math.max(...columns)) continue;
    const [id, date, order, period, clock, home, away, team, possession, action, subtype] =
      columns.map((column) => cells[column].replace(/^,/, ""));
    const match = /^PT(\d+)M([\d.]+)S$/.exec(clock);
    if (!id || !match || home === "" || away === "") continue;
    const seconds = Number(match[1]) * 60 + Number(match[2]);
    const row = { date, order: Number(order), period: Number(period), seconds,
      home: Number(home), away: Number(away), team, possession, action, subtype };
    if (!games.has(id)) games.set(id, []);
    games.get(id).push(row);
  }
  return [...games.values()].map((rows) => rows.sort((a, b) => a.order - b.order))
    .sort((a, b) => a[0].date.localeCompare(b[0].date));
}

function makeSamples(games) {
  const ratings = new Map();
  const samples = [];
  let accepted = 0;
  for (const rows of games) {
    const last = rows.at(-1);
    if (last.period < 4 || last.seconds !== 0 || last.home === last.away ||
        last.action !== "game" || last.subtype !== "end") continue;
    const teams = {};
    let previous = { home: 0, away: 0 };
    for (const row of rows) {
      if (row.team && row.home > previous.home && row.away === previous.away) teams.home ??= row.team;
      if (row.team && row.away > previous.away && row.home === previous.home) teams.away ??= row.team;
      previous = row;
    }
    if (!teams.home || !teams.away || teams.home === teams.away) continue;

    // Running points per 100 inferred possessions, shrunk toward league average.
    const rating = (id) => ratings.get(id) ?? { margin: 0, possessions: 1000 };
    const homeRating = rating(teams.home);
    const awayRating = rating(teams.away);
    const netRating = 100 * (homeRating.margin / homeRating.possessions - awayRating.margin / awayRating.possessions);
    const won = Number(last.home > last.away);
    const snapshots = new Map();
    let previousPossession;
    let switches = 0;
    for (const row of rows) {
      const possession = row.possession === teams.home ? "home" : row.possession === teams.away ? "away" : null;
      if (possession && possession !== previousPossession) {
        if (previousPossession) switches++;
        previousPossession = possession;
      }
      const secondsLeft = row.seconds + Math.max(0, 4 - row.period) * 720;
      if (secondsLeft <= 0 && row.period >= 4) continue;
      const bucket = [row.period, Math.floor(secondsLeft / 15)].join(":");
      if (!snapshots.has(bucket)) {
        snapshots.set(bucket, winFeatures({ margin: row.home - row.away, secondsLeft, netRating, possession }));
      }
    }
    if (switches < 100 || snapshots.size < 100) continue;
    for (const features of snapshots.values()) samples.push({ features, won });
    for (const side of ["home", "away"]) {
      const other = side === "home" ? "away" : "home";
      const current = rating(teams[side]);
      ratings.set(teams[side], {
        margin: current.margin + last[side] - last[other], possessions: current.possessions + switches / 2,
      });
    }
    accepted++;
  }
  return { accepted, samples };
}

const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);

function fit(samples) {
  const weights = [0, 0, 0, 0];
  // Coordinatewise Newton steps minimize binary log loss with L2 regularization.
  for (let round = 0; round < 24; round++) {
    for (let i = 0; i < weights.length; i++) {
      let gradient = -weights[i];
      let curvature = 1;
      for (const { features, won } of samples) {
        const prediction = logistic(dot(weights, features));
        gradient += (won - prediction) * features[i];
        curvature += prediction * (1 - prediction) * features[i] ** 2;
      }
      weights[i] += gradient / curvature;
    }
  }
  return weights.map((value) => Number(value.toFixed(8)));
}

const paths = process.argv.slice(2);
if (paths.length < 2) throw new Error("Usage: node scripts/fit-winprob.mjs TRAIN.csv [TRAIN.csv ...] HOLDOUT.csv");
const training = [];
let holdout;
for (const path of paths) {
  const { accepted, samples } = makeSamples(await readGames(path));
  if (accepted === 0) throw new Error("No complete games found");
  process.stdout.write(`${basename(path)}: ${accepted} games, ${samples.length} states\n`);
  if (path === paths.at(-1)) holdout = samples;
  else for (const sample of samples) training.push(sample);
}
const [margin, possession, homeCourt, netRating] = fit(training);
const weights = [margin, possession, homeCourt, netRating];
const brier = holdout.reduce((sum, { features, won }) => sum + (logistic(dot(weights, features)) - won) ** 2, 0) / holdout.length;
await writeFile(new URL("../src/model/winprob/coefficients.json", import.meta.url),
  JSON.stringify({ margin, possession, homeCourt, netRating }, null, 2) + "\n");
process.stdout.write(`Holdout Brier score: ${brier.toFixed(4)}\n`);
