/**
 * An ordered (Bayer) dither texture, as an SVG pattern tile: a chart fill and a
 * header background. Cells light in Bayer order, so any level reads as an even
 * screen of square pixels rather than noise.
 */

/** The standard 4x4 Bayer threshold matrix, row by row. */
export const bayer4: readonly (readonly number[])[] = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

/** The cells lit at `level` (0 none, 1 all) in a 4x4 tile. */
export function ditherCells(level: number): { x: number; y: number }[] {
  const lit = Math.round(Math.min(1, Math.max(0, level)) * 16);
  const cells: { x: number; y: number }[] = [];
  bayer4.forEach((row, y) =>
    row.forEach((threshold, x) => {
      if (threshold < lit) cells.push({ x, y });
    }),
  );
  return cells;
}

/** The tile's SVG content: one square per lit cell, `pixel` units wide. */
export function ditherTileSvg(color: string, level: number, pixel = 2): string {
  const size = 4 * pixel;
  const rects = ditherCells(level)
    .map((c) => `<rect x="${c.x * pixel}" y="${c.y * pixel}" width="${pixel}" height="${pixel}"/>`)
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" fill="${color}" shape-rendering="crispEdges">${rects}</svg>`;
}

/** A CSS `background-image` value that tiles the dither texture. */
export function ditherBackground(color: string, level: number, pixel = 2): string {
  return `url("data:image/svg+xml,${encodeURIComponent(ditherTileSvg(color, level, pixel))}")`;
}

/** A header background: the dither texture under a fade into the page. */
export function ditherHeaderBackground(color: string): string {
  return [
    `linear-gradient(to bottom, transparent 0%, var(--bg) 100%)`,
    ditherBackground(color, 0.75),
  ].join(", ");
}
