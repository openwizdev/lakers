/**
 * The look's design tokens: Lakers purple and gold on near-black.
 * `tokens.css` mirrors these as CSS custom properties; keep the two in step.
 */
export const colors = {
  /** The page: near-black with a purple cast. */
  bg: "#0B0A10",
  /** A card or panel. */
  surface: "#15121D",
  /** A raised layer: a chip, an active tab, a tooltip. */
  surfaceRaised: "#1E1A28",
  /** Lakers purple: fills, borders, the dither texture. Not for text on dark. */
  purple: "#552583",
  /** Purple that reads as text on dark surfaces. */
  purpleText: "#B99AE6",
  /** A brighter purple for the dither texture's lit pixels. Not for text. */
  purpleDither: "#7A3FB8",
  /** A mid purple that reads as a second chart series on dark. */
  lavender: "#9468D8",
  /** Lakers gold: the biggest numbers, the active tab, marked peaks. */
  gold: "#FDB927",
  text: "#F4F1FA",
  textMuted: "#B7AECB",
  /** A good or bad change: a run, a positive net rating. */
  good: "#5FD49A",
  bad: "#FF8A80",
  border: "rgba(185, 154, 230, 0.22)",
} as const;

export type ChipTone = "gold" | "purple" | "neutral" | "good" | "bad";

/** Each rating chip tone: its text colour on its fill. */
export const chipColors: Record<ChipTone, { fg: string; bg: string }> = {
  gold: { fg: colors.bg, bg: colors.gold },
  purple: { fg: colors.text, bg: colors.purple },
  neutral: { fg: colors.text, bg: "#3A3448" },
  good: { fg: colors.bg, bg: colors.good },
  bad: { fg: colors.bg, bg: colors.bad },
};

/** Every text-on-background pair the look uses; each must pass 4.5:1. */
export const contrastPairs: { name: string; fg: string; bg: string }[] = [
  { name: "text on bg", fg: colors.text, bg: colors.bg },
  { name: "text on surface", fg: colors.text, bg: colors.surface },
  { name: "text on raised", fg: colors.text, bg: colors.surfaceRaised },
  { name: "muted on bg", fg: colors.textMuted, bg: colors.bg },
  { name: "muted on surface", fg: colors.textMuted, bg: colors.surface },
  { name: "muted on raised", fg: colors.textMuted, bg: colors.surfaceRaised },
  { name: "gold on bg", fg: colors.gold, bg: colors.bg },
  { name: "gold on surface", fg: colors.gold, bg: colors.surface },
  { name: "purple text on bg", fg: colors.purpleText, bg: colors.bg },
  { name: "purple text on surface", fg: colors.purpleText, bg: colors.surface },
  { name: "lavender on surface", fg: colors.lavender, bg: colors.surface },
  { name: "text on purple", fg: colors.text, bg: colors.purple },
  { name: "good on surface", fg: colors.good, bg: colors.surface },
  { name: "bad on surface", fg: colors.bad, bg: colors.surface },
  ...Object.entries(chipColors).map(([tone, c]) => ({ name: `chip ${tone}`, ...c })),
];

/** Type scale in px. `big` and `huge` are for scores and headline numbers; `huge` grows to 80 at desktop widths. */
export const fontSize = { xs: 12, sm: 14, md: 16, lg: 20, xl: 28, big: 48, huge: 56 } as const;

export const fontFamily = {
  body: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  /** Condensed and heavy for numbers; tabular so scores don't jitter. */
  number: '"Oswald", "Bebas Neue", "Arial Narrow", system-ui, sans-serif',
} as const;

/** Spacing steps in px. */
export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 24, 6: 32, 7: 48 } as const;

export const radius = { sm: 6, md: 12, lg: 20, pill: 999 } as const;

/** The width at which the shell moves its tab bar to a side rail. */
export const desktopMinWidth = 900;
