# #5 target pictures

Design targets for the look, not screenshots. Generated with the built-in image tool through a Codex helper (gpt-6.1-sol, medium effort), 2026-11-30. Content is synthetic fixture data.

- `target-390.png`: phone, 390 CSS px layout (rendered at 2x; the tool's output came back slightly wider than 390:844).
- `target-1440.png`: desktop, 1440 x 900 CSS px layout.

Known defects: the phone picture's aspect is wider than 390:844; the dither approximates a Bayer screen rather than following its exact matrix (the built page uses the exact 4x4 matrix in `src/design/dither.ts`).

## Shared prompt

```text
Use case: ui-mockup. Generate a polished flat UI design target picture, edge-to-edge app canvas, no device frame, no perspective. Fan-made Lakers companion design-system fixture on synthetic data. No NBA/team logos, wordmarks, photos, betting, odds or sportsbook. Plain typeset title "Lakers" is required. Palette exactly near-black #0B0A10, surfaces #15121D and #1E1A28, purple #552583, gold #FDB927, off-white #F4F1FA, muted #B7AECB. Bold condensed sans for big numbers. Header is an ordered Bayer 4x4 purple pixel dither fading into dark, crisp square pixels with retro-print feel. Thin purple borders, subtle frosted layered dark glass cards, soft blur. Header title "Lakers" and small "Fixture" pill. Score card text "LAL 112 — 108 BOS" and "Q4 2:31", with huge gold 112 and white 108. Three stat tiles: "28-14" / "Record", "4th" / "West", "+6.2" / "Net rating". Player rows "Player One" with gold "A" pill, "Player Two" with purple "B+" pill, "Player Three" with grey "C" pill. Segmented tabs "Box score", "Plays", "Lineups", active Box score underlined gold. Three distinct chart cards: "Points, last 10 games" slim line chart, peak gold dot labelled "34"; "3PT% by month" bar chart, each bar labelled "36%", "39%", "34%", "41%" and respectively "Oct", "Nov", "Dec", "Jan"; "Win probability" area chart with dashed 50% line labelled "50%" and terminal label "LAL 71%". Purple Bayer pixel dither under chart lines and area. Text must be verbatim, sharp and legible, no clipped elements. Navigation labels exactly "Live", "Season", "Ask", "Lineups", "Insights", simple line icons, active Live gold.
```

## Phone suffix

```text
Phone version: 390x844 CSS pixel portrait layout, render at 780x1688 if possible. Single column cards, compact enough to show all components fully within the canvas. Header height about 76 CSS px, score strip 90, stat tiles in one compact three-tile row 76, player rating rows 78, segmented tabs 40, three slim stacked charts about 104 each, persistent five-item bottom navigation 60, generous 16px horizontal margins and 8px gaps. Every chart fully visible above navigation. Critical output correction: image canvas must be tall narrow portrait with aspect ratio 390:844, exactly 780 pixels wide by 1688 pixels high. Do not output a wider portrait aspect ratio. Compress horizontal content and retain all components. Use compact player rows with only names and chips, no extra stats.
```

## Desktop suffix

```text
Desktop version: exact 1440x900 landscape layout. Spacious composed dashboard with a left 140px navigation rail and centered main grid about 1200px wide. Header dither band across main area, title left. Score strip across top main area. Three stat cards in a row beneath. Next row: player ratings and tabs grouped in a left card, Points last 10 games chart in a wider right card. Bottom row: 3PT% by month and Win probability side by side. All components contained within viewport, balanced margins and spacious chart plotting areas. Navigation five items stacked on left rail; Live active gold. Do not stretch a phone layout. Critical output correction: canvas must be landscape 1440 pixels wide by 900 pixels high, aspect ratio 1.6:1. Retain all components and no clipping.
```
