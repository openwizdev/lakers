# Design brief: the Lakers at night

The public brief for the Lakers companion's look, in our own words. The code is in `src/design/` (tokens, dither, components, shell) and `src/charts/` (the chart kit). Every component appears on the design fixture page at `/design`.

## What inspired it

The best game-companion screens we looked at share a few ideas:

- **A glassy, layered game screen.** Panels float over a dark arena, each a little frosted, so the eye reads depth: the score on top, the detail sliding up beneath it.
- **A compact score strip** that stays put while everything else changes.
- **Slide-up panels with tabs**, such as a box score with a toggle between the two teams.
- **Small coloured rating chips** beside each player, so a glance says who is having a night.
- **A head-to-head player card** comparing two players side by side.
- **A slim line chart that marks its peak**, with the number on the mark instead of in a legend.
- **A playful leaderboard** among friends.

We keep the layering, the chips, the tabs and the peak-marked chart. We leave out every wager control: no bet slips, no odds and no sportsbook links, ever. Insights carry a *not advice* label.

## Our look

- **Colour.** Lakers purple `#552583` and gold `#FDB927` on near-black `#0B0A10`, with surfaces a step lighter (`#15121D`, `#1E1A28`). Gold is for the number that matters most on a screen (the Lakers' score, a marked peak, the active tab). Purple fills, borders and texture; it is too dark to be text on near-black, so purple text uses `#B99AE6`.
- **Texture.** An ordered dither: the classic 4x4 Bayer screen of square pixels, in purple, on the header band and inside chart areas and bars. It fades into the dark rather than ending on a hard edge. It gives the app a printed, retro-broadcast grain without photos or gradients doing the work.
- **Big numbers.** Scores and headline stats are heavy, condensed and tabular, so they read from across a room and don't jitter as they tick.
- **Layers.** Cards are frosted panels with a thin purple-tinted border and a soft shadow; a raised card sits one layer above another.
- **Phone first.** One column and a bottom tab bar at 390 px. At desktop widths the tab bar becomes a side rail and the content widens into a grid; the phone design is never just stretched.

## Rules the components keep

- Every text and chip colour pair passes 4.5:1 contrast; the pairs are listed in `src/design/tokens.ts` and checked by its tests.
- A chip's text carries its meaning; its colour only repeats it.
- Charts label their marks (each bar's value, a line's peak and its end) and keep the data table behind each chart for screen readers. Series colours stay distinct under protanopia, deuteranopia and tritanopia (checked in `src/charts/charts.test.tsx`).
- Charts draw at their container's real width, so they fit 390 px without overflow and keep 12 px labels at every size.
