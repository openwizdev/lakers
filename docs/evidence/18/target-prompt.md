# #18 target pictures

Design targets for the Live screen, made before the build. No image model or paid tool: a static HTML mock built from the look's own stylesheet (`src/design/tokens.css`) and the screen's planned stylesheets, filled with the `mid-third` fixture's synthetic values, captured with local headless Chrome at a 2x scale.

- `target-390.png`: phone, 390 CSS px wide, full page.
- `target-1440.png`: desktop, 1440 CSS px wide, full page.

## What the target shows

- **Score strip:** a slim, sticky pill: a pulsing live dot, period and clock, and both scores, the Lakers' in gold.
- **Scoreboard:** a dithered card with each team's abbreviation, its score in huge condensed numbers (Lakers gold), full name, a possession marker, and the period and clock between them; a `LIVE` or `FINAL` chip.
- **Quarter by quarter:** a small table, an en dash for a period not yet played, the total in bold.
- **Freshness:** "Updated <time> · <source>" under the score; when the two sources disagree, a gold-edged note lists each field and both values.
- **Panels** under the score, from the `panels.ts` registry: first the box score, a slide-up card with a Lakers or opponent toggle, a rating chip per player (a simple game score), minutes, points, rebounds, assists, steals, blocks, turnovers and shooting splits; long names truncate; missing stats show an em dash; the table scrolls inside its card on a phone with the name column pinned.
- **Plays:** newest first; scoring plays have a gold edge, a gold `+N` chip and bold text; each row shows period, clock and the score after.
- **Desktop:** the scoreboard across the top; panels (wider) and plays side by side.
- **No game on** (not pictured): two cards, the last result and the next game, in the same look.

Known gap in the target: the desktop box score's last column clips; the build tightens cell padding so it fits.
