# #14 evidence

## Target pictures

`target-390.png` (phone, 390 x 844 CSS px) and `target-1440.png` (desktop, 1440 x 900 CSS px), made before the build. They are a hand-made HTML mockup, `target.html`, drawn with the look's tokens over the `lineups` fixture's content, and screenshotted by headless Chrome at a 1x scale (the 390 capture loads the page in a 390 px iframe and crops to it, because headless Chrome on macOS won't size a window that narrow). No image model was used. The mockup is the target, not the built screen.

The fixture's numbers are tiny by design (one possession each way), so its net ratings are huge; real games give ordinary ones.

## Red first

`red-run.txt`: the 14 proofs (8 engine, 5 screen, 1 chart for #41) against empty stubs, each failing at its own assertion, committed before any implementation.

## Builder screenshots

`page-390.png` and `page-1440.png`: `/lineups?fixture=lineups` from `npm run build` served by `vite preview`, captured by headless Chrome at 1x (the 390 capture uses the same iframe crop as the target). These are builder checks; the reviewer's own screenshots remain the proof. Only the Lineups tab shows in the tab bar because it is the only screen registered so far.

## Review fixes (R1 to R3)

`red-run-review.txt`: the 10 review proofs (6 engine, 4 screen) failing at their own assertions before the fix. `reconstruct` and the new `gameStints` shape were first added with the old behaviour, so the reds reach the claims and not a missing export.
