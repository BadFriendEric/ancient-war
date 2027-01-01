// The island at night. A huge moon stands over the sea behind it, and everything on the land is blue and ink, so that fire,
// bone and glowing eyes are the only warm things. The road is pale sand, because dark figures fight on it.
import { clamp, lerp } from '../draw';
import type { Land } from '../land';
import { angle, at, blendOf, bristles, brushed, css, curve, form, type G, halo, inside, luck, mix, nth, oval, plus, type Point, ribbon, stroke, TAU } from './paint';
import { bush, ribs, stone, tree } from './wild';

/** From the shade to the moon. */
const GRASS = ['#121d4a', '#182c60', '#1e3f74', '#255687', '#2e6f99', '#3d8cae', '#62b0cc'] as const;
/** A single blade here and there catches the moon. */
const BLADE = '#7cc4f4';
const DIRT = { edge: '#0c1233', wall: '#222c5e', low: '#46558c', base: '#6878ad', high: '#8a9bcb', sun: '#bccdf0' } as const;
const WATER = ['#081a44', '#0f356f', '#1c5c9f', '#62aee0', '#e4f6ff'] as const;
const MOON = { light: '#f4fbff', glow: '#cfeaff', spot: '#b9d6ec' } as const;
/** The moon stands where the river meets the sea. `sea` is the horizon, and `shore` where the land begins. */
const SKY = { moon: 752, sea: 56, shore: 92 } as const;

/** In the woods of the enemy, where nothing else stands. */
const BONES: Point = [1064, 628];

/** A soft random field from 0 to 1, the same every time. */
function noise(x: number, y: number): number {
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
function bareGround(width: number, height: number, paint: (g: G) => void): (x: number, y: number) => number {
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
function grass(g: G, { width, height }: Land, bare: (x: number, y: number) => number, meadow: (x: number, y: number) => number): void {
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
function fringe(g: G, edge: readonly Point[], every: number, tall: number, seed: number): void {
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
function path(g: G, points: readonly Point[], wide: number, seed: number): void {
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

function river(g: G, { river: points }: Land): void {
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

function riverside(g: G, { river: points, road, roadWidth }: Land): void {
  points.forEach(({ x, y }, i) => {
    if (y < SKY.shore + 16 || road.some((p) => Math.hypot(p.x - x, p.y - y) < roadWidth * 0.5 + 24)) return;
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

function road(g: G, land: Land): void {
  const way = land.road.map(({ x, y }): Point => [x, y]);
  const w = land.roadWidth;
  const edge = (side: number, off: number, seed: number) => beside(way, (i) => side * (w / 2 + off) + torn(seed, 2.6)(i));
  const strip = (off: number, seed: number) => {
    const shape = new Path2D();
    for (const [x, y] of [...edge(-1, off, seed), ...edge(1, off, seed + 5).reverse()]) shape.lineTo(x, y);
    shape.closePath();
    return shape;
  };
  // It lies a little lower than the grass, after so many battles.
  g.fillStyle = css('#060a20', 0.45); g.fill(strip(12, 1));
  g.fillStyle = DIRT.edge; g.fill(strip(6, 2));
  g.fillStyle = DIRT.wall; g.fill(strip(3, 3));
  const floor = strip(0, 4);
  g.fillStyle = DIRT.base; g.fill(floor);
  g.save(); g.clip(floor);
  line(g, beside(way, () => 4), w * 0.5, css(DIRT.high, 0.4));
  // Dust in strokes along the road, the light ones in its middle.
  way.forEach(([x, y], i) => {
    const turn = angle(nth(way, i - 1), nth(way, i + 1));
    for (let n = 0; n < 7; n++) {
      const [a, b] = [luck(i * 11 + n), luck(i * 17 + n * 3)];
      const off = (a - 0.5) * w;
      const long = 9 + b * 20;
      const [cx, cy] = [x - Math.sin(turn) * off + (b - 0.5) * 6, y + Math.cos(turn) * off];
      const k = clamp(1 - Math.abs(off) / (w * 0.5)) * 0.65 + b * 0.5;
      brushed(g, [[cx - Math.cos(turn) * long, cy - Math.sin(turn) * long], [cx, cy + (a - 0.5) * 2], [cx + Math.cos(turn) * long, cy + Math.sin(turn) * long]], css(k > 0.85 ? DIRT.sun : k > 0.5 ? DIRT.high : k > 0.3 ? DIRT.base : DIRT.low, 0.42), 3 + b * 5, 0.8);
    }
  });
  // Two ruts, with a shadow on the side of the sun and light on the other.
  for (const off of [-17, 15]) {
    const rut = (d: number) => beside(way, (i) => off + d + torn(off + 40, 2.4)(i));
    line(g, rut(0), 9, css(DIRT.low, 0.5)); line(g, rut(-3), 3.2, css(DIRT.wall, 0.6)); line(g, rut(5), 2, css(DIRT.sun, 0.55));
  }
  // The shadow of the upper edge.
  line(g, edge(-1, -1, 3), 9, css(DIRT.edge, 0.35)); line(g, edge(-1, 1, 3), 5, css(DIRT.edge, 0.6));
  line(g, edge(1, -3, 7), 2.6, css(DIRT.sun, 0.5));
  // Cracks, footprints of large things, and pebbles.
  way.forEach(([x, y], i) => {
    const off = (luck(i * 13) - 0.5) * w * 0.84;
    const [px, py] = [x + (luck(i) - 0.5) * 8, y + off];
    if (i % 7 === 0) { const a = luck(i) * TAU; const crack: Point[] = [[px, py], [px + Math.cos(a) * 7, py + Math.sin(a) * 3], [px + Math.cos(a + 0.5) * 13, py + Math.sin(a + 0.5) * 6]]; stroke(g, crack, css(DIRT.wall, 0.75), 1.2, false); }
    if (i % 11 === 3) for (const [dx, dy, r] of [[0, 0, 3.6], [4.6, -2.6, 1.5], [5.6, 0, 1.6], [4.6, 2.6, 1.5]] as const) { g.fillStyle = css(DIRT.wall, 0.5); g.fill(oval(px + dx, py + dy, r, r * 0.72).path); }
    if (i % 3 === 0) { const r = 1 + luck(i * 7) * 2; g.fillStyle = css(DIRT.edge, 0.7); g.fill(oval(px + 1.3, py + 1, r * 1.2, r * 0.8).path); g.fillStyle = luck(i * 5) > 0.5 ? '#dbe8ff' : '#8c9ac4'; g.fill(oval(px, py, r, r * 0.72).path); }
  });
  g.restore();
  // Where a path arrives, feet have worn the grass away.
  const mouths = land.paths.map(([from, to], i) => ({ x: to.x, y: to.y + (from.y < to.y ? -1 : 1) * (w / 2 + 1), i }));
  const isMouth = ([x, y]: Point) => mouths.some((mouth) => Math.hypot(mouth.x - x, mouth.y - y) < 17);
  for (const { x, y, i } of mouths) for (let n = 0; n < 34; n++) {
    const [a, b] = [luck(i * 50 + n), luck(i * 50 + n * 3 + 1)];
    const [cx, cy] = [x + (a - 0.5) * 24, y + (b - 0.5) * 20];
    brushed(g, [[cx - 6, cy - 4 + a * 8], [cx, cy], [cx + 6, cy + 4 - a * 8]], css(nth([DIRT.base, DIRT.low, DIRT.high], n % 3), 0.7), 5, 0.7);
  }
  fringe(g, edge(-1, 2, 3).filter((p) => !isMouth(p)), 1, 9, 5);
  fringe(g, edge(1, 8, 7).filter((p) => !isMouth(p)), 1, 13, 90);
  way.forEach(([x, y], i) => { if (i % 29 === 9) stone(g, [x, y + (i % 2 === 0 ? -1 : 1) * (w / 2 + 9) + 4], 0.55 + luck(i) * 0.5, i); });
}

/** Planks that were lashed onto the ribs of a beast. */
function bridge(g: G, { bridge: { at: place, angle: turn }, roadWidth }: Land): void {
  at(g, [place.x, place.y], turn, () => {
    const half = roadWidth / 2 + 6;
    halo(g, 4, half + 12, 84, '#04101e', 0.8);
    g.fillStyle = '#05071a'; g.fill(form([[-62, -half - 3, true], [62, -half - 3, true], [62, half + 6, true], [-62, half + 6, true]]).path);
    for (let i = 0; i < 12; i++) {
      const [x, up, low] = [-62 + i * 10.4, luck(i) * 6, luck(i + 40) * 6];
      const plank = form([[x, -half - up, true], [x + 9.4, -half - up + 1, true], [x + 9.2, half + low, true], [x + 0.4, half + low - 1, true]]);
      const tone = luck(i * 7);
      g.fillStyle = blendOf(g, [x, -half, x + 3, half], [mix('#7f7f9f', '#686c96', tone), mix('#4d5080', '#414676', tone), '#1f2450']); g.fill(plank.path);
      inside(g, plank, () => {
        for (let n = 0; n < 6; n++) { const gx = x + 1 + n * 1.6; brushed(g, [[gx, -half + luck(i + n) * 14], [gx + 0.8, luck(i * n) * 10], [gx, half - luck(n * 3 + i) * 20]], css(n % 2 === 0 ? '#10153a' : '#a9bbe4', 0.4), 1.1, 0.5); }
        line(g, [[x + 0.6, -half - 8], [x + 0.9, half + 8]], 1.5, css('#c4d8fa', 0.7)); line(g, [[x + 9, -half - 8], [x + 8.8, half + 8]], 1.6, css('#070a20', 0.85));
      });
      for (const y of [-half + 8, half - 9]) for (const dy of [-1.6, 1.6]) stroke(g, [[x + 1, y + dy - 1], [x + 8.6, y + dy + 1]], '#b3bcdc', 1.7);
    }
    const bone = (points: readonly Point[], widths: readonly number[]): void => {
      g.fillStyle = '#070a1e'; g.fill(ribbon(points, widths.map((v) => v + 2.4)).path);
      const shape = ribbon(points, widths);
      g.fillStyle = '#b9c3dc'; g.fill(shape.path);
      inside(g, shape, () => { brushed(g, points.map(([x, y]): Point => [x + 2, y + 2.8]), css('#36407a', 0.75), 6, 0.3); brushed(g, points.map(([x, y]): Point => [x - 1.4, y - 2]), css('#f7fbff', 0.95), 2.8, 0.4); });
    };
    for (const y of [-half - 1, half + 2]) {
      for (const x of [-60, 62]) bone([[x, y + 11], [x * 1.1, y - 8], [x * 1.02, y - 26], [x * 0.82, y - 38]], [12, 10, 7, 1]);
      bone([[-70, y + 4], [-20, y - 4], [24, y - 4], [72, y + 5]], [8, 10, 10, 8]);
      for (const x of [-60, -26, 28, 62]) for (let n = 0; n < 4; n++) stroke(g, [[x + n * 2.3 - 5, y - 7 + Math.abs(x) * 0.06], [x + n * 2.3 - 3, y + 6 + Math.abs(x) * 0.06]], n % 2 === 0 ? '#3a3f6c' : '#8d92ba', 2.1);
    }
  });
}

/** Beyond the land: the sea, the islands on the horizon, and the moon above them. */
function sea(g: G, { width }: Land): void {
  const shore = Array.from({ length: 65 }, (_, i): Point => [i * 20, SKY.shore + (noise(i * 0.35 + 3, 8) - 0.5) * 22 + Math.sin(i * 0.5) * 2]);
  const all = (off: number): Path2D => {
    const shape = new Path2D();
    shape.moveTo(-9, -9);
    for (const [x, y] of curve(shore, 4)) shape.lineTo(x, y + off);
    shape.lineTo(width + 9, -9); shape.closePath();
    return shape;
  };
  g.fillStyle = css('#060a20', 0.6); g.fill(all(9));
  g.fillStyle = DIRT.low; g.fill(all(6));
  g.fillStyle = DIRT.high; g.fill(all(3));
  g.save(); g.clip(all(0));
  g.fillStyle = blendOf(g, [0, 0, 0, SKY.sea], ['#16245a', '#3f6ba8', '#86b2d0']); g.fillRect(0, 0, width, SKY.sea + 2);
  halo(g, SKY.moon, 16, 330, MOON.glow, 0.8);
  g.fillStyle = MOON.light; g.fill(oval(SKY.moon, 10, 62).path);
  for (const [x, y, r] of [[-24, 8, 12], [20, 20, 15], [30, -10, 8]] as const) { g.fillStyle = css(MOON.spot, 0.6); g.fill(oval(SKY.moon + x, 10 + y, r).path); }
  for (let i = 0; i < 16; i++) { const [x, y] = [luck(i * 9) * width, 8 + luck(i * 11) * 32]; brushed(g, [[x - 90, y + 3], [x, y - 2], [x + 100, y + 1]], css(i % 3 === 0 ? '#a9cbe6' : '#0e1740', 0.34), 4 + luck(i) * 9, 0.9); }
  for (const [high, color, seed] of [[30, '#2a4a86', 21], [18, '#121f4c', 5]] as const) {
    const tops = Array.from({ length: 27 }, (_, i): Point => [i * 52 - 30, SKY.sea + 2 - high * clamp(noise(i * 0.55 + seed, seed) * 1.9 - 0.55)]);
    g.fillStyle = color; g.fill(form([...tops, [width + 60, SKY.sea + 4, true], [-60, SKY.sea + 4, true]]).path);
  }
  g.fillStyle = blendOf(g, [0, SKY.sea, 0, SKY.shore + 8], ['#3b78b4', '#1d4f92', '#0f356f']); g.fillRect(0, SKY.sea, width, 60);
  // Glitter below the moon, and single waves everywhere else.
  for (let i = 0; i < 330; i++) {
    const near = i < 190;
    const y = SKY.sea + 2 + luck(i * 3) * (SKY.shore - SKY.sea + 10);
    const k = (y - SKY.sea) / 40;
    const x = near ? SKY.moon + (luck(i * 7) + luck(i * 5) - 1) * (70 + k * 90) : luck(i * 7) * width;
    const long = (5 + luck(i) * 14) * (0.6 + k * 0.7);
    brushed(g, [[x - long, y], [x, y - 0.7], [x + long, y]], css(near ? MOON.light : i % 3 === 0 ? WATER[3] : WATER[1], near ? 0.8 : 0.55), 1 + k * 1.1, 0.8);
  }
  for (const [off, a] of [[-1, 0.9], [-7, 0.4]] as const) for (let i = 0; i < 64; i++) if (luck(i + off) > 0.25) {
    const [[ax, ay], [bx, by]] = [nth(shore, i), nth(shore, i + 1)];
    brushed(g, [[ax - 3, ay + off], [(ax + bx) / 2, (ay + by) / 2 + off - 1.5], [bx + 3, by + off]], css(WATER[4], a), 2.4, 0.6);
  }
  g.restore();
  fringe(g, curve(shore, 2).map(([x, y]): Point => [x, y + 13]).filter(([x]) => Math.abs(x - SKY.moon + 38) > 56), 1, 9, 44);
}

export function paintInkLand(g: G, land: Land): void {
  const { width, height, meadow: { x: mx, y: my, width: mw, height: mh } } = land;
  g.lineCap = g.lineJoin = 'round';
  const ways = land.paths.map(([from, to]): Point[] => [[from.x, from.y + 14], [(from.x + to.x) / 2 + 7, (from.y + to.y) / 2], [to.x, to.y]]);
  const spread = (x: number, y: number) => Math.hypot((x - mx - mw / 2) / (mw * 0.52), (y - my - mh / 2) / (mh * 0.55));
  const open = (x: number, y: number) => clamp((1.06 - spread(x, y)) * 5);
  const bare = bareGround(width, height, (m) => {
    line(m, land.road.map(({ x, y }): Point => [x, y]), land.roadWidth + 10, '#fff');
    line(m, land.river.map(({ x, y }): Point => [x, y]), 64, '#fff');
    for (const way of ways) line(m, curve(way), 24, '#fff');
    m.fillRect(0, 0, width, SKY.shore - 6);
  });

  g.fillStyle = blendOf(g, [0, 0, 300, height], [GRASS[3], GRASS[2], GRASS[2]]); g.fillRect(0, 0, width, height);
  grass(g, land, bare, open);
  // Small flowers that open at night, in drifts.
  for (let i = 0; i < 520; i++) {
    const [x, y] = [luck(i * 3) * width, SKY.shore + 14 + luck(i * 7 + 1) * (height - 104)];
    if (noise(x / 70 + 50, y / 44) < 0.62 || bare(x, y) > 0.05 || x > 1080) continue;
    const color = nth(['#dcecff', '#8f86e6', '#58c8d4', '#a9c4ff'], Math.floor(noise(x / 120, y / 90 + 7) * 3.99));
    g.fillStyle = css('#060a20', 0.5); g.fill(oval(x + 0.8, y + 1.6, 2, 1).path);
    for (let n = 0; n < 4; n++) { const a = (n / 4) * TAU + i; g.fillStyle = color; g.fill(oval(x + Math.cos(a) * 1.3, y + Math.sin(a) * 1, 1.15, 0.95).path); }
  }
  river(g, land);
  for (const [i, way] of ways.entries()) { path(g, way, 24, i * 31 + 3); }
  road(g, land);
  ways.forEach((way, i) => {
    const { x, y } = land.paths[i]?.[1] ?? { x: 0, y: 0 };
    for (const side of [-1, 1]) fringe(g, beside(curve(way, 10), () => side * 14).filter((p) => Math.abs(p[1] - y) > land.roadWidth / 2 + 12 && Math.hypot(p[0] - x, 0) < 90), 2, 9, i * 7 + side);
  });
  sea(g, land);
  riverside(g, land);
  bridge(g, land);

  // Woods, from the back to the front, with old bones between them.
  const things: { y: number; paint: () => void }[] = land.trees.filter(({ x, y }) => Math.abs(x - BONES[0]) > 88 || y < BONES[1] - 46 || y > BONES[1] + 62).map(({ x, y }, i) => ({ y, paint: () => {
    const size = 0.72 + luck(i * 5) * 0.3;
    if (i % 11 === 4) { stone(g, [x - 4, y + 8], 1.3 + luck(i) * 0.5, i, true); stone(g, [x + 11, y + 12], 0.7, i + 1); return; }
    if (i % 9 === 2) { bush(g, [x, y + 9], 1 + luck(i) * 0.25, i); return; }
    tree(g, [x, y + 9], size, i);
  } }));
  things.push({ y: BONES[1], paint: () => { ribs(g, BONES, 1.1); } });
  for (const { paint } of things.sort((a, b) => a.y - b.y)) paint();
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
  at(g, [SKY.moon - 20, 110], 0, () => { halo(g, 0, 0, 620, '#6fb0f0', 0.34); }, 1.3, 0.62);
  // Mist that drifts in from the sea.
  for (let i = 0; i < 16; i++) at(g, [luck(i * 9 + 2) * width, 150 + luck(i * 11) * 540], 0, () => { halo(g, 0, 0, 90 + luck(i) * 90, '#7fb2ea', 0.16); }, 2.4, 0.3);
  g.restore();
}
