# Season war room evidence

The four cases in `Season.test.tsx` failed at their visible assertions
before the route and screen existed. See `red-run.txt`. They now pass
through the production route with contract fixtures or synthetic API
responses. They cover record, seed, highlighted standings, schedule and
form ordering and limits, all three trend datasets, freshness, the empty
schedule and the no-trends response.

The target images are local drawings of the `no-game` fixture. The page
captures are from the built app at `/season?fixture=no-game`, using 390 × 844
and 1440 × 900 CSS px in Chrome at 1× scale. Document width was 390 and 1440
respectively. The three chart SVGs measured 324 px each on phone and 350 px
each on desktop. The phone tab bar stays in the viewport as the page
scrolls, so it appears partway down the full-page capture.

The shared shell and cards provide the header, navigation, typography and
dither. The two rank charts use labelled bars so both monthly ranks are
visible. The chart kit also exposes all plotted values in accessible tables.
This is fixture evidence. Monthly data from the live feed is tracked by #36.
