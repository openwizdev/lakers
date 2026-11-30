# Ask screen targets

Built-in image generation, using the public design brief and the synthetic
`mid-third` fixture. Design references for the submitted-answer state.

## Design brief

A fan asks about a player or the Lakers from a phone. Keep the question editable
above the answer and make the peak easy to find. Use the existing system body
font, condensed number styling, 16 px question field, 8/12/16/24/32 px spacing
and design-system card radii. Keep the chart and visible data table together.
Stack them on phones and place them side by side on larger screens. The gold
peak is the focal point. The palette and ordered dither follow the public
design brief, reflecting the Nov 28 design decision
([private record](https://github.com/jparker2006/ClosedWiz/issues/3065#issuecomment-7238139123)).

## Shared prompt

Generate a flat screenshot-style UI mockup with no device frame. Near-black
#0B0A10 and layered #15121D cards, #552583 purple Bayer dither in the header and
question card, #FDB927 highlights. Use the Lakers shell with the gold square
and Lakers text. Heading “Ask the stats”. Label “Your question”, field “Reed
points last 5 games”, gold “Ask” submit button. Chips “Reed points last 5
games”, “Reed assists this season” and “Lakers 3PT% by month”. Result title
“Avery Reed · Points · Last 5 games”. Condensed gold peak 29 labelled “Peak
points”, thin gold line chart and Game/Points table. Dates Nov 6–10, values 0,
23, 29, 20, 25. Muted “Updated Nov 14, 04:30 UTC”. Live, Season, Ask, Lineups
and Insights tabs, with Ask active. System sans text. No photos or logos.

- 390 CSS px: 16 px gutters, single column, compact question field and button
  on the same row, wrapping chips and bottom tab bar.
- 1440 CSS px: narrow left rail, 32 px gutters, full-width question card, chart
  and peak on the left and data table to their right.

The images approximate the Bayer pattern and chart axes. The desktop target
illustrates a filled active tab. The shared shell and chart kit supply the
implemented tab styling and chart ticks. Both target files are resized to
their intended design widths.

Other fixture states: sparse season trends show an empty answer, zero points
remain zero, zero attempts leave gaps, and long roster names can wrap.
