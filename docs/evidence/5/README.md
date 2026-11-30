# #5 evidence

## Red first

`red-run.log`: the proofs run against empty stubs before any implementation (19 failing at their own assertions; commit `da283a6`). The palette check passed vacuously on the empty palette, so its red is not claimed.

## Target pictures

`target-390.png`, `target-1440.png` and `target-prompt.md`, posted on #5 before the build.

## Builder screenshots of the fixture page

`page-390.png` and `page-1440.png`: `/design` from `npm run build` served by `vite preview`, captured with headless Chrome at a 1x scale. Headless Chrome on macOS will not size a window below about 500 px, so the 390 capture loads the page in a 390 px wide iframe and crops to it. These are builder checks; the reviewer's own 390 and 1440 screenshots remain the proof. The tab bar is empty because the registry is empty until the screen tickets add their lines.

## Contrast pairs (WCAG 2.x, minimum 4.5:1)

There is no `contrast.py` in this repository, so the same check runs as a Vitest table in `src/design/design.test.tsx` (each pair in `contrastPairs`, `src/design/tokens.ts`). Computed ratios:

| Pair | Text | Background | Ratio | 4.5:1 |
| --- | --- | --- | --- | --- |
| text on bg | `#F4F1FA` | `#0B0A10` | 17.66 | pass |
| text on surface | `#F4F1FA` | `#15121D` | 16.56 | pass |
| text on raised | `#F4F1FA` | `#1E1A28` | 15.25 | pass |
| muted on bg | `#B7AECB` | `#0B0A10` | 9.32 | pass |
| muted on surface | `#B7AECB` | `#15121D` | 8.74 | pass |
| muted on raised | `#B7AECB` | `#1E1A28` | 8.05 | pass |
| gold on bg | `#FDB927` | `#0B0A10` | 11.40 | pass |
| gold on surface | `#FDB927` | `#15121D` | 10.69 | pass |
| purple text on bg | `#B99AE6` | `#0B0A10` | 8.29 | pass |
| purple text on surface | `#B99AE6` | `#15121D` | 7.77 | pass |
| lavender on surface | `#9468D8` | `#15121D` | 4.60 | pass |
| text on purple | `#F4F1FA` | `#552583` | 9.51 | pass |
| good on surface | `#5FD49A` | `#15121D` | 10.01 | pass |
| bad on surface | `#FF8A80` | `#15121D` | 8.10 | pass |
| chip gold | `#0B0A10` | `#FDB927` | 11.40 | pass |
| chip purple | `#F4F1FA` | `#552583` | 9.51 | pass |
| chip neutral | `#F4F1FA` | `#3A3448` | 10.66 | pass |
| chip good | `#0B0A10` | `#5FD49A` | 10.68 | pass |
| chip bad | `#0B0A10` | `#FF8A80` | 8.64 | pass |

## Chart colours under colour-blindness

Validator: the Viénot, Brettel and Mollon (1999) dichromat simulation in linear RGB, then CIE L* lightness, in `src/charts/charts.test.tsx`. Inputs: the chart palette gold `#FDB927`, lavender `#9468D8`, off-white `#F4F1FA`, on near-black `#0B0A10`. Pass rule: each series at least 40 L* from the background and 10 L* from every other series, in each view.

| View | Gold | Lavender | Off-white | Background | Smallest series gap |
| --- | --- | --- | --- | --- | --- |
| Protanopia | 76 | 51 | 95 | 3 | 19 (gold, off-white) |
| Deuteranopia | 81 | 54 | 96 | 3 | 15 (gold, off-white) |
| Tritanopia | 79 | 54 | 96 | 3 | 17 (gold, off-white) |

Result: pass in all three views. Every series is also named on its marks, so colour never carries meaning alone. The first palette tried (gold with `#B99AE6`) failed protanopia at a gap of 8.7 and was replaced.

## Pages build

`npm run build` then `npx wrangler pages dev dist`: `/`, `/design`, `/manifest.webmanifest` (`application/manifest+json`) and `/icons/icon-512.png` all answered 200 locally, with the `_headers` security and cache headers applied.

## Helpers

- Image helper (Codex, gpt-6.1-sol medium): generated the two target pictures on commit `da283a6`; wrote only the two PNGs, no git. Used both pictures and its prompt text; its own defect notes are carried into `target-prompt.md`. CloudRoom was not running, so the helper snapshot and no-push check scripts were not run; the branch and pull request show only the builder's commits.
