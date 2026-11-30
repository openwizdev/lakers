import { colors } from "../design/tokens";

/**
 * Series colours, in order. Checked distinct under protanopia, deuteranopia
 * and tritanopia (see charts.test.tsx); every series is also labelled on its
 * marks, so colour never carries meaning alone.
 */
export const chartPalette: readonly string[] = [colors.gold, colors.lavender, colors.text];

/** The lit pixels of the dither fill under lines and inside bars. */
export const fillColor = colors.purpleDither;

export function seriesColor(index: number): string {
  return chartPalette[index % chartPalette.length]!;
}
