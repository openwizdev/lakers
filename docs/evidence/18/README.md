# #18 evidence

## Target pictures

`target-390.png`, `target-1440.png` and `target-prompt.md`, posted on #18 before the build (commit `9afc432`). Under plan revision 2 the build carries on; the owner can veto afterwards.

## Red first

`red-run.txt`: the proofs run against empty stubs at commit `55b4764`, before any implementation. 18 of 19 failed at their own assertions (the screen and panel rendered nothing; `gameScore` returned `NaN`; the panel registry was empty). One, "renders nothing with no game on", passed vacuously against a stub that renders nothing, so its red is not claimed. After the red run, one assertion's selector changed (`getByText("Q3")` became `getByLabelText("Period")`) because the period table also has a Q3 header; it checks the same value.

## Builder screenshots, in fixture mode

`page-<fixture>-<width>.png`: the built app (`npm run build`, served by `vite preview`) at `/?fixture=<fixture>`, captured with local headless Chrome over its DevTools protocol at a true 390 or 1440 CSS px viewport, 2x scale, first 900 px of the page. These are builder checks; the reviewer's own screenshot pairs remain the proof.

Overflow check, in the same browser, for every fixture the contract has for a game screen (mid-third, close-finish, no-game, long-feed, disagreement, missing, zero, sparse, blowout) at both widths: the page's `scrollWidth` equals the viewport width, and no element inside the screen ends past the right edge unless it sits inside its own scroll box (the box score table scrolls inside its card on a phone). Result: no overflow and nothing past the edge, 18 of 18.

Negative control: the first build let the box score card grow wider than a phone (a grid item without `min-width: 0`). The shell clips sideways overflow, so `scrollWidth` alone missed it; the edge check flagged `box card card-head tabs tabs-list` on that build, and passes after the fix.

## Helpers

None.
