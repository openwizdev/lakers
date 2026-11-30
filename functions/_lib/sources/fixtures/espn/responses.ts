const lakers = { id: "13", displayName: "Los Angeles Lakers", abbreviation: "LAL" };
const opponent = { id: "99", displayName: "Synthetic City", abbreviation: "SYN" };
const athlete = { id: "42", displayName: "Casey Example" };
const date = "2026-11-14T03:00:00Z";
const competitors = [
  { homeAway: "home", team: lakers, score: "70", linescores: [{ value: 25 }] },
  { homeAway: "away", team: opponent, score: "69", linescores: [{ value: 23 }] },
];
const competition = { date, competitors, status: { type: { state: "in" }, period: 3, displayClock: "5:51" } };
const event = { id: "101", date, competitions: [competition] };

export const espnResponses = {
  scoreboard: { events: [event] },
  summary: {
    header: { id: "101", competitions: [competition] },
    boxscore: { players: [{ team: lakers, statistics: [{ names: ["MIN", "PTS", "3PT"],
      athletes: [{ athlete, starter: true, stats: ["0", "0", "0-0"] }] }] }] },
    plays: [{ id: "1", period: { number: 3 }, text: "Example made three", clock: { displayValue: "5:51" },
      homeScore: 70, awayScore: 69, shootingPlay: true, scoreValue: 3, team: lakers, participants: [{ athlete }] }],
  },
  schedule: { team: { ...lakers, recordSummary: "8-4" }, events: [event] },
  standings: { children: [{ name: "Western Conference", standings: { entries: [{ team: lakers,
    stats: [{ name: "wins", value: 8 }, { name: "losses", value: 4 }, { name: "playoffSeed", value: 2 }] }] } }] },
  roster: { athletes: [athlete] },
  gamelog: { athlete, labels: ["PTS", "MIN"], events: { 101: {
    id: "101", gameDate: date, opponent, atVs: "vs",
  } }, seasonTypes: [{ categories: [{ events: [{ eventId: "101", stats: ["0", "34"] }] }] }] },
  injuries: { injuries: [{ id: "13", displayName: lakers.displayName, injuries: [{
    athlete, status: "Day-To-Day", date, shortComment: "Synthetic injury",
  }] }] },
};

const finalStatus = { type: { state: "post", completed: true } };
const finalTeam = { ...lakers, recordSummary: "8-5" };

export const espnFinalResponses = {
  scoreboard: { events: [] },
  schedule: {
    team: finalTeam,
    events: [{ ...event, competitions: [{ date, status: finalStatus, competitors: [
      { homeAway: "home", team: lakers, score: { value: 95.0, displayValue: "94" } },
      { homeAway: "away", team: opponent, score: { displayValue: "103" } },
    ] }] }],
  },
  summary: {
    header: { id: event.id, competitions: [{ date, status: finalStatus, competitors: [
      { homeAway: "home", team: lakers, score: 95, linescores: [
        { displayValue: "16" }, { displayValue: "0" }, { displayValue: "37" }, { displayValue: "42" },
      ] },
      { homeAway: "away", team: opponent, score: "103", linescores: [
        { displayValue: "28" }, { displayValue: "25" }, { displayValue: "25" }, { displayValue: "25" },
      ] },
    ] }] },
  },
};
