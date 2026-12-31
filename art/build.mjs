// Draws the game's SVGs in the mosaic style. Run with `npm run art`. See ART.md.
import { mkdirSync, writeFileSync } from 'node:fs';
import { URL } from 'node:url';
import { UNITS } from './units.mjs';
import { COMMON, INK, OUTLINE, TEAMS, TILES } from './style.mjs';

const OUT = new URL('../src/render/assets/units/', import.meta.url);

/** Feet stand at 0,0. It is symmetrical, so the game can flip a unit without moving it. */
const FRAME = { x: -68, y: -126, width: 136, height: 132 };

function random(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

/** Uneven little stones with grout between them, repeating without a visible seam. */
function tilePattern({ size, cells, contrast, grout }) {
  const next = random(11);
  const offsets = Array.from({ length: cells * cells }, () => [next() - 0.5, next() - 0.5]);
  const corner = (i, j) => {
    const [dx, dy] = offsets[(i % cells) * cells + (j % cells)];
    return `${((i + dx * 0.4) * size).toFixed(1)} ${((j + dy * 0.4) * size).toFixed(1)}`;
  };
  let stones = '';
  for (let i = 0; i < cells; i++) {
    for (let j = 0; j < cells; j++) {
      const shade = next() - 0.5;
      const corners = [corner(i, j), corner(i + 1, j), corner(i + 1, j + 1), corner(i, j + 1)];
      stones += `<path d="M${corners.join('L')}z" fill="${shade > 0 ? '#fff' : '#000'}" fill-opacity="${(Math.abs(shade) * contrast).toFixed(2)}"/>`;
    }
  }
  const side = size * cells;
  return `<pattern id="t" width="${side}" height="${side}" patternUnits="userSpaceOnUse"><g stroke="${INK}" stroke-opacity="${grout}" stroke-width="0.7">${stones}</g></pattern>`;
}

function paint(parts, team) {
  const colors = { ...COMMON, ...TEAMS[team] };
  return parts
    .map(([role, d, width]) => {
      const color = colors[role];
      if (color === undefined) throw new Error(`No colour for ${role}`);
      if (width === undefined) {
        return (
          `<path d="${d}" fill="${color}" stroke="${INK}" stroke-width="${OUTLINE}" stroke-linejoin="round"/>` +
          `<path d="${d}" fill="url(#t)"/>`
        );
      }
      const line = (stroke, w) =>
        `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round"/>`;
      return line(INK, width + OUTLINE * 2) + line(color, width);
    })
    .join('\n');
}

mkdirSync(OUT, { recursive: true });
for (const [type, { parts, scale = 1 }] of Object.entries(UNITS)) {
  for (const team of Object.keys(TEAMS)) {
    const { x, y, width, height } = FRAME;
    writeFileSync(
      new URL(`${type}-${team}.svg`, OUT),
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${x} ${y} ${width} ${height}">\n` +
        `<defs>${tilePattern(TILES)}</defs>\n<g transform="scale(${scale})">\n${paint(parts(team), team)}\n</g>\n</svg>\n`,
    );
  }
}
