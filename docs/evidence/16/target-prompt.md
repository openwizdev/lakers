# #16 target pictures

Design targets for the Insights screen, made before the build. No image model was used (no paid image or API tools): the pictures are a hand-written static mockup, `target.html`, styled with the merged look (`src/design/tokens.css`) and captured with headless Chrome at a 1x scale. Content is the `mid-third` fixture's synthetic player log and season trends, with hand-calculated numbers.

- `target-390.png`: phone, 390 CSS px wide (the mockup in a 390 px iframe, because headless Chrome on macOS will not size a window below about 500 px).
- `target-1440.png`: desktop, 1440 CSS px wide.

## What the target asks for

- A screen header card titled "Insights" with a gold *Not advice* label and one line saying these are trends from past games, with no picks, no odds and no links.
- A hit-rate threshold picker (10, 15, 20, 25, 30 points), the chosen one in gold.
- Player tabs from the season roster.
- One card per trend, each with its own *Not advice* label: points in the last 5 games against the season average, the hit rate at the chosen threshold, usage, minutes, team pace and team defense by month. Each card has a big number, its change, a small dithered chart where it helps, and one plain sentence.
- A short log shows "Not enough games yet" and how many games the trend needs, instead of a trend.
- No outbound link anywhere on the screen.

## Known gaps

The mockup's charts are hand-drawn SVG approximations; the built screen uses the chart kit (`src/charts/`) with its exact dither and labels. The defense card's month labels and the not-enough card are illustrative.
