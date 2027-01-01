// What grows and lies around on the land: trees, bushes, stones and old bones. Calmer than everyone who walks past, so it
// has no outline and no light of its own. The moon shines from the upper left.
import { at, brushed, type Corner, css, curve, form, type G, halo, inside, luck, nth, oval, type Point, ribbon, sprite, stroke, TAU } from './paint';

const BARK = ['#04050d', '#111838', '#4f78b4'] as const;
const PALM = ['#05060f', '#0e1840', '#1f4580', '#4a8fcb', '#b4e4ff'] as const;
const BROAD = ['#050817', '#0e1a3e', '#173a5e', '#2c6c8c', '#86cdec'] as const;
const ROCK = ['#0c1130', '#2c3868', '#5d70a6', '#c2d8f8'] as const;
type Leaves = readonly [string, string, string, string, string];

export const shadow = (g: G, x: number, y: number, r: number, alpha = 0.6): void => { at(g, [x + r * 0.35, y], 0, () => { halo(g, 0, 0, r, '#04050f', alpha); halo(g, 0, 0, r * 0.7, '#04050f', alpha); }, 1.25, 0.36); };

/** A palm that the wind from the sea has bent. Stands on 0,0 and is about 100 high. */
function palm(s: G, seed: number): void {
  const side = seed % 2 === 0 ? 1 : -1;
  const bend = side * (12 + luck(seed) * 14);
  const top: Point = [bend, -72 - luck(seed + 2) * 14];
  const trunk: Point[] = [[0, 3], [bend * 0.08, -28], [bend * 0.5, -54], top];
  wood(s, trunk, [8, 5.5, 4.5, 4]);
  for (const [x, y] of curve(trunk, 5)) stroke(s, [[x - 2.6, y], [x + 2.4, y + 1.2]], css(BARK[0], 0.8), 1);
  // The back ones first. Leaflets hang from each rib, and only what looks at the moon is light.
  const many = 11;
  const order = Array.from({ length: many }, (_, i) => i).sort((a, b) => Math.abs(b - 5) % 3 - Math.abs(a - 5) % 3);
  for (const [n, i] of order.entries()) {
    const a = -3.55 + (i / (many - 1)) * 3.96 + (luck(seed + i) - 0.5) * 0.24;
    const r = (34 + luck(seed * 3 + i) * 11) * (0.55 + 0.45 * Math.abs(Math.cos(a)));
    const end: Point = [top[0] + Math.cos(a) * r, top[1] + Math.sin(a) * r * 0.3 + 12 + Math.abs(Math.cos(a)) * 8 + luck(i + seed) * 6];
    const rib: Point[] = [top, [top[0] + Math.cos(a) * r * 0.5, top[1] + Math.sin(a) * r * 0.42 - 7], end];
    const lit = Math.cos(a) < 0.45 && n > 2;
    brushed(s, rib, PALM[0], 7, 0.6);
    curve(rib, 7).forEach(([x, y], k) => {
      if (k < 2) return;
      const long = 8 + Math.sin((k / 14) * Math.PI) * 8;
      for (const out of [-1, 1]) {
        const tip: Point = [x + Math.cos(a) * 5 + out * 2.5, y + long * (out < 0 ? 0.75 : 1)];
        brushed(s, [[x, y - 1], [x + Math.cos(a) * 3 + out * 1.6, y + long * 0.45], tip], lit && (k + i) % 4 !== 0 ? nth(PALM, out < 0 && k % 2 === 0 ? 3 : 2) : nth(PALM, k % 2), 2.9, 0.6);
      }
    });
    brushed(s, rib.map(([x, y]): Point => [x - 0.4, y - 1.4]), lit ? PALM[3] : PALM[2], 2.6, 0.7);
    if (lit) brushed(s, rib.map(([x, y]): Point => [x - 0.6, y - 2.2]), css(PALM[4], 0.9), 1.1, 0.7);
  }
  for (const [x, y] of [[-3, 3], [3, 4], [0, 6]] as const) { s.fillStyle = PALM[0]; s.fill(oval(top[0] + x, top[1] + y, 3.4).path); s.fillStyle = PALM[3]; s.fill(oval(top[0] + x - 1, top[1] + y - 1.2, 1).path); }
}

/** A trunk or a branch, lit on its left side. */
function wood(s: G, line: readonly Point[], widths: readonly number[]): void {
  s.fillStyle = BARK[0]; s.fill(ribbon(line, widths.map((w) => w + 2)).path);
  s.fillStyle = BARK[1]; s.fill(ribbon(line, widths).path);
  const [w = 4] = widths;
  brushed(s, line.map(([x, y]): Point => [x - w * 0.25, y]), css(BARK[2], 0.9), w * 0.34, 0.6);
}

/** A cloud of leaves from hundreds of short strokes, dark below and pale where the moon touches it. */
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

const KINDS = 6;
/** How large it is, and which kind: mostly palms, with a few dense trees between them. */
export function tree(g: G, [x, y]: Point, size: number, seed: number): void {
  shadow(g, x, y + 1, 30 * size, 0.85);
  const isBroad = seed % 5 === 0;
  const kind = seed % KINDS;
  at(g, [x, y], 0, () => { sprite(g, `wild-${isBroad ? 'broad' : 'palm'}-${kind}`, [-78, -118, 78, 10], (s) => { (isBroad ? broad : palm)(s, kind * 17 + 3); }); }, size);
}

export function bush(g: G, place: Point, size: number, seed: number): void {
  shadow(g, place[0], place[1] + 1, 19 * size, 0.6);
  at(g, place, 0, () => { sprite(g, `wild-bush-${seed % 3}`, [-26, -32, 26, 8], (s) => {
    leaves(s, [-7, -8], 12, 9, seed % 3, BROAD); leaves(s, [7, -7], 12, 8, seed % 3 + 50, BROAD); leaves(s, [0, -14], 13, 10, seed % 3 + 90, BROAD);
    for (let i = 0; i < 7; i++) { s.fillStyle = i % 2 === 0 ? '#8f86e6' : '#cfe6ff'; s.fill(oval(-14 + luck(i + seed % 3) * 26, -18 + luck(i * 3) * 15, 1.5).path); }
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
      s.fillStyle = '#070a1e'; s.fill(ribbon(line, widths.map((w) => w + 2)).path);
      s.fillStyle = far ? '#47558a' : '#a9b8dc'; s.fill(shape.path);
      inside(s, shape, () => { brushed(s, line.map(([x, y]): Point => [x + 2.4, y + 1.4]), css('#27326a', 0.8), 5, 0.4); if (!far) brushed(s, line.map(([x, y]): Point => [x - 2, y - 1]), css('#f4faff', 0.95), 2.6, 0.5); });
    };
    for (let i = 0; i < 5; i++) { const x = -40 + i * 21; const h = [40, 58, 64, 52, 34][i] ?? 40; bone([[x + 16, 0], [x + 22, -h * 0.6], [x + 8, -h * 0.98], [x - 4, -h]], [7, 6, 4, 1], true); }
    bone([[-56, -4], [-20, -9], [30, -8], [64, 2]], [5, 12, 11, 4], false);
    for (let i = 0; i < 5; i++) { const x = -44 + i * 22; const h = [44, 64, 70, 57, 36][i] ?? 40; bone([[x, 8], [x - 11, -h * 0.5], [x - 2, -h * 0.9], [x + 13, -h]], [9, 8, 5, 1], false); }
    for (let i = 0; i < 46; i++) { const x = -58 + luck(i) * 122; const y = 4 + luck(i * 3) * 7; brushed(s, [[x, y + 2], [x + 1, y - 5], [x - 2 + luck(i) * 4, y - 10 - luck(i * 7) * 6]], css(nth(BROAD, 1 + (i % 3)), 0.95), 2.6, 0.7); }
  }); }, size);
}

