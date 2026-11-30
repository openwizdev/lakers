const homeTeam = { teamId: 333, teamName: "Lakers", teamCity: "Los Angeles", teamTricode: "LAL",
  score: 72, periods: [{ period: 1, score: 25 }] };
const awayTeam = { teamId: 444, teamName: "Synthetic City", teamTricode: "SYN", score: 69,
  periods: [{ period: 1, score: 23 }] };
const game = {
  gameId: "0020012345", gameTimeUTC: "2026-11-14T03:00:00Z", gameStatus: 2, period: 3,
  gameClock: "PT05M50.00S", homeTeam, awayTeam,
};

export const nbaResponses = {
  scoreboard: { scoreboard: { gameDate: "2026-11-13", games: [
    { ...game, gameId: "0020099999", awayTeam: { ...awayTeam, teamTricode: "OTH" } },
    game,
  ] } },
  boxscore: { game: { ...game, gameStatus: 3, gameClock: "PT00M00.00S", period: 4, homeTeam: {
    ...homeTeam, players: [{ personId: 10000, name: "Casey Example", starter: "1",
      statistics: { minutes: "PT30M30.00S", points: 12, threePointersMade: 2, threePointersAttempted: 4 } }],
  } } },
  playbyplay: { game: { gameId: game.gameId, actions: [
    { actionNumber: 1, period: 3, clock: "PT05M50.00S", description: "Example made three",
      actionType: "3pt", shotResult: "Made", teamId: 333, personId: 10000, playerNameI: "C. Example",
      scoreHome: "72", scoreAway: "69", possession: 444 },
  ] } },
};
