# Win probability fit

The logistic model estimates a home win. Its inputs are score margin, remaining game time, possession, home court and pre-game net rating. Time scales the inputs so the score matters more as the game winds down. The coefficient for possession is learned using the archived feed's action-level possession field, which reflects the provider's event timing. The UI inverts the estimate when the Lakers are away. An observed final score resolves the estimate to 0% or 100%.

Training uses the 2023–24 and 2024–25 regular season NBA CDN play-by-play archives. The 2025–26 archive is a separate evaluation season. During the fit, team net rating is estimated from earlier games that season, using point differential per 100 possessions inferred from changes of possession. The browser reads season net rating from the existing season response for the Lakers, with league-average strength for teams without a rating. The current production adapter returns no season trend data, so the Live panel uses the league-average prior until the adapter supplies a rating.

The CSV inputs come from [shufinskiy/nba_data](https://github.com/shufinskiy/nba_data/tree/46488f0f8e1cab58fc1256511ea808166a443a15/datasets) at commit `46488f0f8e1cab58fc1256511ea808166a443a15`. Extract `cdnnba_2023.tar.xz`, `cdnnba_2024.tar.xz` and `cdnnba_2025.tar.xz` outside this repo, then run from the repository root with Node 24:

```sh
node scripts/fit-winprob.mjs cdnnba_2023.csv cdnnba_2024.csv cdnnba_2025.csv
```

| Archive | Complete games | Sampled states | Role |
| --- | ---: | ---: | --- |
| 2023 | 1,230 | 217,730 | Training |
| 2024 | 1,229 | 217,775 | Training |
| 2025 | 1,230 | 218,348 | Held out |

Held-out Brier score was 0.1482. Samples are game states, with at most one observation per 15-second interval in each period. The runtime imports the fitted JSON. The fit reads only local files and is outside CI.
