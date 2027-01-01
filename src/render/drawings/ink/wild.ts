// What grows and lies around on the land: trees, bushes, stones and old bones. Calmer than everyone who walks past, so it
// has no outline and no light of its own. The last sun comes from the upper left.
import { at, brushed, type Corner, css, form, type G, halo, inside, luck, nth, oval, type Point, ribbon, sprite, stroke, TAU } from './paint';

const BARK = ['#2a1a26', '#5b3a33', '#a8734c'] as const;
const PINE = ['#10262c', '#1b4040', '#2b5f4c', '#6f9a58', '#d9cf7c'] as const;
const BROAD = ['#172b2a', '#27503f', '#47773f', '#8ba24a', '#ecd279'] as const;
const ROCK = ['#2b2a3c', '#5a5965', '#8d8984', '#d8cbb0'] as const;
type Leaves = readonly [string, string, string, string, string];

export const shadow = (g: G, x: number, y: number, r: number, alpha = 0.6): void => { at(g, [x + r * 0.35, y], 0, () => { halo(g, 0, 0, r, '#0b1424', alpha); halo(g, 0, 0, r * 0.7, '#0b1424', alpha); }, 1.25, 0.36); };

/** Boughs that hang down in rows, painted from the lowest to the top. Stands on 0,0 and is about 100 high. */
function pine(s: G, seed: number): void {
  const lean = (luck(seed) - 0.5) * 7;
  wood(s, [[0, 2], [lean * 0.4, -40], [lean, -94]], [8, 5, 1]);
  const rows = 8;
  for (let row = 0; row < rows; row++) {
    const k = row / (rows - 1);
    const y = -16 - k * 74;
    const wide = (27 - k * 22) * (0.9 + luck(seed + row) * 0.22);
    const x = lean * (0.2 + k * 0.8);
    for (const [pass, color, w] of [[0, PINE[0], 9], [1, PINE[1], 7], [2, PINE[2], 4.6], [3, PINE[3], 2.6], [4, PINE[4], 1.3]] as const) {
      const many = pass < 2 ? 9 : 7;
      for (let i = 0; i < many; i++) {
        const side = (i / (many - 1)) * 2 - 1;
        // Only what looks at the sun is light.
        if (pass === 3 && side > 0.35) continue;
        if (pass === 4 && (side > 0 || luck(seed * 3 + row * 7 + i) < 0.35)) continue;
        const reach = side * wide * (pass === 0 ? 1.08 : 0.98 - pass * 0.05) * (0.86 + luck(seed + row * 11 + i) * 0.26);
        const up = pass * -1.7;
        const fall = 9 + Math.abs(side) * 5 + luck(seed + i + row) * 3;
        brushed(s, [[x + side * 2, y - 9 + up], [x + reach * 0.55, y - 3 + up], [x + reach, y + fall * 0.6 + up]], css(color, pass < 2 ? 1 : 0.9), w * (1 - k * 0.45), 0.7);
      }
    }
  }
  brushed(s, [[lean, -84], [lean, -94], [lean - 0.5, -104]], PINE[1], 5, 0.8);
}

/** A trunk or a branch, lit on its left side. */
function wood(s: G, line: readonly Point[], widths: readonly number[]): void {
  s.fillStyle = BARK[0]; s.fill(ribbon(line, widths.map((w) => w + 2)).path);
  s.fillStyle = BARK[1]; s.fill(ribbon(line, widths).path);
  const [w = 4] = widths;
  brushed(s, line.map(([x, y]): Point => [x - w * 0.25, y]), css(BARK[2], 0.9), w * 0.34, 0.6);
}

/** A cloud of leaves from hundreds of short strokes, dark below and golden where the sun touches it. */
function leaves(s: G, [x, y]: Point, rx: number, ry: number, seed: number, colors: Leaves): void {
  for (const [pass, color] of colors.entries()) {
    const many = Math.round(rx * ry * (pass < 2 ? 0.085 : 0.07) * (pass === 4 ? 0.4 : 1));
    for (let i = 0; i < many; i++) {
      const a = luck(seed + i * 3 + pass * 77) * TAU;
      const r = Math.sqrt(luck(seed + i * 5 + pass * 31));
      const [dx, dy] = [Math.cos(a) * r, Math.sin(a) * r];
      if (pass > 1 && dx + dy * 1.3 > 0.75 - pass * 0.33) continue;
      const k = pass === 0 ? 1.06 : 1 - pass * 0.03;
      const [px, py] = [x + dx * rx * k - pass * 0.6, y + dy * ry * k - pass * 0.9];
      const turn = 2.4 + dx * 0.9 + luck(i + seed) * 0.9;
      const long = pass < 2 ? 5.5 : 4;
      brushed(s, [[px - Math.cos(turn) * long, py - Math.sin(turn) * long], [px + 0.8, py - 0.6], [px + Math.cos(turn) * long, py + Math.sin(turn) * long]], css(color, 0.94), pass < 2 ? 6 : 4 - pass * 0.35, 0.7);
    }
  }
}

function broad(s: G, seed: number): void {
  const bend = (luck(seed + 4) - 0.5) * 16;
  wood(s, [[0, 3], [bend * 0.5, -22], [bend, -52]], [12, 8, 4]);
  wood(s, [[bend * 0.4, -24], [bend * 0.4 + 11, -38], [bend + 20, -52]], [5, 4, 2]);
  const puffs: [number, number, number, number][] = [[bend + 17, -54, 20, 15], [bend - 18, -56, 21, 16], [bend + 3, -73, 25, 20]];
  puffs.forEach(([x, y, rx, ry], i) => { leaves(s, [x, y], rx, ry, seed * 13 + i * 400, BROAD); });
}

const KINDS = 4;
/** How large it is, which kind, and how deep it stands in the night: from 0 to 1. */
export function tree(g: G, [x, y]: Point, size: number, seed: number, night: number): void {
  shadow(g, x, y + 1, 30 * size, 0.75);
  const isBroad = night < 0.15 ? seed % 2 === 0 : seed % 6 === 0;
  const kind = seed % KINDS;
  at(g, [x, y], 0, () => { sprite(g, `wild-${isBroad ? 'broad' : 'pine'}-${kind}`, [-52, -112, 52, 10], (s) => { (isBroad ? broad : pine)(s, kind * 17 + 3); }); }, seed % 3 === 0 ? size * 0.92 : size, size);
}

export function bush(g: G, place: Point, size: number, seed: number): void {
  shadow(g, place[0], place[1] + 1, 19 * size, 0.6);
  at(g, place, 0, () => { sprite(g, `wild-bush-${seed % 3}`, [-26, -32, 26, 8], (s) => {
    leaves(s, [-7, -8], 12, 9, seed % 3, BROAD); leaves(s, [7, -7], 12, 8, seed % 3 + 50, BROAD); leaves(s, [0, -14], 13, 10, seed % 3 + 90, BROAD);
    for (let i = 0; i < 7; i++) { s.fillStyle = i % 2 === 0 ? '#e2785a' : '#f0b668'; s.fill(oval(-14 + luck(i + seed % 3) * 26, -18 + luck(i * 3) * 15, 1.5).path); }
  }); }, size);
}

/** Hard faces, and moss where rain stays. About 20 wide. */
export function stone(g: G, place: Point, size: number, seed: number, mossy = seed % 2 === 0): void {
  shadow(g, place[0], place[1] + 1, 13 * size, 0.6);
  const kind = seed % 5;
  at(g, place, 0, () => { sprite(g, `wild-stone-${kind}-${mossy}`, [-15, -17, 15, 6], (s) => {
    const edge = Array.from({ length: 7 }, (_, i): Corner => { const a = (i / 7) * TAU + 0.3; const r = 0.82 + luck(kind * 9 + i) * 0.3; return [Math.cos(a) * 10.5 * r, -5 + Math.sin(a) * (Math.sin(a) > 0 ? 6 : 9) * r, true]; });
    const whole = form(edge);
    const light = s.createLinearGradient(-9, -13, 8, 4);
    for (const [k, c] of [[0, ROCK[3]], [0.3, ROCK[2]], [0.62, ROCK[1]], [1, ROCK[0]]] as const) light.addColorStop(k, c);
    s.fillStyle = light; s.fill(whole.path);
    inside(s, whole, () => {
      const middle: Point = [luck(kind) * 4 - 1, -7 + luck(kind + 2) * 3];
      const [a, b, c] = [nth(edge, 1), nth(edge, 3), nth(edge, 6)];
      s.fillStyle = css(ROCK[0], 0.5); s.fill(form([[a[0], a[1], true], [...middle, true], [c[0], c[1], true]]).path);
      for (const end of [a, b, c]) stroke(s, [middle, [end[0], end[1]]], css(ROCK[0], 0.55), 0.9);
      if (mossy) for (let i = 0; i < 16; i++) brushed(s, [[-10 + luck(i) * 17, -15 + luck(i * 3) * 4], [-9 + luck(i) * 17, -11 + luck(i * 3) * 4], [-9 + luck(i) * 17, -7 + luck(i * 3) * 5]], css(nth(BROAD, 1 + (i % 3)), 0.9), 2.8, 0.7);
    });
  }); }, size);
}

/** Ribs of something very large that lay down here long ago, half sunk into the ground. About 100 wide. */
export function ribs(g: G, place: Point, size: number): void {
  shadow(g, place[0], place[1], 62 * size, 0.55);
  at(g, place, 0, () => { sprite(g, 'wild-ribs', [-66, -78, 74, 16], (s) => {
    const bone = (line: readonly Point[], widths: readonly number[], far: boolean): void => {
      const shape = ribbon(line, widths);
      s.fillStyle = '#2c2233'; s.fill(ribbon(line, widths.map((w) => w + 2)).path);
      s.fillStyle = far ? '#7f6f6c' : '#c6ae8c'; s.fill(shape.path);
      inside(s, shape, () => { brushed(s, line.map(([x, y]): Point => [x + 2.4, y + 1.4]), css('#57404a', 0.8), 5, 0.4); if (!far) brushed(s, line.map(([x, y]): Point => [x - 2, y - 1]), css('#f6e6bf', 0.95), 2.6, 0.5); });
    };
    for (let i = 0; i < 5; i++) { const x = -40 + i * 21; const h = [40, 58, 64, 52, 34][i] ?? 40; bone([[x + 16, 0], [x + 22, -h * 0.6], [x + 8, -h * 0.98], [x - 4, -h]], [7, 6, 4, 1], true); }
    bone([[-56, -4], [-20, -9], [30, -8], [64, 2]], [5, 12, 11, 4], false);
    for (let i = 0; i < 5; i++) { const x = -44 + i * 22; const h = [44, 64, 70, 57, 36][i] ?? 40; bone([[x, 8], [x - 11, -h * 0.5], [x - 2, -h * 0.9], [x + 13, -h]], [9, 8, 5, 1], false); }
    for (let i = 0; i < 46; i++) { const x = -58 + luck(i) * 122; const y = 4 + luck(i * 3) * 7; brushed(s, [[x, y + 2], [x + 1, y - 5], [x - 2 + luck(i) * 4, y - 10 - luck(i * 7) * 6]], css(nth(BROAD, 1 + (i % 3)), 0.95), 2.6, 0.7); }
  }); }, size);
}

