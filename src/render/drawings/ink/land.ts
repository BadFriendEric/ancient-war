// The island at night. A huge moon stands over the sea behind it, and everything on the land is blue and ink, so that fire,
// bone and glowing eyes are the only warm things. The road is pale sand, because dark figures fight on it.
import { PLATEAU } from '../../map';
import { clamp, lerp } from '../draw';
import type { Land } from '../land';
import { angle, at, blendOf, bristles, brushed, css, curve, type G, halo, inside, luck, mix, nth, plus, type Point, ribbon } from './paint';
import { stone } from './wild';

/** From the shade to the moon. */
export const GRASS = ['#121d4a', '#182c60', '#1e3f74', '#255687', '#2e6f99', '#3d8cae', '#62b0cc'] as const;
/** A single blade here and there catches the moon. */
const BLADE = '#7cc4f4';
const DIRT = { edge: '#0c1233', wall: '#222c5e', low: '#46558c', base: '#6878ad', high: '#8a9bcb', sun: '#bccdf0' } as const;
const WATER = ['#081a44', '#0f356f', '#1c5c9f', '#62aee0', '#e4f6ff'] as const;
const MOON = { light: '#f4fbff', glow: '#cfeaff', spot: '#b9d6ec' } as const;
/** The moon stands over the bridge. */
const SKY = { moon: 640, shore: PLATEAU.back } as const;

/** A soft random field from 0 to 1, the same every time. */
export function noise(x: number, y: number): number {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const soft = (t: number) => t * t * (3 - 2 * t);
  const [u, v] = [soft(x - i), soft(y - j)];
  const point = (a: number, b: number) => luck(a * 57 + b * 131 + 11);
  return lerp(lerp(point(i, j), point(i + 1, j), u), lerp(point(i, j + 1), point(i + 1, j + 1), u), v);
}

/** A line beside another one. `off` is how far, to the right of its direction. */
function beside(line: readonly Point[], off: (i: number) => number): Point[] {
  return line.map(([x, y], i) => {
    const turn = angle(nth(line, i - 1), nth(line, i + 1));
    const d = off(i);
    return [x - Math.sin(turn) * d, y + Math.cos(turn) * d];
  });
}
function line(g: G, points: readonly Point[], width: number, color: string): void {
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.lineWidth = width; g.strokeStyle = color; g.stroke();
}
/** Torn like the edge of turf. */
const torn = (seed: number, size: number) => (i: number): number => (noise(i * 0.45 + seed, seed * 3) - 0.5) * size * 2;

/** What no grass grows on, in half the size of the game. Returns how bare a place is, from 0 to 1. */
export function bareGround(width: number, height: number, paint: (g: G) => void): (x: number, y: number) => number {
  const made = document.createElement('canvas');
  made.width = width / 2; made.height = height / 2;
  const g = made.getContext('2d', { willReadFrequently: true });
  if (g === null) return () => 0;
  g.lineCap = g.lineJoin = 'round';
  g.scale(0.5, 0.5); g.strokeStyle = g.fillStyle = '#fff';
  paint(g);
  const { data } = g.getImageData(0, 0, made.width, made.height);
  return (x, y) => (data[(Math.floor(y / 2) * made.width + Math.floor(x / 2)) * 4 + 3] ?? 0) / 255;
}

/** Blades of grass, from the back to the front. All of one colour in a row are painted at once. */
export function grass(g: G, { width, height }: Land, bare: (x: number, y: number) => number, meadow: (x: number, y: number) => number): void {
  const ROW = 9;
  for (let row = 0; row * ROW < height + 12; row++) {
    const paths = GRASS.map(() => new Path2D());
    for (let i = 0; i < width / 5; i++) {
      const s = row * 977 + i * 7;
      const x = i * 5 + luck(s) * 9 - 2;
      const y = row * ROW + luck(s + 1) * ROW;
      if (bare(x, Math.min(height - 1, y)) > 0.3) continue;
      const open = meadow(x, y);
      // Broad light and shade first, then every tuft by itself.
      const light = noise(x / 170, y / 80) * 0.95 + noise(x / 34 + 9, y / 17) * 0.45 - 0.16 + open * 0.16 + (luck(s + 2) - 0.5) * 0.22;
      const path = nth(paths, Math.round(clamp(light) * (GRASS.length - 1)));
      const tall = (5 + luck(s + 3) * 6) * (1 - open * 0.32) * (0.75 + noise(x / 60, y / 40 + 30) * 0.7);
      const wind = (noise(x / 90 + 4, y / 60) - 0.25) * 6;
      for (const [dx, k] of [[-2.2, 0.75], [0, 1], [2.3, 0.7]] as const) {
        const [tipX, tipY] = [x + dx * 1.7 + wind, y - tall * k];
        path.moveTo(x + dx - 1.15, y); path.quadraticCurveTo(x + dx - 0.6, y - tall * k * 0.6, tipX, tipY); path.quadraticCurveTo(x + dx + 1, y - tall * k * 0.5, x + dx + 1.15, y); path.closePath();
      }
    }
    paths.forEach((path, i) => { g.fillStyle = css(nth(GRASS, i), 0.82); g.fill(path); });
    for (let i = 0; i < width / 62; i++) {
      const s = row * 331 + i * 13 + 5;
      const [x, y] = [i * 62 + luck(s) * 62, row * ROW + luck(s + 1) * ROW];
      if (bare(clamp(x, 0, width - 1), clamp(y, 0, height - 1)) > 0.05 || luck(s + 2) > noise(x / 90 + 60, y / 50) * 1.1 - 0.12) continue;
      const tall = 8 + luck(s + 3) * 8;
      const lit = Math.floor(luck(s + 4) * 6);
      for (let n = 0; n < 6; n++) { const dx = (n - 2.5) * 1.9; brushed(g, [[x + dx, y + 1], [x + dx * 1.25, y - tall * 0.5], [x + dx * 2.3 + (luck(s + n) - 0.5) * 5, y - tall * (0.65 + luck(s * 3 + n) * 0.45)]], n === lit ? css(BLADE, 0.8) : '#070b22', 2.2, 0.75); }
    }
  }
}

/** Grass that hangs over an edge. */
export function fringe(g: G, edge: readonly Point[], every: number, tall: number, seed: number): void {
  edge.forEach(([x, y], i) => {
    if (i % every !== 0) return;
    for (let n = 0; n < 4; n++) {
      const k = luck(i * 7 + n + seed);
      const dx = (k - 0.5) * 12;
      brushed(g, [[x + dx, y + 2], [x + dx + 1, y - tall * 0.5], [x + dx + 3 + k * 4, y - tall * (0.7 + k * 0.5)]], css(nth(GRASS, 1 + Math.floor(k * 4.9)), 0.95), 2.5, 0.75);
    }
  });
}

/** Bare earth with a soft edge, worn by feet. */
export function path(g: G, points: readonly Point[], wide: number, seed: number): void {
  const way = curve(points, 10);
  const width = (grow: number) => way.map((_, i) => wide + grow + torn(seed, 3.4)(i * 1.7));
  g.fillStyle = css('#060a20', 0.5); g.fill(ribbon(way, width(9), 2).path);
  g.fillStyle = css(DIRT.wall, 0.95); g.fill(ribbon(way, width(3), 2).path);
  const top = ribbon(way, width(-2), 2);
  g.fillStyle = css(mix(DIRT.low, DIRT.base, 0.6)); g.fill(top.path);
  inside(g, top, () => {
    way.forEach(([x, y], i) => {
      const turn = angle(nth(way, i - 1), nth(way, i + 1));
      for (let n = 0; n < 3; n++) {
        const k = luck(seed + i * 5 + n);
        const [cx, cy] = plus([x, y], [(k - 0.5) * wide * 0.9, (luck(seed + i * 3 + n) - 0.5) * wide * 0.9]);
        brushed(g, [[cx - Math.cos(turn) * 11, cy - Math.sin(turn) * 11], [cx, cy], [cx + Math.cos(turn) * 11, cy + Math.sin(turn) * 11]], css(nth([DIRT.low, DIRT.base, DIRT.high, DIRT.high], Math.floor(k * 3.99)), 0.6), 4 + k * 3, 0.7);
      }
    });
  });
}

export function river(g: G, { river: points }: Land): void {
  const way = points.map(({ x, y }): Point => [x, y]);
  const wave = (k: number, size: number) => (i: number) => Math.sin(i * 0.21 + k) * size + torn(k, 1.6)(i);
  line(g, beside(way, wave(1, 2)), 78, css('#060a20', 0.5));
  line(g, beside(way, wave(2, 2)), 68, DIRT.edge);
  // The bank in the sun, and then the shadow that the other one throws on the water.
  line(g, beside(way, (i) => -3 + wave(3, 1.5)(i)), 60, DIRT.low);
  line(g, beside(way, (i) => -5 + wave(4, 1.4)(i)), 55, DIRT.high);
  line(g, beside(way, wave(5, 1.2)), 53, WATER[0]);
  line(g, beside(way, (i) => -4 + wave(6, 1.6)(i)), 43, WATER[1]);
  line(g, beside(way, (i) => -6 + wave(7, 3)(i)), 25, css(WATER[2], 0.9));
  // The current: long strokes of a brush that follow it.
  for (let n = 0; n < 190; n++) {
    const from = Math.floor(luck(n * 3) * (way.length - 30));
    const long = 10 + Math.floor(luck(n * 5) * 22);
    const off = (luck(n * 7) - 0.5) * 44;
    const flow = beside(way, (i) => off + Math.sin(i * 0.13 + n) * 3).slice(from, from + long).filter((_, i) => i % 4 === 0);
    if (flow.length < 3) continue;
    const k = n % 6;
    brushed(g, flow, css(nth([WATER[0], WATER[2], WATER[1], WATER[3], WATER[2], WATER[4]], k), k === 5 ? 0.8 : 0.55), k === 5 ? 1.5 : 2 + luck(n) * 3, 0.8);
  }
  // The moon on the water, most of it near the sea.
  for (let n = 0; n < 120; n++) {
    const [x, y] = nth(way, Math.floor(luck(n * 3 + 1) ** 3.2 * 0.9 * way.length));
    const long = 4 + luck(n * 5) * 9;
    const mid = x + (luck(n * 7 + 2) + luck(n * 11) - 1) * 24;
    brushed(g, [[mid - long, y], [mid, y - 0.8], [mid + long, y]], css(MOON.light, 0.75), 1.9, 0.8);
  }
  // Foam where it touches the land.
  for (const side of [-1, 1]) way.forEach((_, i) => {
    if (i % 5 !== 0 || luck(i + side) < 0.4) return;
    const rim = beside(way.slice(Math.max(0, i - 4), i + 8), (n) => side * (25 + Math.sin(n + i) * 1.2)).filter((_p, n) => n % 3 === 0);
    if (rim.length > 2) brushed(g, rim, css(WATER[4], 0.55 + luck(i) * 0.3), 1.8, 0.7);
  });
}

export function riverside(g: G, { river: points }: Land): void {
  points.forEach(({ x, y }, i) => {
    const side = i % 2 === 0 ? -1 : 1;
    if (i % 9 === 0) stone(g, [x + side * (28 + luck(i) * 9), y + 4], 0.55 + luck(i * 3) * 0.75, i);
    if (i % 23 === 7) for (let n = 0; n < 9; n++) {
      // Reeds, and the heavy heads of some of them.
      const [rx, lean, h] = [x - side * 33 + (luck(i + n) - 0.5) * 17, (luck(n * 3 + i) - 0.3) * 10, 17 + luck(n + i * 3) * 15];
      const reed: Point[] = [[rx, y + 5], [rx + lean * 0.3, y - h * 0.5], [rx + lean, y - h]];
      brushed(g, reed, nth(GRASS, 1 + (n % 5)), 2.4, 0.5);
      if (n % 3 === 0) { brushed(g, [[rx + lean * 0.82, y - h * 0.8], [rx + lean * 0.95, y - h * 0.96], [rx + lean * 1.1, y - h * 1.15]], '#05060f', 5, 0.3); brushed(g, [[rx + lean * 0.8 - 0.8, y - h * 0.82], [rx + lean * 0.95 - 0.8, y - h], [rx + lean * 1.08 - 0.8, y - h * 1.12]], '#5f8fc8', 1.8, 0.4); }
    }
  });
}

/** What lies over everything: shadows of clouds, mist, and the light of the moon. The village paints it, because it comes last. */
export function moonlight(g: G): void {
  const [width, height] = [1280, 720];
  g.save();
  bristles(g, [0, SKY.shore + 10, width, height], [0, 0], -0.5, 0.16);
  g.globalCompositeOperation = 'multiply';
  for (const [x, y, r, a] of [[400, 210, 200, 0.28], [60, 690, 260, 0.4], [960, 380, 260, 0.3], [1240, 640, 300, 0.42]] as const) at(g, [x, y], 0, () => { halo(g, 0, 0, r, '#33408a', a); }, 1.5, 0.6);
  const rim = g.createRadialGradient(width * 0.5, height * 0.42, 400, width * 0.5, height * 0.5, 860);
  rim.addColorStop(0, 'rgba(16, 20, 70, 0)'); rim.addColorStop(1, 'rgba(22, 28, 92, 0.5)');
  g.fillStyle = rim; g.fillRect(0, 0, width, height);
  // Your side is a little greener, and the enemy's violet.
  g.globalCompositeOperation = 'soft-light';
  g.fillStyle = blendOf(g, [0, height, width, 200], [css('#1fd0b0', 0.3), css('#4a8cff', 0.1), css('#8a5cff', 0.24)]); g.fillRect(0, SKY.shore, width, height);
  g.globalCompositeOperation = 'screen';
  at(g, [SKY.moon, SKY.shore - 74], 0, () => { halo(g, 0, 0, 620, '#6fb0f0', 0.34); }, 1.3, 0.62);
  // Mist that drifts in from the sea.
  for (let i = 0; i < 16; i++) at(g, [luck(i * 9 + 2) * width, 150 + luck(i * 11) * 540], 0, () => { halo(g, 0, 0, 90 + luck(i) * 90, '#7fb2ea', 0.16); }, 2.4, 0.3);
  g.restore();
}
