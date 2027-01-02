// The creatures that answer a dance, and the circle that calls them. Simple on purpose: one clear shape and one colour
// each, with a walk and an attack that are easy to read. The art phase of docs/experiments/RITUAL.md comes later.
import type { Movement } from '../../bake';
import { clamp, lerp } from '../draw';
import { STRIKE } from '../poses';
import { blob, both, Brush, CLOTHS, cycle, DARK, disc, type Glow, luck, type Point, poly, TAU, tube, wave } from './brush';
import { monolith } from './parts';

type G = CanvasRenderingContext2D;
/** `arrive` and `fall` happen once. The fall is also how a creature leaves. */
export type Act = 'idle' | 'walk' | 'attack' | 'arrive' | 'fall';

const ICE = { light: '#e9fcff', main: '#9fe0f8', mid: '#62b9ea', dark: '#3b82c6' };
const SAND = { light: '#ffe0a0', main: '#eab05c', mid: '#c98a3e', dark: '#9a6230' };
const MOSS = { light: '#b9e06a', main: '#86b548', mid: '#659639', dark: '#466f33' };
const BARK = { main: '#9c6b43', dark: '#6b4530' };
const SNOW_EYES: Glow = ['#ffffff', '#f4feff', '#bff2ff'];

/** From drawn back (-1) to the blow (1), and back to 0. */
export function swing(t: number): number {
  if (t < 0.3) return -Math.sin((t / 0.3) * (Math.PI / 2));
  if (t < STRIKE) return lerp(-1, 1, (t - 0.3) / (STRIKE - 0.3));
  return 1 - clamp((t - STRIKE - 0.12) / (0.88 - STRIKE));
}
/** Up to 1, a little too far, and back. */
export const pop = (t: number): number => { const k = clamp(t / 0.7); return t < 0.7 ? 1.12 * k * (2 - k) : lerp(1.12, 1, (t - 0.7) / 0.3); };

/** A hooded shape of ice with the antlers of an elk. It floats. */
export function drawFrostSpirit(g: G, act: Act, t: number): void {
  const brush = new Brush(g);
  const time = act === 'idle' ? t * 2 : t;
  const hit = act === 'attack' ? swing(t) : 0;
  const grown = act === 'arrive' ? pop(t) : act === 'fall' ? 1 - t * 0.92 : 1;
  const wide = act === 'fall' ? 1 + t * 0.9 : grown;
  const up = 16 + Math.sin(time * Math.PI) ** 2 * 10;
  if (act === 'fall') brush.faint(Math.min(1, t * 2) * (1 - t * 0.5), () => { brush.light(disc(0, 0, 60 + 70 * t, 14 + 8 * t), ICE.mid); });
  brush.halo(0, -150 * grown, 200, 0.4 * Math.min(1, grown), '#aeeaff');
  brush.at([0, 0], 0.1 * hit + (act === 'walk' ? 0.1 : 0), () => {
    brush.at([hit * 10, -up * grown], 0, () => {
      const sway = wave(time) * 5;
      const arm = (side: -1 | 1, back: boolean) => {
        const reach: Point = [lerp(70, 128, (hit + 1) / 2) + (back ? 14 : 0), lerp(-310, -168, (hit + 1) / 2) + (back ? -22 : 0)];
        const rest: Point = [66 * side + 8, -112 + sway * side];
        const k = Math.abs(hit);
        const hand: Point = [lerp(rest[0], reach[0], k), lerp(rest[1], reach[1], k)];
        const from: Point = [side * 26, -204];
        const elbow: Point = [(from[0] + hand[0]) / 2 + side * 16, (from[1] + hand[1]) / 2 + 18];
        brush.fill(tube([from, elbow, hand], [30, 26, 34]), back ? ICE.dark : ICE.mid, { size: 0.6 });
        for (const dx of [-9, 1, 11]) brush.light(poly([[hand[0] + dx - 5, hand[1]], [hand[0] + dx + 5, hand[1] - 3], [hand[0] + dx + 6 + hit * 10, hand[1] + 26]]), ICE.light);
      };
      arm(-1, true);
      // A robe that ends in icicles.
      brush.fill(poly([[-34, -222], [-58, -140], [-82 - sway, -44], [-62 - sway, -62], [-50 - sway, -8], [-32, -52], [-12, 6 + sway], [8, -50], [26 + sway, 0], [38, -56], [66 + sway, -26], [54, -130], [38, -222]]), ICE.main, {
        to: ICE.dark, axis: [0, -230, 0, 0],
        inside: () => { brush.light(poly([[-6, -222], [-26, -60], [-12, 10], [10, -60], [14, -222]]), ICE.light); },
      });
      both((side) => {
        const at = (x: number, y: number): Point => [side * x + 6, y];
        brush.fill(tube([at(14, -286), at(46, -322), at(50, -376)], [15, 12, 3]), ICE.light, { size: 0.4 });
        brush.fill(tube([at(40, -318), at(76, -334), at(92, -362)], [11, 9, 3]), ICE.light, { size: 0.4 });
      });
      brush.fill(blob([[-38, -214], [-44, -262], [-16, -304], [26, -300], [50, -258], [42, -212], [4, -198]]), ICE.mid, { to: ICE.main, axis: [0, -300, 0, -200] });
      brush.light(blob([[-20, -222], [-22, -258], [8, -280], [40, -258], [38, -224], [10, -210]]), '#1b3e70');
      brush.eyes([[0, -246, 12], [27, -246, -11]], 13, 1, SNOW_EYES, '#dffaff');
      arm(1, false);
    }, [wide, grown]);
  });
  // Ice that flies where it strikes.
  if (act === 'attack' && t > 0.38 && t < 0.8) {
    const k = (t - 0.38) / 0.42;
    for (let i = 0; i < 5; i++) {
      const far = 120 + k * (110 + i * 16);
      brush.faint(1 - k, () => { brush.at([far, -150 + (i - 2) * 24 + k * 50], 0.3 + (i - 2) * 0.1, () => { brush.light(poly([[-16, -7], [26, 0], [-16, 7]]), i % 2 ? ICE.light : ICE.mid); }); });
    }
  }
  for (let i = 0; i < 4; i++) {
    const a = (time / 2 + i / 4) * TAU;
    brush.at([Math.cos(a) * 96 * wide, (-120 + Math.sin(a) * 26 + i * 12) * grown], a, () => { brush.light(poly([[0, -12], [7, 0], [0, 12], [-7, 0]]), ICE.light); }, Math.min(1, grown));
  }
}

/** A thick worm that arches out of the ground. Its mouth is most of its head. */
export function drawSandWorm(g: G, act: Act, t: number): void {
  const brush = new Brush(g);
  const time = act === 'idle' ? t * 2 : t;
  const hit = act === 'attack' ? swing(t) : 0;
  const out = act === 'arrive' ? pop(t) : act === 'fall' ? 1 - t * t : 1;
  const sway = wave(time * (act === 'walk' ? 2 : 1)) * 10;
  const back = Math.max(0, -hit);
  const fore = Math.max(0, hit);
  const down = (1 - out) * 430;
  const at = (x: number, y: number): Point => [x, y + down];
  const spine = [
    at(-40, 60),
    at(-72 + fore * 20, -90),
    at(-56 + sway * 0.4 - back * 34 + fore * 46, -224 + fore * 24),
    at(16 + sway - back * 66 + fore * 86, -312 - back * 26 + fore * 90),
    at(106 + sway - back * 70 + fore * 84, -296 - back * 54 + fore * 190),
  ] as const;
  const head = spine[4];
  const aim = lerp(lerp(0.42, -0.5, back), 1.15, fore);
  brush.light(disc(-36, 4, 130, 26), '#4a3222');
  g.save();
  g.beginPath();
  g.rect(-3000, -3000, 6000, 3008);
  g.clip();
  brush.fill(tube(spine, [134, 126, 116, 108, 112]), SAND.main, {
    to: SAND.mid, axis: [60, -300 + down, -60, 0],
    inside: () => {
      // Its belly, and the plates of its back.
      const belly: readonly Point[] = [[52, 0], [46, 0], [42, 14], [30, 36], [10, 44]];
      brush.stroke(spine.map(([x, y], i): Point => [x + (belly[i]?.[0] ?? 0), y + (belly[i]?.[1] ?? 0)]), SAND.light, 44);
      for (let i = 1; i < 11; i++) {
        const k = (i / 11) * 4;
        const n = Math.min(3, Math.floor(k));
        const [a, b] = [spine[n] as Point, spine[n + 1] as Point];
        const [x, y] = [lerp(a[0], b[0], k - n), lerp(a[1], b[1], k - n)];
        const turn = Math.atan2(b[1] - a[1], b[0] - a[0]);
        const off = (d: number, lag: number): Point => [x - Math.sin(turn) * d + Math.cos(turn) * lag, y + Math.cos(turn) * d + Math.sin(turn) * lag];
        brush.stroke([off(-84, -12), off(-30, 4), off(30, 4), off(84, -12)], SAND.dark, 8, 0.75);
      }
    },
  });
  brush.at(head, aim, () => {
    brush.fill(disc(0, 0, 54, 68), SAND.mid, { size: 0.8 });
    brush.light(disc(16, 0, 40, 55), '#7c2f2a');
    brush.light(disc(20, 0, 27, 38), DARK);
    const gape = hit === 0 ? 0.9 + wave(time) * 0.06 : 1 - fore * 0.25;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      const edge = (k: number, turn = 0): Point => [16 + Math.cos(a + turn) * 40 * k, Math.sin(a + turn) * 55 * k];
      brush.light(poly([edge(1, -0.2), edge(1, 0.2), edge(1 - 0.52 * gape)]), '#fff4d8');
    }
  });
  g.restore();
  const heap = clamp(out * 3);
  for (let i = 0; i < 9; i++) {
    const x = -150 + i * 29;
    const r = (17 + luck(i) * 15) * heap;
    if (r > 1) brush.fill(blob([[x - r * 1.1, 10], [x - r * 0.6, 4 - r], [x + r * 0.5, 2 - r * 0.9], [x + r * 1.1, 10]], 7), i % 2 ? SAND.dark : SAND.mid, { size: 0.5 });
  }
  if (act === 'arrive' || act === 'fall' || fore > 0.6) {
    for (let i = 0; i < 8; i++) {
      const k = act === 'attack' ? clamp((t - STRIKE) * 2.4) : t;
      const side = (luck(i + 3) - 0.5) * 2;
      const [x, y] = act === 'attack' ? [200, 0] : [-36, 0];
      const r = 12 * (1 - k);
      if (r > 0.5) brush.light(disc(x + side * (40 + 130 * k), y - Math.sin(k * Math.PI) * (60 + 110 * luck(i)), r), i % 2 ? SAND.main : SAND.dark);
    }
  }
}

/** A hill with arms and legs of old wood, and a tree on its back. */
export function drawGroveGiant(g: G, act: Act, t: number): void {
  const brush = new Brush(g);
  const time = act === 'idle' ? t * 2 : t;
  const hit = act === 'attack' ? swing(t) : 0;
  const step = act === 'walk' ? t * TAU : null;
  const grown = act === 'arrive' ? Math.max(0.02, pop(t)) : 1;
  const over = act === 'fall' ? t * t : 0;
  const breath = act === 'idle' ? wave(time) * 4 : 0;
  brush.faint(1 - clamp((over - 0.7) / 0.3) * 0.9, () => {
    brush.at([0, 0], over * 0.3, () => {
      const bob = step === null ? 0 : Math.abs(Math.sin(step)) * 12;
      const leg = (k: number, back: boolean) => {
        const a = step === null ? 0 : step + k;
        const x = (back ? -46 : 34) + (step === null ? 0 : Math.cos(a) * 46);
        const y = step === null ? 0 : -Math.max(0, -Math.sin(a)) * 34;
        const color = back ? BARK.dark : BARK.main;
        brush.fill(tube([[back ? -44 : 30, -190 - bob], [x - 4, -90 + y * 0.6], [x, -40 + y]], [78, 66, 70]), color, { size: 0.8 });
        brush.fill(blob([[x - 44, y], [x - 36, y - 36], [x + 30, y - 38], [x + 56, y - 8], [x + 50, y]], 8), color, { size: 0.6 });
      };
      const arm = (side: -1 | 1, back: boolean) => {
        const from: Point = [side * 50 - 34, -316 - bob + breath];
        const swung = step === null ? 0 : Math.cos(step + (back ? 0 : Math.PI)) * 44;
        const rest: Point = [side * 84 + swung - 38, -112 - bob + breath];
        const high: Point = [side * 50 - 30, -520];
        const low: Point = [150 + side * 34, -38];
        const to = hit < 0 ? high : low;
        const k = Math.abs(hit);
        const hand: Point = [lerp(rest[0], to[0], k), lerp(rest[1], to[1], k)];
        const elbow: Point = [(from[0] + hand[0]) / 2 + side * 34, (from[1] + hand[1]) / 2];
        brush.fill(tube([from, elbow, hand], [64, 54, 72]), back ? BARK.dark : BARK.main, { size: 0.8 });
        brush.fill(blob([[hand[0] - 44, hand[1]], [hand[0] - 28, hand[1] - 42], [hand[0] + 30, hand[1] - 42], [hand[0] + 48, hand[1]], [hand[0] + 28, hand[1] + 42], [hand[0] - 30, hand[1] + 40]], 8), back ? MOSS.dark : MOSS.mid, { size: 0.8 });
      };
      arm(-1, true);
      leg(Math.PI, true);
      leg(0, false);
      brush.at([hit * 12, -bob + breath], hit * 0.14 + (step === null ? 0 : 0.05), () => {
        // The tree on its back.
        brush.fill(tube([[-50, -360], [-62, -430], [-44, -480]], [44, 32, 24]), BARK.dark, { size: 0.5 });
        const leaves: readonly (readonly [number, number, number])[] = [[-120, -470, 48], [-4, -478, 46], [-66, -520, 62]];
        leaves.forEach(([x, y, r], i) => { brush.fill(disc(x + wave(time, i) * 4, y, r, r * 0.84), i === 2 ? MOSS.light : MOSS.main, { size: 1.1 }); });
        brush.fill(blob([[-128, -210], [-136, -310], [-90, -392], [0, -408], [92, -380], [128, -300], [112, -206], [0, -172]], 7), MOSS.main, {
          to: MOSS.dark, axis: [0, -400, 0, -180], size: 1.5,
          inside: () => { brush.light(blob([[-20, -180], [-10, -262], [60, -280], [124, -250], [100, -180]], 7), BARK.main); },
        });
        // Its head sits low in front.
        brush.fill(blob([[34, -300], [36, -366], [84, -398], [140, -380], [158, -322], [134, -284], [78, -276]], 7), BARK.main, { inside: () => { brush.light(blob([[20, -372], [60, -420], [150, -410], [164, -366], [110, -374], [60, -350]], 7), MOSS.light); } });
        brush.light(poly([[80, -308], [150, -312], [136, -292 + Math.max(0, hit) * 10], [92, -290 + Math.max(0, hit) * 10]]), DARK);
        brush.eyes([[94, -338, 14], [134, -338, -12]], 14, 1.1, CLOTHS.water.glow, CLOTHS.water.halo);
      });
      arm(1, false);
    }, [lerp(1.2, 1, Math.min(1, grown)) + over * 0.15, grown * (1 - over * 0.82)]);
  });
  const dust = act === 'fall' ? clamp((t - 0.72) / 0.28) : act === 'attack' ? clamp((t - STRIKE) / 0.3) : 1;
  if (dust > 0 && dust < 1) brush.faint(1 - dust, () => { for (const side of [-1, 1]) brush.light(disc((act === 'fall' ? 30 : 150) + side * (40 + 70 * dust), -6, 30 + 24 * dust, 16), MOSS.light); });
  if (act === 'arrive' || act === 'fall') {
    for (let i = 0; i < 9; i++) {
      const fly = cycle(t, i / 9);
      brush.at([(luck(i) - 0.5) * 300 + (act === 'fall' ? t * 120 : 0), -60 - luck(i + 9) * 380 + fly * 90], fly * 5 + i, () => { brush.light(blob([[-13, 0], [0, -7], [14, 0], [0, 7]]), i % 2 ? MOSS.light : MOSS.main); });
    }
  }
}

/** How far one round of the walk of a Grove Giant goes, in the units of its drawing. */
export const GIANT_STRIDE = 184;

const COUNT: Record<Act, number> = { idle: 16, walk: 16, attack: 20, arrive: 12, fall: 12 };

export const summonMovements = (draw: (g: G, act: Act, t: number) => void): Movement[] =>
  (Object.keys(COUNT) as Act[]).map((name) => {
    const count = COUNT[name];
    const isOnce = name === 'arrive' || name === 'fall';
    return { name, count, paint: (g, phase) => { draw(g, name, isOnce ? (phase * count) / (count - 1) : phase); } };
  });

/** Trodden earth with a ring that is worn into it. */
export function drawCircleGround(g: G): void {
  const brush = new Brush(g);
  brush.light(disc(0, 0, 330, 156), '#6f7f45');
  brush.light(disc(0, 2, 306, 142), '#a98a5c');
  brush.light(disc(0, 4, 226, 102), '#8d6f48');
  brush.light(disc(0, 2, 206, 90), '#c0a06c');
  brush.light(disc(0, 2, 74, 32), '#8d6f48');
  brush.light(disc(0, 2, 58, 24), '#c0a06c');
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    brush.light(disc(Math.cos(a) * 140, 2 + Math.sin(a) * 61, 9, 5), '#8d6f48');
  }
}

/** One of the stones around it. Awake, light comes out of its cracks. */
export function drawCircleStone(g: G, awake: boolean, t: number): void {
  const brush = new Brush(g);
  if (awake) brush.halo(0, -90, 110, 0.5 + 0.14 * Math.sin(t * TAU), '#ffe9a0');
  brush.light(disc(4, 2, 46, 13), DARK_GROUND);
  monolith(brush, [0, 4], 66, 158, 6, { dark: awake ? 0 : 0.34, crack: awake ? ['#ffffff', '#fff3b8', '#ffc94d'] : null, moss: !awake });
}

const DARK_GROUND = '#57492f';
