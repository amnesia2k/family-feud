// The PartyDeck mark in the middle of a join QR code. The code is made at
// error-correction level H, which still reads with 30% of it missing; the
// tile covers about 6% (LOGO_SHARE squared, plus its white border), so
// phones scan it as easily as a plain code. It never reaches the three
// corner finder squares or the alignment square, which sit away from the centre.

/** The logo tile's width as a share of the code's width (quiet zone not included). */
export const LOGO_SHARE = 0.22;
/** White border round the mark, as a share of the mark, so it doesn't run into the modules. */
const TILE_PADDING = 0.12;

/**
 * The mark from src/app/icon.svg, on a 64-unit square. Fixed colours: the QR
 * card is always light, and a QR SVG can't read theme tokens.
 */
const MARK = `<rect width="64" height="64" rx="15" fill="#221a40"/><g transform="translate(2 3.5) scale(1.5)"><rect x="6" y="9" width="17" height="24" rx="4" transform="rotate(-16 14 21)" fill="#2f6fe4"/><rect x="17" y="9" width="17" height="24" rx="4" transform="rotate(16 26 21)" fill="#ff8a3d"/><rect x="11.5" y="6" width="17" height="24" rx="4" fill="#22c793"/><path d="m20 12.5 1.9 4 4.4.5-3.3 3 .9 4.3-3.9-2.2-3.9 2.2.9-4.3-3.3-3 4.4-.5Z" fill="#08231a"/></g>`;

/**
 * Adds the mark to the centre of a QR SVG from the `qrcode` package.
 * `modules` is the code's width in modules and `margin` its quiet zone,
 * both as the SVG was made with. Returns the SVG unchanged if its viewBox
 * isn't the square one `qrcode` writes.
 */
export function withLogo(svg: string, modules: number, margin: number): string {
  const box = /viewBox="0 0 (\d+(?:\.\d+)?) \1"/.exec(svg);
  if (!box || Number(box[1]) !== modules + margin * 2) return svg;
  const centre = Number(box[1]) / 2;
  const mark = modules * LOGO_SHARE;
  const tile = mark * (1 + TILE_PADDING * 2);
  const round = (n: number) => Math.round(n * 100) / 100;
  const logo =
    `<rect x="${round(centre - tile / 2)}" y="${round(centre - tile / 2)}" width="${round(tile)}" height="${round(tile)}" rx="${round(tile * 0.22)}" fill="#ffffff"/>` +
    `<svg x="${round(centre - mark / 2)}" y="${round(centre - mark / 2)}" width="${round(mark)}" height="${round(mark)}" viewBox="0 0 64 64" shape-rendering="geometricPrecision">${MARK}</svg>`;
  return svg.replace(/<\/svg>\s*$/, `${logo}</svg>`);
}
