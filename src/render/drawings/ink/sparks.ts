// The pieces that the effects of a battle are made of, in ink: a dark stroke behind, the colour of the element on it, and a
// hot heart. Each has the same name, place and size as the one in drawings/sparks.ts that it replaces. Whatever is missing
// here stays as it is there.
import type { ElementType } from '../../../sim';
import { BLOOM_FRAMES, type Paint, type Picture, ROCKS } from '../sparks';
import { ink, light, M, type Material, part } from './kit';
import { at, blendOf, brushed, type Color, css, form, type G, halo, inside, luck, mix, nth, oval, type Point, ribbon, stroke, TAU } from './paint';

/** From the outside in: ink, the shade, the colour, its light and its heart. */
type Tones = readonly [Color, Color, Color, Color, Color];
const TONES: Record<ElementType, Tones> = {
  fire: ['#1c0810', '#a3131f', '#ff5014', '#ffc04a', '#fffbe6'],
  water: ['#071634', '#14489a', '#2b8fe6', '#7fdcff', '#f2fdff'],
  earth: ['#141a12', '#3b5a22', '#7fb534', '#cdf067', '#fbffe2'],
  air: ['#123545', '#2c8792', '#7fe0d2', '#d2fff4', '#ffffff'],
};

/** One stroke of the brush in every tone, each narrower than the one before. */
function layered(g: G, line: readonly Point[], width: number, tones: Tones, { from = 0, taper = 0.7 }: { from?: number; taper?: number } = {}): void {
  tones.forEach((tone, i) => { if (i >= from) brushed(g, line, css(tone), width * ([1.35, 1, 0.72, 0.42, 0.18][i] ?? 0.2), taper); });
}
const arc = (r: number, from: number, to: number, flat = 1, n = 9): Point[] => Array.from({ length: n }, (_, i): Point => { const a = from + ((to - from) * i) / (n - 1); return [Math.cos(a) * r, Math.sin(a) * r * flat]; });

// ---------- What comes out of the ground. `t` runs from 0 to 1 ----------

/** Tongues that leap up, curl, and tear off the ground. */
function flames(g: G, t: number): void {
  const grow = Math.sin(Math.min(1, t * 1.5 + 0.3) * Math.PI * 0.5);
  const gone = Math.max(0, t - 0.45) / 0.55;
  const tones = TONES.fire;
  halo(g, 0, -34, 54, '#ff7a1c', 0.5 * (1 - gone * 0.7));
  const list = [[-21, 52, 17, -7], [20, 60, 17, 8], [-10, 82, 21, -4], [11, 90, 22, 5], [0, 102, 25, 0], [-31, 30, 11, -10], [31, 32, 11, 11]] as const;
  for (const [i, tone] of tones.entries()) for (const [n, [x, tall, wide, lean]] of list.entries()) {
    const k = [1, 0.96, 0.84, 0.64, 0.42][i] ?? 1;
    const h = tall * grow * k * (0.92 + 0.08 * Math.sin(t * 9 + n * 2));
    const up = gone * (26 + luck(n) * 26);
    const sway = (a: number) => Math.sin(t * 7 + n * 1.9 - a * 3.4) * 7 * a + lean * a;
    const line = Array.from({ length: 7 }, (_, s): Point => { const a = s / 6; return [x * (1 - a * 0.25) + sway(a), -up - a * (h - up * 0.5) + 2]; });
    const w = wide * ([1.3, 1.08, 0.8, 0.48, 0.24][i] ?? 1) * (1 - gone * 0.72);
    g.fillStyle = css(tone); g.fill(ribbon(line, line.map((_, s) => w * Math.sin(Math.PI * (0.2 + 0.8 * (s / 6)) ** 0.85) + 0.1), 4).path);
    if (gone === 0) g.fill(oval(x, -w * 0.18, w * 0.4, w * 0.26).path);
  }
  for (let i = 0; i < 11; i++) {
    const a = luck(i * 3); const y = -24 - ((luck(i * 7) + t * 0.9) % 1) * 84;
    const r = (1 + luck(i) * 2.2) * (1 - t * 0.5);
    g.fillStyle = i % 2 === 0 ? '#ffd98a' : '#ff6a1c'; g.fill(oval((a - 0.5) * 66, y, r * 0.8, r * 1.3).path);
  }
}

/** Water that is thrown up in a crown. All strokes of one tone at once, so that they flow into each other. */
function splash(g: G, t: number): void {
  const rise = Math.sin((t * 0.78 + 0.2) * Math.PI);
  const open = 0.5 + t * 0.8;
  const thin = 1 - t * 0.6;
  const tones = TONES.water;
  halo(g, 0, -20, 48, '#3fb4ff', 0.4 * (1 - t));
  const list = [[-1.25, 0.46], [1.3, 0.42], [-0.85, 0.82], [0.95, 0.7], [-0.42, 0.72], [0.5, 1.08], [-0.05, 1.12], [0.24, 0.66]] as const;
  // Each one rises, bends over at its top, and hangs down a little.
  const lines = list.map(([k, h], n) => Array.from({ length: 8 }, (_, i): Point => {
    const a = i / 7;
    const over = Math.max(0, a - 0.66) / 0.34;
    return [k * (7 + a * 27 * open) + Math.sign(k) * over * over * 9 + Math.sin(a * 5 + n) * 2, 3 - 78 * h * rise * (Math.sin(a * 1.75) - over * over * 0.13)];
  }));
  for (const [i, tone] of tones.entries()) {
    const k = [1.4, 1.1, 0.8, 0.42, 0.18][i] ?? 1;
    g.fillStyle = css(tone);
    // The pool at the foot, out of which everything comes.
    if (i < 4) g.fill(oval(0, 1 - i * 1.2, (21 + t * 20) * (1 - i * 0.2), (9 - t * 4) * (1 - i * 0.18)).path);
    lines.forEach((line, n) => {
      const shift = i > 2 ? -1.4 : 0;
      const wide = (16 - Math.abs(list[n]?.[0] ?? 0) * 4) * thin * k;
      g.fill(ribbon(line.map(([x, y]): Point => [x + shift, y]), line.map((_, m) => Math.max(0.3, wide * (1 - m / 7.6) ** 0.7)), 4).path);
    });
  }
  for (let i = 0; i < 20; i++) {
    const line = lines[i % lines.length] ?? [];
    const [x, y] = nth(line, 5 + (i % 3));
    const r = (1.2 + luck(i * 3) * 2.6) * (1 - t * 0.45);
    const [dx, dy] = [x * (1 + t * 0.3) + (luck(i) - 0.5) * 17, y - 3 - luck(i * 7) * 15 * rise + t * t * 12];
    g.fillStyle = css(tones[0]); g.fill(oval(dx, dy, r * 1.3, r * 1.6).path);
    g.fillStyle = css(tones[2 + (i % 2)] ?? tones[2]); g.fill(oval(dx, dy, r, r * 1.3).path);
    if (r > 2) { g.fillStyle = css(tones[4]); g.fill(oval(dx - r * 0.3, dy - r * 0.4, r * 0.38, r * 0.5).path); }
  }
}

/** Wind in the shape of a funnel. The far side of each round is dark and lies behind. */
function whirl(g: G, t: number): void {
  const fade = Math.min(1, t * 4 + 0.45) * (1 - Math.max(0, t - 0.55) * 1.6);
  const tones = TONES.air;
  halo(g, 0, -52, 54, '#7df2e0', 0.35 * fade);
  // Many thin rounds of different length, so that it looks like air and not like a spring.
  const rounds = Array.from({ length: 17 }, (_, i) => {
    const k = (i + luck(i) * 0.7) / 17;
    const r = (6 + k * k * 30 + k * 15) * (0.74 + t * 0.4) * (0.88 + luck(i * 3) * 0.24);
    const start = t * 9 + i * 2.3;
    const middle: Point = [Math.sin(k * 3 + t * 5) * 6 * k, -3 - k * 96];
    return { k, middle, line: (from: number, to: number) => arc(r, from, to, 0.29, 9).map(([x, y]): Point => [x + middle[0], y + middle[1]]), start };
  });
  for (const { k, line, start } of rounds) { const from = Math.PI + (start % 1) * 0.8; brushed(g, line(from, from + 2.2), css(tones[1], 0.9), (2.6 + k * 4) * fade, 0.8); }
  for (const [i, tone] of tones.entries()) for (const [n, { k, line, start }] of rounds.entries()) {
    if (i === 4 && n % 2 === 0) continue;
    const from = (start % 1.5) - 0.35;
    brushed(g, line(from, from + 1.5 + luck(n) * 1.1), css(tone, i === 0 ? 0.75 : 0.95), (2.6 + k * 4.4) * fade * ([1.9, 1.4, 1, 0.55, 0.26][i] ?? 1), 0.9);
  }
  for (let i = 0; i < 9; i++) { const a = t * 8 + i * 2.1; const k = luck(i * 3); const r = 20 + k * 30; at(g, [Math.cos(a) * r, -12 - k * 84 + Math.sin(a) * r * 0.3], a * 2, () => { g.fillStyle = css(i % 3 === 0 ? '#ea6430' : i % 3 === 1 ? '#8ba24a' : '#123545', fade); g.fill(form([[-4.5, 0, true], [0, -2.2], [4.5, 0, true], [0, 2.2]]).path); }); }
}

// ---------- Stone ----------

/** A piece of stone with flat faces, lit from the upper left, with a line of ink around it. */
function faceted(g: G, corners: readonly Point[], middle: Point, line: number, moss = false): void {
  const whole = form(corners.map(([x, y]) => [x, y, true] as const));
  g.lineJoin = 'round'; g.lineWidth = line; g.strokeStyle = '#10101c'; g.stroke(whole.path);
  const turn = (p: Point) => Math.atan2(p[1] - middle[1], p[0] - middle[0]);
  corners.forEach((a, i) => {
    const b = nth(corners, (i + 1) % corners.length);
    const face = turn([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
    const lit = (Math.cos(face + 2.25) + 1) / 2;
    g.fillStyle = mix2('#34364a', moss && lit > 0.55 ? '#b5d05a' : '#e2e3db', lit * lit); g.fill(form([[...a, true], [...b, true], [...middle, true]]).path);
  });
}
const mix2 = (a: Color, b: Color, k: number): string => css(mix(a, b, k));

/** Slabs that break out of the ground together, with light in the cracks between them. */
function slabs(i: number): Paint {
  return (g) => {
    const tip = -74 - i * 9;
    const lean = (i - 1) * 8;
    halo(g, 0, -4, 30, '#b9ff5c', 0.75);
    const back: Point[] = [[-25, 5], [-28 - lean * 0.3, -24], [-17, tip * 0.56], [-7, -22], [-7, 5]];
    faceted(g, back, [-17, -18], 3.4);
    faceted(g, [[9, 6], [8, -18], [21 + lean * 0.3, tip * 0.44], [28, -14], [26, 6]], [18, -13], 3.4);
    const main: Point[] = [[-15, 7], [-17, -28], [-9 + lean * 0.5, tip * 0.82], [lean, tip], [10 + lean * 0.4, tip * 0.74], [16, -24], [14, 7]];
    faceted(g, main, [1 + lean * 0.3, tip * 0.42], 4, true);
    inside(g, form(main.map(([x, y]) => [x, y, true] as const)), () => {
      for (const [line, w] of [[[[-3, 8], [3, -12], [-5, -24], [1, -40]], 3], [[[3, -12], [11, -22]], 2]] as [Point[], number][]) { stroke(g, line, '#1c2c14', w + 2.6, false); stroke(g, line, '#c8ff62', w, false); }
      for (let n = 0; n < 10; n++) brushed(g, [[-12 + luck(n) * 22 + lean * 0.6, tip * 0.78 + luck(n * 3) * 10], [-11 + luck(n) * 22 + lean * 0.5, tip * 0.7 + luck(n * 3) * 10], [-11 + luck(n) * 22, tip * 0.6 + luck(n * 3) * 12]], css(nth(['#3b6133', '#6d9c3c', '#b5d05a'], n)), 4, 0.7);
    });
    // The earth that it broke through.
    for (let n = 0; n < 7; n++) { const x = -27 + n * 9; faceted(g, [[x - 5, 8], [x - 3, 2 - luck(n + i) * 4], [x + 3, 1 - luck(n) * 3], [x + 5, 8]], [x, 4], 1.6); }
  };
}

// ---------- What flies ----------

function shard(element: ElementType): Paint {
  const tones = TONES[element];
  return (g) => {
    if (element === 'earth') { faceted(g, [[-9, 3], [-6, -7], [4, -9], [11, -1], [5, 8], [-4, 8]], [1, -1], 2.6, true); return; }
    if (element === 'fire') { layered(g, [[-13, 2], [-4, -1], [5, 1], [14, -1]], 12, tones, { taper: 0.9 }); return; }
    if (element === 'water') {
      for (const [n, tone] of tones.entries()) { const k = [1.2, 1, 0.8, 0.5, 0.24][n] ?? 1; g.fillStyle = css(tone); g.fill(form([[-13 * k, 0, true], [0, -5.4 * k], [8 * k, -4 * k], [10 * k, 0], [8 * k, 4 * k], [0, 5.4 * k]]).path); }
      return;
    }
    layered(g, [[-13, 4], [-5, -4], [5, -5], [11, 1], [6, 5]], 6, tones);
  };
}
const streak = (element: ElementType): Paint => (g) => { layered(g, [[-22, 0], [-6, 0.6], [10, -0.4], [22, 0]], 7, TONES[element], { taper: 1 }); };

/** Ink that bursts from one point: long and short strokes, never the same twice. An open one leaves its middle free. */
function spatter(g: G, tones: Tones, size: number, spokes: number, isOpen = false): void {
  for (const [n, tone] of tones.entries()) {
    const k = [1, 0.93, 0.8, 0.58, 0.34][n] ?? 1;
    g.fillStyle = css(tone);
    for (let i = 0; i < spokes; i++) {
      const a = ((i + (luck(i * 3) - 0.5) * 0.6) / spokes) * TAU;
      const far = size * (0.6 + luck(i * 7) * 0.4) * k;
      const near = size * (isOpen ? 0.3 + n * 0.035 + luck(i * 5) * 0.1 : 0.12);
      const w = size * (isOpen ? 0.1 + luck(i) * 0.07 : 0.17 + luck(i) * 0.1) * ([1.25, 1, 0.75, 0.45, 0.25][n] ?? 1);
      const along = (r: number, off: number): Point => [Math.cos(a) * r - Math.sin(a) * off, Math.sin(a) * r + Math.cos(a) * off];
      g.fill(form([isOpen ? [...along(near, 0), true] : along(near, -w * 0.5), along(far * 0.5, -w * 0.62), [...along(far, 0), true], along(far * 0.5, w * 0.62), isOpen ? [...along(near, 0), true] : along(near, w * 0.5)]).path);
    }
    if (!isOpen) g.fill(oval(0, 0, size * 0.34 * k).path);
  }
  for (let i = 0; i < 9; i++) { const a = i * 2.4; const r = size * (0.78 + luck(i) * 0.18); g.fillStyle = css(nth(tones, i % 4)); g.fill(oval(Math.cos(a) * r, Math.sin(a) * r, size * 0.03 * (1 + luck(i * 3)), size * 0.022, a).path); }
}

/** Three sweeps of a dry brush instead of a closed circle, which would look like a target marker. */
function ring(element: ElementType): Paint {
  const tones = TONES[element];
  return (g) => {
    for (const [start, long, r] of [[0.3, 2.2, 52], [2.6, 1.7, 55], [4.5, 1.6, 50]] as const) {
      layered(g, arc(r, start, start + long), 10, tones);
      for (let i = 0; i < 4; i++) brushed(g, arc(r - 7 + i * 4.4, start + 0.25 + luck(i + r) * 0.4, start + long + 0.15 + luck(i) * 0.3), css(nth(tones, 1 + (i % 3)), 0.9), 1.9, 0.8);
    }
  };
}

/** One of three wings of bone that spin around 0,0, like the disc in the hand of a Wind Slinger. */
function wing(element: ElementType): Paint {
  const tones = TONES[element];
  return (g) => {
    brushed(g, arc(30, 0.5, -1.5), css(tones[2], 0.55), 7, 0.9);
    light.color = tones[3];
    part(g, form([[-3, -6], [9, -15], [22, -16], [36, -5, true], [28, -3], [19, 2], [9, 7], [0, 7]]), M.BONE, { drop: 0, size: 0.5, paint: () => { brushed(g, [[6, -6], [18, -10], [33, -6]], css(tones[2]), 5, 0.6); } });
    stroke(g, [[-3, -6], [9, -15], [22, -16], [36, -5]], css(tones[0]), 2.4); brushed(g, [[8, -15], [22, -16.5], [36, -5]], css(tones[4]), 2.2, 0.6);
  };
}

/** A spear of the element, pointing forward from 0,0. */
function jet(element: ElementType): Paint {
  const tones = TONES[element];
  return (g) => {
    layered(g, [[-62, 0], [-20, 0.5], [22, -0.5], [62, 0]], 20, tones, { taper: 0.8 });
    for (let i = 0; i < 9; i++) { const y = (i / 8 - 0.5) * 21; const from = -60 + luck(i) * 46; brushed(g, [[from, y], [from + 30, y * 0.8], [30 - Math.abs(y), y * 0.35]], css(nth(tones, i % 5), 0.95), 2.6, 0.8); }
  };
}

// ---------- Dust, splinters and things ----------

/** A puff that is painted with short round strokes, light above and dark below. */
function puff(dark: Color, main: Color, high: Color, size: number): Paint {
  return (g) => {
    for (const [pass, tone] of [dark, main, high].entries()) for (let i = 0; i < 26 - pass * 7; i++) {
      const a = luck(i * 3 + pass * 50) * TAU; const r = Math.sqrt(luck(i * 7 + pass * 20)) * size * (0.78 - pass * 0.14);
      const [x, y] = [Math.cos(a) * r - pass * size * 0.08, Math.sin(a) * r - pass * size * 0.13];
      const w = size * (0.34 - pass * 0.07) * (0.7 + luck(i) * 0.5);
      brushed(g, [[x - w * 0.8, y + w * 0.3], [x, y - w * 0.3], [x + w * 0.8, y + w * 0.35]], css(tone, pass === 0 ? 0.5 : 0.6), w, 0.5);
    }
  };
}
const splinter = (m: Material, corners: readonly Point[]): Paint => (g) => { light.color = '#ffd9a0'; const s = form(corners.map(([x, y]) => [x, y, true] as const)); g.lineJoin = 'round'; g.lineWidth = 2.6; g.strokeStyle = '#120c16'; g.stroke(s.path); part(g, s, m, { drop: 0, size: 0.25, turn: 0, grain: 1 }); };

/** The spear of a Tide Spear, falling with its blade down. Its tip is 53 below 0,0. */
const spear = (stuck: boolean): Paint => (g) => {
  light.color = '#a8e6ff';
  part(g, ribbon([[0, -56], [0, 20]], [4.4, 5.4]), M.WOOD, { drop: 0, size: 0.3, turn: 1.5, grain: 1 });
  for (const [y, m] of [[-46, M.DEEP], [-41, M.DEEP], [-18, M.RED], [-13, M.RED], [10, M.ROPE], [15, M.ROPE]] as const) part(g, oval(0, y, 4, 2.2), m, { drop: 0, size: 0.16, grain: 0 });
  const low = stuck ? 41 : 54;
  const blade = form([[-4, 14], [-15, 9], [-21, -1, true], [-17, 17], [-8, 27], [stuck ? -4 : 0, low, true], [stuck ? 4 : 0, low, true], [6, 26], [5, 14]]);
  g.lineWidth = 3; g.lineJoin = 'round'; g.strokeStyle = '#06142e'; g.stroke(blade.path);
  g.fillStyle = blendOf(g, [-18, 10, 8, 24], ['#ffffff', '#7fdcff', '#2274cc', '#0c2a66']); g.fill(blade.path);
  brushed(g, [[-1.5, 15], [-2, 30], [0, low - 3]], '#ffffff', 2, 0.6);
  if (!stuck) return;
  for (let i = 0; i < 8; i++) { const x = -16 + i * 4.6; brushed(g, [[x * 0.5, 47], [x * 0.9, 43 - luck(i) * 5], [x * 1.25, 47]], i % 2 === 0 ? '#4b3634' : '#a07a57', 6, 0.6); }
};

function feather(g: G): void {
  light.color = '#c9fff2';
  const s = form([[-17, 3, true], [-8, -4.5], [7, -6.5], [18, -1, true], [8, 4], [1, 2.4, true], [-3, 5], [-10, 5]]);
  g.lineWidth = 2; g.strokeStyle = '#0d2230'; g.stroke(s.path);
  part(g, s, M.PLUME, { drop: 0, size: 0.3, turn: 0.3, paint: () => { brushed(g, [[6, -2], [14, -2], [24, -1]], ink(M.TIP.base), 11, 0.3); } });
  stroke(g, [[-20, 4], [-4, 0.6], [15, -1]], '#ffffff', 1.2);
}

/** Water on the ground, seen from the side. */
function puddle(g: G): void {
  const shape = form([[-46, 1], [-30, -8], [-4, -7], [14, -11], [40, -6], [47, 3], [26, 9], [2, 7], [-22, 11]]);
  g.fillStyle = css('#0b2048', 0.95); g.fill(shape.path);
  inside(g, shape, () => {
    for (let i = 0; i < 16; i++) { const [x, y] = [-44 + luck(i) * 72, -8 + luck(i * 3) * 17]; brushed(g, [[x, y], [x + 11, y - 1.2], [x + 24, y + 0.6]], css(nth(['#14489a', '#2b8fe6', '#1d6cc0', '#7fdcff'], i)), 3 - (i % 4) * 0.4, 0.8); }
    brushed(g, [[-30, -5], [-8, -5], [12, -8]], '#f2fdff', 2, 0.7); brushed(g, [[12, 3], [26, 1], [38, 2]], '#bff0ff', 1.8, 0.7);
  });
}

const leaf: Paint = (g) => {
  const s = form([[-13, 1, true], [-3, -7], [8, -5], [14, 1, true], [5, 7], [-5, 6]]);
  g.lineWidth = 2; g.strokeStyle = '#14281c'; g.stroke(s.path);
  light.color = '#f4ffc0';
  part(g, s, M.MOSS, { drop: 0, size: 0.3, turn: 0.2 }); stroke(g, [[-12, 1], [0, -0.6], [12, 1]], '#e6f8a8', 1.2);
};
const ash: Paint = (g) => { g.fillStyle = '#ff8a2e'; g.fill(form([[-8, 1, true], [-4, -6, true], [3, -5], [8, 0, true], [3, 6], [-3, 4, true]]).path); g.fillStyle = '#1f1219'; g.fill(form([[-5.5, 1, true], [-2, -4, true], [3, -3], [5.5, 0, true], [2, 3.4], [-2, 2, true]]).path); };

const BLOOMS = { fire: flames, water: splash, air: whirl } as const;
const SHOTS: Tones = ['#1d0d12', '#8a3a12', '#ffae2c', '#ffe08a', '#fffdf0'];

export const INK_PICTURES: readonly Picture[] = [
  ...(['fire', 'water', 'earth', 'air'] as const).flatMap((element): Picture[] => [
    { name: `${element}-shard`, width: 34, height: 26, paint: shard(element) },
    { name: `${element}-streak`, width: 50, height: 16, paint: streak(element) },
    { name: `${element}-star`, width: 102, height: 102, paint: (g) => { spatter(g, TONES[element], 48, 13); } },
    { name: `${element}-ring`, width: 134, height: 134, paint: ring(element) },
    { name: `${element}-blade`, width: 84, height: 84, paint: wing(element) },
    { name: `${element}-jet`, width: 132, height: 34, paint: jet(element) },
  ]),
  ...Object.entries(BLOOMS).flatMap(([element, paint]) => Array.from({ length: BLOOM_FRAMES }, (_, i): Picture => ({ name: `${element}-bloom${i}`, width: 124, height: 236, paint: (g) => { paint(g, i / (BLOOM_FRAMES - 1)); } }))),
  ...Array.from({ length: ROCKS }, (_, i): Picture => ({ name: `rock${i}`, width: 70, height: 204, paint: slabs(i) })),
  { name: 'pop', width: 230, height: 230, paint: (g) => { spatter(g, SHOTS, 108, 15, true); } },
  { name: 'spear', width: 50, height: 120, paint: spear(false) },
  { name: 'spear-stuck', width: 50, height: 120, paint: spear(true) },
  { name: 'feather', width: 46, height: 22, paint: feather },
  { name: 'puddle', width: 104, height: 32, paint: puddle },
  { name: 'rubble', width: 32, height: 28, paint: (g) => { faceted(g, [[-10, 4], [-7, -7], [4, -9], [12, -1], [6, 8], [-5, 8]], [1, -1], 2.6); } },
  { name: 'ash', width: 20, height: 16, paint: ash },
  { name: 'dust', width: 56, height: 56, paint: puff('#7d6148', '#c9a87a', '#efdcb2', 25) },
  { name: 'step-dust', width: 60, height: 62, paint: puff('#7d6148', '#d4b88a', '#f7e9c8', 27) },
  { name: 'smoke', width: 56, height: 56, paint: puff('#120c18', '#372b42', '#6d5b74', 25) },
  { name: 'wood', width: 36, height: 20, paint: splinter(M.WOOD, [[-15, -3], [11, -6], [15, 2], [4, 3], [-12, 6]]) },
  { name: 'bone', width: 36, height: 24, paint: splinter(M.BONE, [[-14, 3], [-6, -7], [14, -5], [4, 7]]) },
  { name: 'leaf', width: 32, height: 20, paint: leaf },
];
