// Version 2 of Beast Cloaks for the buildings that don't send out units, from docs/experiments/BUILDINGS.md. About as
// wide as lodges, with the doorstep at 0,0, but none of them looks like a tent. `phase` runs from 0 up to 1. Whoever
// plays a movement decides how long it takes, and `idle` always repeats every two seconds.
import type { ElementType } from '../../../sim';
import { clamp, lerp } from '../draw';
import { FOUR, type Tribe } from '../drawFigure';
import { blob, BONE, both, Brush, CLOTHS, type Color, curve, cycle, DARK, disc, luck, mix, type Point, poly, TAU, tube, wave, WOOD } from './brush';
import { banner, tree } from './lodges';
import { blades, boulder, fin, funnel, motes, STONE } from './parts';
import { type GiftLook, WEARING } from './wearing';

const { fire: FIRE, water: WATER, earth: EARTH, air: AIR } = CLOTHS;
const swaying = (time: number) => (k: number) => Math.sin(time * Math.PI + k) * 4;
const smooth = (t: number) => { const k = clamp(t); return k * k * (3 - 2 * k); };
/** Grows from 0 to 1 between two moments. */
const span = (t: number, from: number, to: number) => clamp((t - from) / (to - from));
/** Up and down again between two moments. */
const bump = (t: number, from: number, to: number) => Math.sin(span(t, from, to) * Math.PI);

/** Flames or splashes that fly away from a point, long and thin. `k` runs from 0 to 1. */
function burst(brush: Brush, [x, y]: Point, k: number, r: number, size: number, colors: readonly [string, string], from = -Math.PI * 0.92, to = -Math.PI * 0.08, count = 9): void {
  if (k <= 0 || k >= 1) return;
  for (let i = 0; i < count; i++) {
    const a = lerp(from, to, i / (count - 1)) + (luck(i) - 0.5) * 0.16;
    const far = r * (0.3 + 0.7 * Math.sqrt(k)) * (0.75 + luck(i + 20) * 0.5);
    const long = size * 3.4 * (1 - k);
    const at = (d: number): Point => [x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8 + k * k * 26];
    for (const [w, color] of [[1, colors[0]], [0.5, colors[1]]] as const) brush.light(tube([at(far - long * w), at(far - long * 0.3 * w), at(far)], [0.5, size * (1 - k * 0.6) * w, size * 0.3 * w]), color);
  }
}

/** A ring on the ground that grows and fades. */
function ripple({ g }: Brush, x: number, y: number, r: number, color: string, width: number, alpha: number, flat = 0.27): void {
  if (alpha <= 0 || r <= 0) return;
  g.save();
  g.globalAlpha *= alpha;
  g.lineWidth = width;
  g.strokeStyle = color;
  g.stroke(disc(x, y, r, r * flat));
  g.restore();
}

// ---------- Watchfire ----------

/** The head of a beast made of fire. It looks to the right. */
function fireHead(brush: Brush, s: number, time: number, gape: number): void {
  const [hot, warm, deep] = FIRE.glow;
  const f = (k: number) => Math.sin(time * TAU + k) * 4;
  const shape = (k: number, o: number) => blob(([[-46, 30], [-58, -6], [-50, -40 + f(0)], [-34, -84 + f(1)], [-22, -52], [-4, -98 + f(2)], [8, -56], [34, -44], [66, -26 - gape * 0.3], [74, -8 - gape * 0.5], [40, 0], [30, 10 + gape * 0.3], [58, 14 + gape], [44, 28 + gape], [4, 40]] as Point[]).map(([x, y]): Point => [x * k * s + o, (y + 10 * (1 - k)) * k * s]), 7);
  brush.light(shape(1, 0), deep);
  brush.light(shape(0.74, 2 * s), warm);
  brush.light(blob([[-24 * s, 20 * s], [-28 * s, -10 * s], [-12 * s, -40 * s + f(3)], [6 * s, -18 * s], [18 * s, 4 * s], [2 * s, 24 * s]], 7), hot);
  brush.light(poly([[14 * s, -34 * s], [38 * s, -26 * s], [30 * s, -14 * s], [16 * s, -20 * s]]), DARK);
  brush.light(disc(27 * s, -23 * s, 4.4 * s), '#ffffff');
}

/** What a Watchfire throws: it flies to the right, around 0,0. Repeats every second. */
export function drawFireBolt(g: CanvasRenderingContext2D, phase: number): void {
  const brush = new Brush(g);
  const [hot, warm, deep] = FIRE.glow;
  brush.halo(0, 0, 76, 0.6, FIRE.halo);
  const s = (k: number) => Math.sin(phase * TAU + k) * 6;
  for (const [y, long, w] of [[-14, 96, 18], [12, 112, 20], [0, 138, 26]] as const) {
    brush.light(tube([[6, y * 0.6], [-long * 0.4, y + s(y)], [-long, y * 1.4 - s(y + 2)]], [w * 1.5, w, 1]), deep);
    brush.light(tube([[6, y * 0.5], [-long * 0.34, y + s(y)], [-long * 0.76, y * 1.2 - s(y + 2)]], [w, w * 0.6, 1]), warm);
  }
  brush.light(tube([[4, 0], [-50, s(1) * 0.5]], [22, 1]), hot);
  brush.at([6, 2], 0, () => { fireHead(brush, 0.62, phase, 14 + s(4)); });
}

/** Three great horns hold up a bowl, and the fire in it looks for enemies. `throwing` runs from 0 to 1, or is null. */
export function drawWatchfire(g: CanvasRenderingContext2D, time: number, throwing: number | null, tribe: Tribe): void {
  const brush = new Brush(g);
  const sway = swaying(time);
  const t = throwing ?? 0;
  // Draws itself in, lets go, and grows back.
  const swell = throwing === null ? 1 : t < 0.3 ? lerp(1, 1.22, smooth(t / 0.3)) : t < 0.42 ? lerp(1.22, 0.3, span(t, 0.3, 0.42)) : lerp(0.3, 1, smooth(span(t, 0.5, 1)));
  const lean = throwing === null ? 0 : t < 0.3 ? -12 * smooth(t / 0.3) : 30 * (1 - span(t, 0.3, 0.6));
  brush.ground(136, 24);
  brush.halo(0, 8, 130, 0.3, '#ff6a18');
  brush.horn([[6, -6], [34, -78], [22, -150], [26, -186]], [24, 20, 15, 10], { rings: 3, dark: '#a9835c' });
  // Coals and stones around its foot.
  for (const [x, y, r] of [[-98, 2, 17], [-70, 12, 14], [72, 12, 15], [100, 2, 18], [-36, 16, 10], [40, 17, 11]] as const) boulder(brush, [x, y], r, { dark: 0.24, moss: false, crack: Math.abs(x) > 60 ? FIRE.glow : null });
  for (const [x, lean2] of [[-78, 28], [84, -28]] as const) {
    brush.horn([[x, 12], [x * 1.12, -64], [x * 0.66, -134], [x * 0.52 + lean2 * 0.1, -206]], [28, 24, 17, 3], { rings: 4 });
    for (const y of [-22, -32]) brush.fill(tube([[x * 1.05 - 14, y], [x * 1.05 + 14, y - 2]], [7, 7]), '#8a5638', { size: 0.35 });
  }
  brush.fill(tube([[-60, -112], [0, -100], [62, -112]], [9, 10, 9]), '#8a5638', { size: 0.4 });
  for (const x of [-36, -12, 12, 36]) brush.fang(x, -104 + Math.abs(x) * 0.12, 5, 18, 0);
  // The bowl.
  brush.fill(blob([[-66, -168], [66, -168], [46, -124], [0, -112], [-46, -124]], 7), '#6a5265', { to: '#2f2030', axis: [0, -168, 0, -112], inside: () => { brush.stroke(curve([[-64, -152], [0, -136], [64, -152]]), FIRE.glow[2], 7); brush.stroke(curve([[-64, -152], [0, -136], [64, -152]]), FIRE.glow[1], 3); } });
  brush.light(disc(0, -168, 62, 13), '#3a1a22');
  brush.light(disc(0, -168, 54, 9.5), FIRE.glow[2]);
  brush.light(disc(0, -168, 40, 6.5), FIRE.glow[1]);
  brush.fire(-6, -164, 88 * (0.7 + swell * 0.3), 84 * swell + 20, time, -16 + lean, { light: 0.4, sparks: 6 });
  if (swell > 0.5) brush.at([8 + lean * 0.5, -208 - (swell - 1) * 40], lean * 0.008, () => { fireHead(brush, 0.9 * swell, time, throwing === null ? 3 : 20 * bump(t, 0.05, 0.42)); });
  const gone = span(t, 0.36, 0.56);
  if (throwing !== null) burst(brush, [20, -206], gone, 130, 15, [FIRE.glow[2], FIRE.glow[1]], -1.1, 0.35, 8);
  banner(brush, -112, 104, 40, 70, tribe, sway, 1);
}

// ---------- Healing Pool ----------

/** A flower of light in calm water. `healing` runs from 0 to 1, or is null. */
export function drawHealingPool(g: CanvasRenderingContext2D, time: number, healing: number | null, tribe: Tribe): void {
  const brush = new Brush(g);
  const sway = swaying(time);
  const beat = healing === null ? 0 : bump(healing, 0, 0.8);
  const open = 0.5 + 0.5 * wave(time);
  brush.light(disc(0, -18, 162, 56), '#3d5a48');
  brush.light(disc(0, -18, 150, 49), '#e9dcc0', '#a58d6c', [0, -66, 0, 30]);
  brush.light(disc(0, -18, 134, 41), '#123a7c');
  brush.light(disc(0, -16, 128, 37), '#3fa4ea', '#1c62c8', [0, -54, 0, 20]);
  brush.light(disc(-6, -20, 92, 24), '#62d4ff', '#2f86dc', [0, -46, 0, 6]);
  // Calm rings.
  for (let i = 0; i < 3; i++) { const grow = cycle(time / 2, i / 3); ripple(brush, 0, -18, 24 + grow * 100, '#e8feff', 4 * (1 - grow) + 0.6, 0.9 * (1 - grow), 0.28); }
  brush.halo(0, -50, 120 + beat * 60, 0.5 + beat * 0.4, WATER.halo);
  // Reeds behind, and leaves that float.
  for (const [x, h, k] of [[-122, 64, 0], [-112, 88, 1], [-100, 56, 2], [106, 70, 3], [118, 92, 4], [128, 60, 5]] as const) {
    const tip: Point = [x + sway(k) * 1.6, -32 - h];
    brush.stroke(curve([[x, -26], [x + sway(k) * 0.4, -30 - h * 0.5], tip]), '#4f8f45', 5);
    brush.fill(tube([[tip[0], tip[1] + 2], [tip[0] + sway(k) * 0.1, tip[1] - 18]], [9, 8]), '#a06a42', { size: 0.35 });
  }
  for (const [x, y, r] of [[-82, -12, 21], [84, -24, 19], [58, 2, 15]] as const) {
    const bob = wave(time, x) * 1.5;
    brush.fill(disc(x, y + bob, r, r * 0.42), EARTH.light, { to: EARTH.dark, axis: [x - r, y, x + r, y], size: 0.4 });
    brush.light(poly([[x, y + bob], [x + r, y + bob - r * 0.3], [x + r, y + bob + r * 0.14]]), '#2f86dc');
  }
  // The flower: three rings of petals around a light.
  const petal = (a: number, long: number, w: number, color: string, to: string, y: number) => {
    const tip: Point = [Math.cos(a) * long, y - Math.abs(Math.sin(a)) * long * 0.82 - long * 0.1];
    brush.at([0, y], Math.atan2(tip[1] - y, tip[0]), () => { const d = Math.hypot(tip[0], tip[1] - y); brush.fill(blob([[0, -w * 0.3], [d * 0.5, -w * 0.62], [d, 0], [d * 0.5, w * 0.62], [0, w * 0.3]], 6), color, { to, axis: [0, 0, d, 0], size: 0.5, shade: 0.24 }); });
  };
  const wide = 1 + open * 0.06 + beat * 0.16;
  for (const k of [0.04, 0.96, 0.2, 0.8, 0.36, 0.64, 0.5]) petal(-Math.PI * k, 78 * wide, 34, '#2f86dc', '#a8ecff', -22);
  for (const k of [0.1, 0.9, 0.28, 0.72, 0.5]) petal(-Math.PI * k, 60 * wide, 28, '#62b8f5', '#e8feff', -20);
  brush.halo(0, -48, 46 + beat * 40, 0.9, '#fff0b8');
  for (const k of [0.16, 0.84, 0.4, 0.6]) petal(-Math.PI * k, 38 * wide, 20, '#a8dcff', '#ffffff', -18);
  brush.light(disc(0, -42 - beat * 8, 13 + beat * 5), '#ffe08a');
  brush.light(disc(0, -43 - beat * 8, 8 + beat * 4), '#ffffff');
  // Drops of light rise from it, and a plus where it heals.
  for (let i = 0; i < 8; i++) {
    const up = cycle(time / 2, i / 8);
    const x = (luck(i) - 0.5) * 170 + wave(time, i) * 6;
    const r = (i % 3 === 0 ? 8 : 5) * Math.sin(up * Math.PI) * (1 + beat * 0.5);
    const y = -30 - up * 120;
    if (i % 3 === 0) { brush.light(poly([[x - r, y - r * 0.34], [x - r * 0.34, y - r * 0.34], [x - r * 0.34, y - r], [x + r * 0.34, y - r], [x + r * 0.34, y - r * 0.34], [x + r, y - r * 0.34], [x + r, y + r * 0.34], [x + r * 0.34, y + r * 0.34], [x + r * 0.34, y + r], [x - r * 0.34, y + r], [x - r * 0.34, y + r * 0.34], [x - r, y + r * 0.34]]), '#eaffd0'); }
    else brush.light(disc(x, y, r, r * 1.2), i % 2 ? '#e8feff' : '#62d4ff');
  }
  if (healing !== null) for (const late of [0, 0.18]) { const grow = span(healing, late, late + 0.7); ripple(brush, 0, -16, 30 + grow * 128, '#eaffd0', 9 * (1 - grow) + 1, 1 - grow, 0.3); }
  for (const [x, y, r] of [[-146, 0, 19], [-112, 20, 16], [-62, 30, 15], [-8, 34, 14], [48, 32, 16], [100, 24, 17], [144, 4, 20]] as const) boulder(brush, [x, y - 4], r, { moss: r > 15, tint: '#d8d4c4' });
  banner(brush, -128, 96, 36, 64, tribe, sway, 2);
}

// ---------- War Drums ----------

/** Three drums that play themselves. `beating` runs from 0 to 1 through one great blow, or is null. */
export function drawWarDrums(g: CanvasRenderingContext2D, time: number, beating: number | null): void {
  const brush = new Brush(g);
  const sway = swaying(time);
  brush.ground(164, 26);
  // Two beats in each round while it waits.
  const knock = (late: number) => { const k = cycle(time, late); return beating === null ? (k < 0.16 ? 1 - k / 0.16 : 0) : 0; };
  const blow = beating === null ? 0 : bump(beating, 0.38, 0.62);
  const drum = (x: number, y: number, r: number, h: number, k: number, hit: number) => {
    brush.at([x, y], 0, () => {
      // Drawn on its stand, seen a little from above.
      const body: Point[] = [[-r, -h], [-r * 0.88, -h * 0.4], [-r * 0.62, 0], [r * 0.62, 0], [r * 0.88, -h * 0.4], [r, -h]];
      brush.fill(blob(body, 9), '#a06a42', {
        to: '#4a2d28', axis: [0, -h, 0, 0],
        inside: () => {
          for (let i = -3; i < 4; i++) { brush.stroke([[i * r * 0.32, -h], [(i + 0.5) * r * 0.24, -h * 0.32]], '#f0dcb8', 4); brush.stroke([[(i + 1) * r * 0.32, -h], [(i + 0.5) * r * 0.24, -h * 0.32]], '#c9a97c', 4); }
          brush.light(poly([[-r, -h * 0.34], [r, -h * 0.34], [r, -h * 0.2], [-r, -h * 0.2]]), EARTH.main);
          for (let i = -4; i < 5; i++) brush.light(poly([[i * r * 0.22, -h * 0.34], [(i + 0.5) * r * 0.22, -h * 0.2], [(i + 1) * r * 0.22, -h * 0.34]]), i % 2 ? '#fdf3dc' : EARTH.light);
        },
      });
      brush.fill(disc(0, -h, r * 1.06, r * 0.4), '#7c4d30', { size: 0.5 });
      brush.light(disc(0, -h - 1, r * 0.96, r * 0.34), hit > 0 ? mix('#f2dfba', '#ffffff', hit * 0.7) : '#f2dfba', '#cfa878', [0, -h - r * 0.3, 0, -h + r * 0.34]);
      // Its sign, painted on the hide.
      for (const s of [0.66, 0.34]) { const { g: canvas } = brush; canvas.lineWidth = r * 0.08; canvas.strokeStyle = k % 2 ? '#456434' : '#b5341f'; canvas.stroke(disc(0, -h - 1, r * s, r * s * 0.35)); }
      brush.light(disc(0, -h - 1, r * 0.13, r * 0.05), '#b5341f');
      if (hit > 0) for (const s of [1, 1.35]) ripple(brush, 0, -h, r * (s + (1 - hit) * 0.6), '#f4ffc8', 6 * hit, hit, 0.36);
    });
  };
  // A frame of ribs with a broad skull that watches the beat.
  both((side) => { brush.horn([[side * 92, 8], [side * 128, -80], [side * 106, -164], [side * 48, -206]], [24, 21, 15, 2.5], { rings: 4 }); });
  brush.fill(tube([[-104, -158], [0, -172], [104, -158]], [11, 13, 11]), WOOD, { size: 0.5 });
  for (const [i, x] of [-72, -46, 46, 72].entries()) { const y = -164 + Math.abs(x) * 0.06; brush.stroke([[x, y], [x + sway(i) * 0.5, y + 22]], '#c99a63', 3); brush.feather([x + sway(i) * 0.5, y + 20], [x + sway(i) * 1.4, y + 52], 14, i % 2 ? EARTH.light : '#e4602f', i % 2 ? EARTH.dark : '#8a2527'); }
  const nod = blow * 9 + knock(0) * 3;
  brush.at([0, -176 + nod], 0, () => {
    brush.fill(blob([[-34, -34], [0, -46], [34, -34], [40, -4], [22, 26], [0, 32], [-22, 26], [-40, -4]], 7), BONE, { to: '#c79d6c', axis: [0, -44, 0, 30], size: 0.7, inside: () => { brush.crack([[0, -42], [-5, -30], [5, -22], [0, -12]], 6, EARTH.glow); } });
    both((side) => {
      brush.light(poly([[side * 30, -12], [side * 8, -2], [side * 12, 10], [side * 28, 4]]), DARK);
      brush.halo(side * 19, 0, 16, 0.7, EARTH.halo);
      brush.light(disc(side * 19, 0, 4 + blow * 3), EARTH.glow[1]);
      brush.fang(side * 15, 20, 5, 16, 0);
      brush.horn([[side * 32, -22], [side * 62, -30], [side * 72, -58]], [17, 13, 2], { rings: 1 });
    });
  });
  drum(-96, 6, 44, 62, 1, knock(0.5));
  drum(98, 6, 44, 58, 1, knock(0.75));
  drum(0, 20, 78, 92, 0, Math.max(knock(0), blow));
  // Two clubs of stone, held by vines that grow out of the ground.
  const raise = beating === null ? Math.max(0, Math.sin(time * TAU - 0.9)) * 0.45 + 0.16 : beating < 0.36 ? lerp(0.3, 1.25, smooth(beating / 0.36)) : beating < 0.48 ? lerp(1.25, 0, span(beating, 0.36, 0.48)) : lerp(0, 0.3, span(beating, 0.6, 1));
  both((side) => {
    const head: Point = [side * (34 + raise * 46), -84 - raise * 92];
    const hold: Point = [side * (100 + raise * 14), -78 - raise * 46];
    const vine: Point[] = [[side * 150, 12], [side * (164 + wave(time, side) * 3), -34], [side * 138, -72 - raise * 34], hold];
    brush.fill(tube(vine, [17, 15, 12, 10]), EARTH.main, { to: EARTH.light, axis: [side * 150, 12, ...hold], size: 0.5 });
    for (const [x, y] of [[158, -24], [146, -60]] as const) brush.fill(blob([[side * x, y], [side * (x + 10), y - 14], [side * (x + 26), y - 14], [side * (x + 14), y - 1]], 6), EARTH.light, { size: 0.35 });
    brush.fill(tube([[hold[0] + side * 12, hold[1] + 2], head], [10, 10]), WOOD, { size: 0.5 });
    brush.fill(tube([[hold[0] - side * 2, hold[1]], [hold[0] + side * 8, hold[1] + 2]], [15, 15]), EARTH.light, { size: 0.4 });
    boulder(brush, head, 21, { moss: false, crack: EARTH.glow });
  });
  if (beating !== null) for (const late of [0.42, 0.54]) { const grow = span(beating, late, late + 0.44); if (grow > 0 && grow < 1) ripple(brush, 0, -60, 70 + grow * 110, late < 0.5 ? '#b4e84e' : '#f4ffc8', 12 * (1 - grow), 1 - grow, 0.52); }
}

// ---------- Wind Market ----------

function orb(brush: Brush, [x, y]: Point, r: number, element: ElementType): void {
  const c = CLOTHS[element];
  brush.halo(x, y, r * 2.2, 0.55, c.halo);
  brush.light(disc(x, y, r), element === 'air' ? '#5fbcb4' : c.glow[2]);
  brush.light(disc(x - r * 0.08, y - r * 0.12, r * 0.74), c.glow[1]);
  brush.light(disc(x - r * 0.28, y - r * 0.34, r * 0.28), '#ffffff');
}

/** A stall where the wind trades. `trading` runs from 0 to 1, or is null. */
export function drawWindMarket(g: CanvasRenderingContext2D, time: number, trading: number | null): void {
  const brush = new Brush(g);
  const sway = swaying(time);
  const t = trading ?? 0;
  brush.ground(160, 25);
  // Poles, and a wheel of wind on the roof.
  brush.fill(tube([[0, -150], [0, -252]], [11, 8]), WOOD, { size: 0.5 });
  for (const x of [-128, 128]) brush.fill(tube([[x, 12], [x * 0.98, -150]], [14, 11]), '#a06a42', { to: '#5a3628', axis: [0, -150, 0, 12], size: 0.6 });
  // Behind the counter the wind turns, and mixes what it is given.
  brush.light(poly([[-116, -126], [116, -126], [112, -10], [-112, -10]]), '#233a48', '#122029', [0, -126, 0, -10]);
  brush.at([0, -24], 0, () => { funnel(brush, 84, 11, 40 + 12 * bump(t, 0.2, 0.9), time, 6, 15); });
  both((side) => { for (const [i, y] of [-104, -78].entries()) { brush.stroke([[side * 112, y], [side * 62, y]], '#8a5638', 5); for (const x of [72, 88, 104]) brush.fill(disc(side * x, y - 9, 6.5, 7.5), [CLOTHS.fire, CLOTHS.water, CLOTHS.earth][(x + i) % 3]?.main ?? '#ffffff', { size: 0.3 }); } });
  // The counter, with a jar for each element.
  brush.fill(poly([[-142, -44], [142, -44], [132, 12], [-132, 12]]), '#b07a4e', {
    to: '#6b4030', axis: [0, -44, 0, 12],
    inside: () => {
      for (const x of [-88, -44, 0, 44, 88]) brush.stroke([[x, -40], [x * 0.95, 14]], '#5a3628', 3, 0.7);
      brush.stroke(curve([[-110, -4], [-60, -20], [0, -6], [60, -20], [110, -4]]), '#d6fff5', 5, 0.9);
      brush.stroke(curve([[-90, 4], [-40, -8], [20, 4], [80, -6]]), '#86dccd', 4, 0.8);
    },
  });
  brush.fill(tube([[-150, -48], [0, -45], [150, -48]], [12, 13, 12]), '#d0a06a', { size: 0.5 });
  // A scale that swings under the roof, with what comes in and what goes out.
  const tilt = trading === null ? wave(time) * 0.07 : Math.sin(t * TAU) * 0.24;
  brush.fill(tube([[0, -150], [0, -128]], [5, 5]), '#e0b064', { size: 0.3 });
  const pans: Point[] = [[-66, -128 - tilt * -66], [66, -128 - tilt * 66]];
  brush.fill(tube([pans[0] as Point, [0, -128], pans[1] as Point], [6, 9, 6]), '#e0b064', { size: 0.35 });
  brush.light(disc(0, -128, 6), '#fff0b8');
  FOUR.forEach((name, i) => {
    const x = [-112, -80, 80, 112][i] ?? 0;
    brush.fill(blob([[x - 15, -50], [x - 17, -70], [x - 9, -80], [x + 9, -80], [x + 17, -70], [x + 15, -50]], 7), '#d9eef0', { to: '#88aab4', axis: [x - 14, 0, x + 16, 0], size: 0.4, shade: 0.2 });
    const c = CLOTHS[name];
    brush.light(blob([[x - 12, -52], [x - 13, -66 + wave(time, i) * 1.5], [x, -68 - wave(time, i) * 1.5], [x + 13, -66 + wave(time, i) * 1.5], [x + 12, -52]], 7), name === 'air' ? '#8fe0d4' : c.glow[2], c.glow[1], [0, -52, 0, -70]);
    brush.fill(tube([[x - 8, -81], [x + 8, -81]], [6, 6]), '#c99a63', { size: 0.3 });
    brush.light(disc(x - 7, -66, 2.2, 5), '#ffffff');
  });
  pans.forEach(([x, y], i) => {
    for (const dx of [-16, 16]) brush.stroke([[x, y], [x + dx, y + 32]], '#e0b064', 2.6);
    const inside = trading === null || (i === 0 ? t < 0.28 : t > 0.78);
    if (inside) orb(brush, [x, y + 24], 10.5, i === 0 ? 'fire' : 'water');
    brush.fill(blob([[x - 20, y + 31], [x + 20, y + 31], [x + 11, y + 42], [x - 11, y + 42]], 7), '#e0b064', { to: '#9a6a2c', axis: [0, y + 31, 0, y + 42], size: 0.35 });
  });
  if (trading !== null) {
    // One goes into the wind, and another comes out.
    const into = span(t, 0.26, 0.52);
    const out = span(t, 0.52, 0.8);
    if (into > 0 && into < 1) orb(brush, [lerp(-66, 0, into), lerp(-104, -76, into) - Math.sin(into * Math.PI) * 24], 11 * (1 - into * 0.4), 'fire');
    if (out > 0 && out < 1) orb(brush, [lerp(0, 66, out), lerp(-76, -104, out) - Math.sin(out * Math.PI) * 26], 7 + out * 4, 'water');
    const flash = bump(t, 0.44, 0.64);
    if (flash > 0) { brush.halo(0, -78, 66 * flash, 0.9, '#ffffff'); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + t * 3; brush.light(disc(Math.cos(a) * 46 * flash, -78 + Math.sin(a) * 30 * flash, 4.4 * flash), i % 2 ? '#ffffff' : '#ffe08a'); } }
  }
  // A striped roof with a hem that moves.
  const roof: Point[] = [[-162, -128], [-130, -178], [-60, -206], [0, -214], [60, -206], [130, -178], [162, -128]];
  const hem = Array.from({ length: 9 }, (_, i) => 162 - i * 40.5);
  const edge = new Path2D();
  edge.moveTo(-162, -130);
  for (const [x, y] of curve(roof, 5)) edge.lineTo(x, y);
  hem.slice(1).forEach((x, i) => { edge.quadraticCurveTo(x + 20, -96 + sway(i) * 0.9, x, -130); });
  edge.closePath();
  brush.fill(edge, '#e9faf5', {
    to: '#9fd6cf', axis: [0, -214, 0, -104],
    inside: () => { for (let i = 0; i < 4; i++) { const x = -121 + i * 81; brush.light(poly([[x * 0.24 - 7, -222], [x * 0.24 + 7, -222], [x + 20, -130], [x + 18, -90], [x - 22, -90], [x - 20, -130]]), i % 2 ? '#f0793a' : '#e4482a', i % 2 ? '#c94a24' : '#a3331f', [0, -214, 0, -104]); } },
  });
  blades(brush, [0, -252], 36, (time / 2) * TAU, 1);
  for (const [x, k] of [[-146, 0], [146, 2]] as const) { const p: Point[] = [[x, -142], [x + 16, -152 + sway(k)], [x + 34, -146 + sway(k + 1)], [x + 50, -156 + sway(k + 2) * 1.4]]; brush.fill(tube(p, [8, 11, 9, 1.5]), k === 0 ? FIRE.light : AIR.mid, { size: 0.35 }); }
}

// ---------- Beast Nest ----------

/** How far the egg is, from quiet to nearly open. */
export type EggStage = 0 | 1 | 2 | 3;

const CRACKS: readonly (readonly Point[])[] = [
  [[-10, -196], [4, -176], [-12, -158], [6, -140]],
  [[36, -176], [26, -154], [42, -136], [30, -112], [46, -96]],
  [[-52, -150], [-34, -134], [-48, -112], [-28, -94], [-42, -72]],
  [[6, -140], [-6, -118], [12, -98], [-4, -76], [10, -54]],
  [[30, -112], [12, -98]],
  [[-28, -94], [-4, -76]],
];

/** A huge egg in the embers. Without `hatching` it waits, and otherwise that runs from 0 to 1 until the beast is out. */
export function drawBeastNest(g: CanvasRenderingContext2D, time: number, stage: EggStage, hatching: number | null, tribe: Tribe): void {
  const brush = new Brush(g);
  const sway = swaying(time);
  const beat = 0.5 + 0.5 * Math.sin(time * TAU * (stage > 1 ? 2 : 1));
  const t = hatching ?? 0;
  const burst = span(t, 0.34, 0.5);
  brush.ground(166, 28);
  brush.halo(0, -10, 150, 0.35 + stage * 0.12 + burst * 0.2, '#ff6a18');
  // Ribs that curve around the nest.
  both((side) => {
    brush.horn([[side * 104, 4], [side * 154, -56], [side * 142, -128], [side * 104, -166]], [25, 21, 14, 2.5], { rings: 3, dark: '#a9835c' });
    brush.horn([[side * 70, -4], [side * 104, -56], [side * 100, -102]], [18, 14, 2], { rings: 1, dark: '#a9835c' });
  });
  const twig = (from: Point, to: Point, w: number, color: string) => { brush.fill(tube([from, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 - 8], to], [w, w * 0.9, w * 0.5]), color, { size: 0.5 }); };
  for (const [x, y, x2, y2] of [[-150, -12, -60, -46], [150, -10, 62, -50], [-120, -44, -20, -34], [120, -40, 24, -32]] as const) twig([x, y], [x2, y2], 14, '#4a2d2c');
  for (const [x, w, h, k] of [[-76, 46, 54, 0.2], [74, 46, 52, 0.6], [-26, 52, 38, 0.4], [30, 52, 40, 0.9]] as const) brush.fire(x, -22, w, h + stage * 9, time + k, 0, { light: 0, sparks: 2 });
  // The egg trembles more and more.
  const shake = hatching === null ? [0, 0, 1.4, 3][stage] ?? 0 : t < 0.34 ? 5 : 0;
  const rock2 = Math.sin(time * TAU * (stage > 2 || hatching !== null ? 6 : 4)) * shake;
  if (burst < 1) {
    brush.at([rock2, -6], rock2 * 0.012, () => {
      const grow = 1 + t * 0.14 + burst * 0.12;
      const egg = blob(([[-74, -74], [-62, -142], [-28, -196], [4, -208], [36, -194], [66, -140], [76, -74], [50, -18], [0, -4], [-50, -18]] as Point[]).map(([x, y]): Point => [x * grow, y * grow]), 6.4);
      brush.halo(0, -104, 130 + beat * 14, 0.24 + stage * 0.15 + burst * 0.3, '#ff8a2a');
      brush.fill(egg, '#8a4a44', {
        to: '#3c1f30', axis: [30, -200, -30, -10],
        inside: () => {
          // Scales, and light that shines through the shell.
          for (let row = 0; row < 7; row++) for (let i = -3; i < 4; i++) {
            const [x, y] = [i * 27 + (row % 2) * 13.5, -192 + row * 28];
            brush.light(blob([[x - 14, y], [x, y - 9], [x + 14, y], [x + 9, y + 15], [x, y + 22], [x - 9, y + 15]], 7), mix('#a85a4a', '#4a2636', row / 7 + (i + 3) * 0.04));
            brush.stroke(curve([[x - 12, y + 2], [x, y + 20], [x + 12, y + 2]], 3), '#2f1626', 2.6, 0.6);
          }
          brush.halo(4, -96, 82, (0.12 + stage * 0.2) * (0.7 + beat * 0.3), '#ffb02c');
          if (stage > 1 || hatching !== null) {
            // Something moves in there.
            brush.faint(0.5, () => { brush.light(blob([[-40, -60], [-34, -120], [0, -140], [44, -112], [52, -84], [20, -70], [30, -36], [-16, -24]], 7), '#3a1020'); });
            brush.light(disc(16, -106, 7, 5 + beat * 3), TRIBE_EYES[tribe][1]);
          }
        },
      });
      const wide = 5 + stage * 1.6;
      CRACKS.slice(0, hatching === null ? [0, 1, 3, 6][stage] : 6).forEach((p) => { brush.crack(p, wide + beat * 2, FIRE.glow); brush.stroke(p, FIRE.glow[0], wide * 0.28); });
      if (stage === 3 || hatching !== null) brush.light(poly([[-16, -206], [-8, -184], [2, -196], [12, -180], [26, -202], [6, -212]]), FIRE.glow[0]);
    });
  }
  if (hatching !== null && t > 0.34) {
    // The shell flies apart, and the beast stands in the fire.
    const out = smooth(span(t, 0.38, 0.72));
    brush.halo(0, -100, 210, 0.9 * (1 - span(t, 0.5, 0.95)), '#ffd070');
    brush.fire(0, -14, 150 * (1 - t * 0.5), 260 * bump(t, 0.34, 1), time * 2, 0, { light: 0, sparks: 9 });
    if (out > 0) brush.at([-26, -10 - Math.sin(out * Math.PI) * 26], 0, () => { beast(brush, { action: 'idle', phase: 0.2 }, tribe); }, 0.5 + out * 0.32);
    const fly = span(t, 0.34, 0.92);
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI * (0.06 + (i / 8) * 0.88);
      const d = 60 + fly * (110 + luck(i) * 60);
      const at: Point = [Math.cos(a) * d, -100 + Math.sin(a) * d + fly * fly * 120];
      if (fly < 1) brush.at(at, fly * (i % 2 ? 5 : -6), () => { brush.fill(poly([[-16, -8], [4, -15], [18, -2], [6, 13], [-10, 9]]), '#a85a4a', { to: '#4a2636', axis: [-16, 0, 16, 0], size: 0.4 }); }, (1 - fly * 0.5) * (1 + luck(i) * 0.6));
    }
  }
  // The front of the nest.
  for (const [x, y, x2, y2, w] of [[-158, 2, -40, -8, 17], [156, 4, 30, -6, 17], [-92, 16, 30, -2, 16], [100, 18, -24, 2, 15], [-140, -14, -84, 14, 13], [138, -12, 84, 14, 13]] as const) twig([x, y], [x2, y2], w, y > 10 ? '#7c4a38' : '#5c3530');
  for (const [x, y] of [[-66, 2], [-20, 12], [26, 8], [70, 2], [4, -4]] as const) { const lit = 0.5 + 0.5 * wave(time * 2, x); brush.light(disc(x, y, 9, 6), '#7c1f22'); brush.light(disc(x, y, 6.5, 4), mix(FIRE.glow[2], FIRE.glow[1], lit)); }
  for (const [x, y, turn] of [[-112, 16, 0.3], [120, 18, -0.5]] as const) brush.at([x, y], turn, () => { brush.fill(tube([[-16, 0], [16, 0]], [7, 7]), BONE, { size: 0.35 }); for (const e of [-17, 17]) for (const s of [-3.4, 3.4]) brush.light(disc(e, s, 4.6), BONE); });
  motes(brush, time, 6 + stage * 2, 190, -40, 130, [FIRE.glow[1], FIRE.glow[2]], 4.6);
  banner(brush, -136, 92, 38, 68, tribe, sway, 1);
}
const TRIBE_EYES = [['#f1fbff', '#7fd2ff', '#2b7fe0'], ['#fff1df', '#ff7a55', '#df2a2c']] as const;

// ---------- The beast ----------

interface Moving { action: 'idle' | 'walk' | 'attack' | 'fall'; phase: number }
/** How far one round of its walk goes, in the units of its drawing. */
export const BEAST_STRIDE = 148;

/** It walks on four legs, and still wears a piece of its egg. Feet at 0,0, facing right. */
export function drawBeast(g: CanvasRenderingContext2D, action: Moving['action'], phase: number, tribe: Tribe, gift: GiftLook | null = null): void {
  beast(new Brush(g), { action, phase }, tribe, gift);
}

function beast(brush: Brush, { action, phase }: Moving, tribe: Tribe, gift: GiftLook | null = null): void {
  const time = phase * (action === 'idle' ? 2 : 1);
  const glow = TRIBE_EYES[tribe];
  const sway = (k: number) => Math.sin(time * TAU * (action === 'idle' ? 0.5 : 1) + k) * 4;
  const [CRUST, DEEP, LIT] = ['#6a3a42', '#2c1524', '#a85a4a'];
  const walking = action === 'walk';
  const turn = phase * TAU;
  // When it falls, it rears up, hangs in the air, and crashes onto its belly.
  const falls = action === 'fall';
  const down = falls ? span(phase, 0.46, 0.68) ** 2 : 0;
  // Rears up, and comes down with all its weight when the blow lands.
  const up = falls ? smooth(span(phase, 0, 0.3)) * 1.08 - down * 1.16 : action !== 'attack' ? 0 : phase < 0.34 ? smooth(phase / 0.34) : phase < 0.46 ? 1 - span(phase, 0.34, 0.46) ** 2 * 1.12 : -0.12 * (1 - span(phase, 0.5, 0.9));
  const lunge = action !== 'attack' ? 0 : phase < 0.34 ? -18 * smooth(phase / 0.34) : phase < 0.46 ? lerp(-18, 34, span(phase, 0.34, 0.46)) : 34 * (1 - smooth(span(phase, 0.6, 1)));
  const jaw = falls ? 0.14 + smooth(span(phase, 0, 0.2)) * 0.8 * (1 - span(phase, 0.6, 1) * 0.9) : action !== 'attack' ? 0.14 + 0.05 * wave(time) : clamp(0.14 + bump(phase, 0.1, 0.46) * 1.1);
  const bob = walking ? Math.abs(Math.sin(turn)) * 5 : wave(time) * 2;
  const back: Point = [-66 + lunge, -94 - bob + down * 56];
  const pitch = -up * 0.62;
  const on = (x: number, y: number): Point => [back[0] + x * Math.cos(pitch) - y * Math.sin(pitch), back[1] + x * Math.sin(pitch) + y * Math.cos(pitch)];
  const swing = (k: number): Point => { const p = (phase + k) % 1; const a = BEAST_STRIDE / 4; return p < 0.5 ? [lerp(a, -a, p * 2), 0] : [lerp(-a, a, smooth(p * 2 - 1)), -26 * Math.sin((p * 2 - 1) * Math.PI)]; };
  const feet: Point[] = [];
  const leg = (front: boolean, far: boolean) => {
    const from = front ? on(124, 6) : on(4, 8);
    const [sx, sy] = walking ? swing((front ? 0.25 : 0) + (far ? 0.5 : 0)) : [0, 0];
    const rest = (front ? 68 : -62) + (far ? 24 : 0) + lunge * 0.3 + down * (front ? 62 : -26);
    const foot: Point = front && up > 0 ? [rest + 34 * up, -10 - 118 * up + (far ? 10 : 0)] : [rest + sx, -10 + sy];
    feet.push([foot[0], foot[1] + 12]);
    const knee: Point = front ? [(from[0] + foot[0]) / 2 + 10 + up * 20, (from[1] + foot[1]) / 2 + up * 14] : [(from[0] + foot[0]) / 2 - 13, (from[1] + foot[1]) / 2 - 4];
    const dark = (c: Color) => (far ? mix(c, '#180a20', 0.45) : c);
    const w = front ? 1.16 : 1;
    brush.fill(tube([from, knee, foot], [48 * w, 31 * w, 24 * w]), dark(CRUST), { to: dark(DEEP), axis: [...from, ...foot], size: 0.8 });
    brush.crack([[(from[0] + knee[0]) / 2, (from[1] + knee[1]) / 2], [knee[0] + 4, knee[1]], [(knee[0] + foot[0]) / 2 - 3, (knee[1] + foot[1]) / 2]], far ? 4 : 6, FIRE.glow);
    brush.fill(blob([[foot[0] - 20, foot[1] + 12], [foot[0] - 20, foot[1] - 8], [foot[0] + 2, foot[1] - 14], [foot[0] + 24, foot[1] - 2], [foot[0] + 26, foot[1] + 12]]), dark(LIT), { to: dark(DEEP), axis: [0, foot[1] - 12, 0, foot[1] + 12], size: 0.6 });
    for (const x of [8, 18, 27]) brush.fang(foot[0] + x, foot[1] + 2, 4.6, 11, 0.4);
  };
  const worn = gift === null || falls ? {} : WEARING[gift];
  const places = { time: action === 'idle' ? phase * 2 : phase, size: 1.3, lean: pitch, tips: [], waist: on(66, -14), round: 150, back: on(46, -70), feet };
  worn.behind?.(brush, places);
  leg(false, true);
  leg(true, true);
  // Its tail ends in fire.
  const tail: Point[] = [on(-14, 0), on(-62, -14 + sway(0) * 1.4), on(-100, -46 + sway(1) * 2), on(-124, -94 + sway(2) * 2.6)];
  brush.fill(tube(tail, [44, 29, 20, 11]), CRUST, { to: DEEP, axis: [...on(-10, 0), ...on(-120, -80)], size: 0.7 });
  const end = tail[3] as Point;
  brush.fire(end[0], end[1] + 12, 42, 58, time, -18, { light: 0.35, sparks: 3 });
  // Fire along its back, behind the plates.
  for (const [x, y, w, h, k] of [[-6, -44, 38, 54, 0.1], [34, -66, 48, 74, 0.5], [78, -82, 56, 88, 0.3], [116, -84, 52, 78, 0.8]] as const) { const [fx, fy] = on(x, y); brush.fire(fx, fy + 16, w, h, time + k, -24 + pitch * 30, { light: x === 78 ? 0.35 : 0, sparks: 2 }); }
  brush.at(back, pitch, () => {
    brush.fill(blob([[-34, -4], [-28, -46], [10, -64], [64, -92], [124, -100], [164, -70], [170, -24], [140, 24], [84, 20], [34, 24], [-18, 28]], 7), '#8a4a44', {
      to: DEEP, axis: [90, -100, 50, 28],
      inside: () => {
        // A belly of embers.
        brush.halo(70, 30, 76, 0.8, '#ff6a18');
        for (let i = 0; i < 6; i++) brush.stroke(curve([[-4 + i * 26, 30], [4 + i * 27, 8], [-2 + i * 28, -12]]), '#2a1020', 4, 0.5);
        for (const p of [[[20, -40], [34, -22], [24, -6], [40, 10]], [[78, -72], [70, -44], [88, -24], [76, 2]], [[126, -80], [132, -50], [118, -30], [134, -4]], [[34, -22], [58, -18]], [[88, -24], [108, -20]]] as Point[][]) brush.crack(p, 7, FIRE.glow);
      },
    });
    // Plates like the shell it came from.
    for (const [x, y, s, a] of [[-14, -50, 0.8, -0.5], [20, -68, 1, -0.4], [58, -88, 1.16, -0.3], [100, -102, 1.26, -0.06], [138, -92, 1.05, 0.34]] as const) brush.at([x, y], a, () => { brush.fill(poly([[-20, 14], [-16, -12], [2, -32], [18, -10], [20, 14], [0, 20]]), LIT, { to: '#55283a', axis: [0, -30, 0, 18], size: 0.6, inside: () => { brush.stroke([[0, -30], [1, 18]], '#ffb35c', 2, 0.5); } }); }, s);
  });
  leg(false, false);
  leg(true, false);
  // The cloth of whoever hatched it.
  const neck = on(148, -44);
  brush.fill(tube([on(122, -92), on(148, -50), on(140, 6)], [17, 21, 15]), tribe === 0 ? '#4f97bd' : '#c04a3a', { to: tribe === 0 ? '#285674' : '#6e2430', axis: [...on(120, -90), ...on(140, 6)], size: 0.6 });
  brush.fill(disc(...on(150, 6), 10), '#f2c14a', { size: 0.4 });
  brush.light(disc(...on(150, 6), 4.6), glow[1]);
  brush.at(neck, pitch * 0.4 + (walking ? Math.sin(turn * 2) * 0.03 : wave(time, 1) * 0.02) + (action === 'attack' ? bump(phase, 0.36, 0.7) * 0.22 : 0), () => {
    // The lower jaw, and a throat full of fire.
    brush.fill(tube([[-26, 6], [14, 0]], [72, 62]), CRUST, { to: DEEP, axis: [0, -30, 0, 40] });
    const throat = jaw * 34;
    brush.light(blob([[8, -8], [50, -14], [92, -4], [90, 8 + throat], [48, 18 + throat], [10, 20]], 7), mix(FIRE.glow[2], DARK, 0.5 - jaw * 0.4));
    if (jaw > 0.4) { brush.halo(52, 6, 62 * jaw, 0.8, '#ffb02c'); brush.light(blob([[16, -4], [56, -8], [78, 2 + throat * 0.4], [50, 10 + throat * 0.7], [18, 12]], 7), FIRE.glow[1]); brush.light(blob([[22, 0], [50, -3], [58, 2 + throat * 0.3], [44, 6 + throat * 0.4]], 7), FIRE.glow[0]); }
    brush.at([10, 10], jaw * 0.66, () => {
      for (const [x, long] of [[40, 15], [56, 18], [72, 24]] as const) brush.at([x, 4], Math.PI, () => { brush.fang(0, 0, 6.4, long, -0.2); });
      brush.fill(blob([[-14, -2], [20, 0], [60, 2], [84, -2], [82, 14], [50, 24], [8, 24]], 7), LIT, { to: DEEP, axis: [0, 0, 0, 24], size: 0.7 });
    });
    for (const [x, long] of [[42, 17], [58, 15], [74, 18], [90, 26]] as const) brush.fang(x, -8, 6.6, long, -0.2);
    brush.fill(blob([[-34, 12], [-40, -28], [-20, -60], [20, -66], [52, -50], [84, -42], [106, -26], [106, -8], [84, -2], [44, -4], [18, 2], [4, 18]], 7), '#9a5448', {
      to: '#45202f', axis: [30, -66, 10, 16],
      inside: () => { brush.light(blob([[40, -50], [84, -46], [112, -24], [96, -22], [66, -32]], 7), '#c47a5c'); for (const p of [[[-28, -20], [-12, -8], [-20, 8]], [[60, -34], [68, -22], [62, -12]]] as Point[][]) brush.crack(p, 6, FIRE.glow); },
    });
    brush.light(blob([[92, -30], [101, -25], [96, -20], [89, -24]], 6), DARK);
    // Burning eyes in the colour of its tribe, under a heavy brow.
    brush.light(blob([[14, -36], [34, -44], [52, -32], [38, -22], [20, -24]], 7), DARK);
    brush.halo(34, -32, 30, 0.8, glow[1]);
    for (const [k, color] of [[1.1, glow[2]], [0.78, glow[1]], [0.4, glow[0]]] as const) brush.light(poly([[34 - 12 * k, -33 - 6 * k], [34 + 13 * k, -33 + 2 * k], [34 + 4 * k, -33 + 8 * k], [34 - 9 * k, -33 + 5 * k]]), color);
    brush.fill(poly([[4, -46], [30, -56], [60, -38], [54, -32], [30, -44], [10, -38]]), LIT, { size: 0.6 });
    brush.horn([[-22, -34], [-52, -52], [-58, -84], [-34, -106]], [24, 20, 13, 2], { rings: 3, color: '#f4dcb4', dark: '#8a5a44' });
    // The top of its egg, like a helmet that is too small.
    brush.at([4, -58], -0.12, () => {
      brush.fill(poly([[-34, 4], [-30, -20], [-12, -38], [10, -40], [30, -24], [36, 2], [26, -5], [18, 8], [6, -4], [-6, 9], [-18, -3], [-26, 8]]), '#c4705a', {
        to: '#6e3444', axis: [0, -40, 0, 8], size: 0.6,
        inside: () => { for (const [x, y] of [[-16, -18], [6, -24], [22, -12], [-2, -6]] as const) brush.light(blob([[x - 9, y], [x, y - 7], [x + 9, y], [x, y + 10]], 6), '#e0937a'); },
      });
    });
    brush.horn([[-4, -52], [-22, -84], [-12, -116], [14, -130]], [22, 18, 12, 2], { rings: 3 });
  });
  worn.front?.(brush, places);
  if (action === 'attack') {
    // The ground breaks where it lands.
    const hit = span(phase, 0.45, 0.74);
    if (hit > 0 && hit < 1) {
      ripple(brush, 104, -2, 20 + hit * 78, FIRE.glow[1], 13 * (1 - hit), 1 - hit, 0.28);
      burst(brush, [104, -4], hit, 104, 17, [FIRE.glow[2], FIRE.glow[1]]);
    }
  }
}

// ---------- Mirror Pool ----------

/** Still water that stands upright between two serpents of stone. `ready` shows a reflection, and `copying` runs from 0 to 1. */
export function drawMirrorPool(g: CanvasRenderingContext2D, time: number, ready: boolean, copying: number | null, tribe: Tribe): void {
  const brush = new Brush(g);
  const sway = swaying(time);
  const t = copying ?? 0;
  const lit = copying !== null ? 1 : ready ? 0.72 + 0.28 * wave(time) : 0.2;
  const [cx, cy, rx, ry] = [0, -126, 72, 104] as const;
  brush.light(disc(0, 2, 158, 36), '#31404c');
  brush.light(disc(0, 2, 146, 29), '#123a7c');
  brush.light(disc(0, 2, 138, 25), '#1f5fb4', '#0f2c66', [0, -24, 0, 28]);
  for (let i = 0; i < 2; i++) { const grow = cycle(time / 2, i / 2); ripple(brush, 0, 4, 46 + grow * 84, '#8fdcff', 3 * (1 - grow) + 0.5, 0.7 * (1 - grow), 0.19); }
  brush.halo(cx, cy, 150, 0.2 + lit * 0.45, '#7fa8ff');
  // The mirror.
  brush.fill(disc(cx, cy, rx + 15, ry + 15), '#77839a', { to: '#3a4258', axis: [cx, cy - ry, cx, cy + ry] });
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; brush.light(disc(cx + Math.cos(a) * (rx + 7.5), cy + Math.sin(a) * (ry + 7.5), 3.6), i % 2 ? mix('#4a5a78', '#8fdcff', lit) : '#aeb8c8'); }
  const water = disc(cx, cy, rx, ry);
  brush.fill(water, mix('#1a3a78', '#4f9df0', lit * 0.7), {
    to: mix('#0a1a44', '#1c4fb8', lit * 0.7), axis: [cx - 40, cy - ry, cx + 30, cy + ry], glow: true,
    inside: () => {
      const { g: canvas } = brush;
      // Rings run over the surface.
      canvas.lineWidth = 3;
      for (let i = 0; i < 3; i++) { const grow = cycle(time / 2, i / 3); canvas.strokeStyle = `rgba(200,240,255,${0.5 * (1 - grow) * (0.4 + lit)})`; canvas.stroke(disc(cx, cy + 10, rx * grow * 1.3, ry * grow * 1.3)); }
      if (ready || copying !== null) {
        // Someone looks back at you.
        brush.at([cx, cy + 64 + wave(time, 1) * 2 - t * 10], 0, () => {
          brush.halo(0, -60, 76, 0.7, '#a8dcff');
          brush.faint(0.92, () => {
            brush.light(blob([[-52, 60], [-46, 2], [-30, -24], [-34, -70], [0, -96], [34, -70], [30, -24], [46, 2], [52, 60]], 7), '#102a66');
            both((side) => { brush.light(tube([[side * 20, -84], [side * 42, -104], [side * 34, -128]], [14, 11, 2]), '#102a66'); });
          });
          both((side) => { brush.halo(side * 13, -58, 18, 0.9, '#ffffff'); brush.light(poly([[side * 23, -68], [side * 5, -58], [side * 9, -51], [side * 20, -55]]), '#f1fbff'); });
        });
      }
      // The shine on the glass.
      brush.faint(0.26 + lit * 0.14, () => { brush.light(poly([[cx - 84, cy - 34], [cx - 10, cy - 120], [cx + 16, cy - 120], [cx - 84, cy + 2]]), '#ffffff'); brush.light(poly([[cx - 84, cy + 16], [cx + 34, cy - 120], [cx + 42, cy - 120], [cx - 84, cy + 26]]), '#ffffff'); });
    },
  });
  // Two serpents hold it.
  both((side) => {
    const p: Point[] = [[side * 40, 8], [side * 104, -8], [side * 118, -72], [side * 98, -140], [side * 112, -196], [side * 78, -232]];
    brush.fill(tube(p, [20, 33, 33, 28, 24, 20]), '#5b8fc4', {
      to: '#23406e', axis: [0, -232, 0, 8],
      inside: () => { for (const [i, [x, y]] of curve(p, 5).entries()) if (i % 2 === 0) brush.stroke(curve([[x - 16, y - 6], [x, y + 6], [x + 16, y - 6]], 3), i % 4 ? '#8fd0f5' : '#1b2f5a', 3, 0.7); },
    });
    brush.at([side * 78, -234], 0, () => {
      brush.g.scale(-side, 1);
      brush.at([0, 0], 0.16, () => { brush.at([-4, 8], 0, () => { fin(brush, sway, 0.5, true); }, 0.6); });
      brush.fill(blob([[-20, 12], [-22, -12], [-2, -24], [26, -16], [48, -4], [46, 8], [20, 14]], 7), '#7fb6e4', { to: '#2f5a94', axis: [0, -24, 0, 14], size: 0.6 });
      brush.stroke([[46, 4], [22, 6], [8, 2]], '#16305f', 3);
      brush.fang(38, 5, 3.6, 12, 0);
      brush.halo(10, -7, 18, 0.5 + lit * 0.4, '#8fdcff');
      brush.light(poly([[0, -12], [18, -7], [12, -1], [3, -4]]), mix('#2f6ac0', '#f1fbff', lit));
      brush.fill(poly([[-4, -16], [8, -20], [24, -9], [20, -7], [6, -14]]), '#a8d4f4', { size: 0.35 });
    });
  });
  // A moon of bone at the top.
  brush.fill(blob([[-34, -256], [-20, -234], [0, -227], [20, -234], [34, -256], [22, -248], [0, -243], [-22, -248]], 7), BONE, { to: '#c79d6c', axis: [0, -256, 0, -227], size: 0.5 });
  brush.light(disc(0, -258 + wave(time) * 2, 8), mix('#4a5a78', '#e8feff', lit));
  brush.halo(0, -258, 30, lit * 0.7, '#a8dcff');
  for (const [x, y, r] of [[-142, 10, 17], [-104, 24, 15], [106, 24, 16], [144, 8, 18]] as const) boulder(brush, [x, y], r, { tint: '#aab8d0' });
  if (copying !== null) {
    // It climbs out of the water, and stands up.
    const out = smooth(span(t, 0.12, 0.8));
    const y = lerp(70, 0, out);
    brush.g.save();
    brush.g.beginPath();
    brush.g.rect(-200, -400, 400, 404);
    brush.g.clip();
    brush.at([6, 16 + y], 0, () => {
      const body = blob([[-44, 8], [-40, -42], [-28, -70], [-32, -112], [0, -138], [34, -112], [30, -70], [44, -42], [48, 8]], 7);
      brush.light(body, '#175fc4');
      brush.fill(body, '#3f9ff2', { to: '#1c62d8', axis: [0, -138, 0, 8], inside: () => { brush.stream([[-22, -110], [-26, -70], [-16, -30], [-26, 10]], [7, 10, 10, 12], time, 2); brush.stream([[20, -96], [24, -60], [16, -20], [26, 10]], [6, 8, 9, 10], time + 0.5, 2); } });
      both((side) => { const a = out * 0.8; brush.light(tube([[side * 36, -62], [side * (66 + 10 * a), -52 - 40 * a], [side * (72 + 14 * a), -18 - 84 * a]], [19, 17, 12]), '#2f86f0'); brush.light(tube([[side * 18, -124], [side * 42, -146], [side * 32, -172]], [14, 11, 2]), '#62d4ff'); brush.light(poly([[side * 22, -106], [side * 4, -96], [side * 8, -88], [side * 20, -93]]), '#ffffff'); });
    });
    brush.g.restore();
    const splash = bump(t, 0.08, 0.7);
    if (splash > 0) brush.foam(Array.from({ length: 11 }, (_, i) => [(i - 5) * 15 + (luck(i + 9) - 0.5) * 12, 8 - splash * (4 + luck(i) * 20 * (1 - Math.abs(i - 5) / 6)), splash * (8 + luck(i + 3) * 9)] as const));
    for (let i = 0; i < 10; i++) { const fly = span(t, 0.1 + luck(i) * 0.2, 0.66 + luck(i) * 0.3); if (fly > 0 && fly < 1) brush.light(disc((i - 4.5) * 24 * (0.5 + fly), -10 - Math.sin(fly * Math.PI) * (60 + luck(i + 5) * 70), 6.4 * (1 - fly * 0.5), 8), i % 2 ? '#ffffff' : '#62d4ff'); }
  }
  banner(brush, -142, 84, 36, 62, tribe, sway, 1);
}

// ---------- Sleeping Giant ----------

/**
 * A hill beside the road that is asleep. `rise` runs from 0, where it lies, to 1, where it stands. `blow` runs from 0
 * to 1 through two strikes with its fists while it is awake, or is null.
 */
export function drawSleepingGiant(g: CanvasRenderingContext2D, time: number, rise: number, blow: number | null, tribe: Tribe): void {
  const brush = new Brush(g);
  const sway = swaying(time);
  const up = smooth(rise);
  const breath = wave(time) * (1 - up) * 5;
  const shake = rise > 0 && rise < 0.5 ? Math.sin(rise * 120) * 2.4 * (1 - rise * 2) : 0;
  const lit = clamp(rise * 2.4 - 0.5);
  brush.light(disc(0, 8, 172, 30), '#2a3326');
  const fistAt = (side: -1 | 1): number => { if (blow === null) return 0; const k = (blow + (side < 0 ? 0 : 0.5)) % 1; return k < 0.55 ? smooth(k / 0.55) : k < 0.7 ? 1 - span(k, 0.55, 0.7) ** 2 : 0; };
  const chest = -74 - up * 96;
  const width = lerp(168, 112, up);
  const arm = (side: -1 | 1) => {
    const raise = fistAt(side);
    const from: Point = [side * width * 0.76, chest + 4];
    const rest: Point = [side * lerp(112, 142, up), lerp(2, -22, up)];
    const fist: Point = [lerp(rest[0], side * 104, raise), lerp(rest[1], chest - 138, raise) - breath * 0.2];
    const elbow: Point = [side * lerp(142, 168, up) + side * raise * 10, lerp(-44, chest + 58, up) * (1 - raise * 0.1) - raise * 66];
    brush.fill(tube([from, elbow, fist], [64, 52, 42]), '#6f7a52', { to: '#3f4a3c', axis: [...from, ...fist] });
    boulder(brush, elbow, 27, { dark: 0.08 });
    brush.at(fist, 0, () => {
      boulder(brush, [0, 0], 41, { dark: 0.04, crack: lit > 0.3 ? EARTH.glow : null });
      for (const x of [-22, 0, 22]) boulder(brush, [x, 22], 14, { moss: false, dark: 0.06 });
    });
    const hit = blow === null ? 0 : span((blow + (side < 0 ? 0 : 0.5)) % 1, 0.68, 0.98);
    if (hit > 0 && hit < 1) { ripple(brush, fist[0], 10, 34 + hit * 52, '#d9f59a', 12 * (1 - hit), 1 - hit, 0.28); for (let i = 0; i < 6; i++) { const a = -Math.PI * (0.1 + i * 0.16); const d = 28 + hit * 62; boulder(brush, [fist[0] + Math.cos(a) * d, 4 + Math.sin(a) * d], 8 * (1 - hit) + 0.5, { moss: false }); } }
  };
  brush.at([shake, 0], 0, () => {
    // Legs, once it stands.
    if (up > 0.12) both((side) => {
      const x = side * 52;
      brush.fill(tube([[x * 0.9, chest + 86], [x, 2]], [66, 58]), '#6f7a52', { to: '#3a4238', axis: [0, chest + 60, 0, 10] });
      boulder(brush, [x * 1.06, 4], 31, { dark: 0.1 });
    });
    // The hill is its back.
    const high = lerp(-150, -250, up) - breath;
    const hill: Point[] = [[-width, lerp(12, -52, up)], [-width * 0.94, lerp(-56, -148, up)], [-width * 0.56, high * 0.9], [0, high], [width * 0.58, high * 0.88], [width * 0.95, lerp(-50, -144, up)], [width, lerp(12, -52, up)], [0, lerp(20, -40, up)]];
    brush.fill(blob(hill, 6.4), '#8fb34c', {
      to: '#46603a', axis: [30, high, -20, 10],
      inside: () => {
        // Stone shows through the grass.
        for (const [x, y, r] of [[-0.66, 0.34, 25], [0.58, 0.42, 29], [0.3, 0.16, 20], [-0.2, 0.3, 17]] as const) { const at: Point = [x * width, lerp(0, high, 0.1 + y * 1.3)]; brush.light(poly([[at[0] - r, at[1] + r * 0.5], [at[0] - r * 0.8, at[1] - r * 0.5], [at[0] + r * 0.1, at[1] - r * 0.8], [at[0] + r, at[1] - r * 0.1], [at[0] + r * 0.6, at[1] + r * 0.6]]), STONE.main, STONE.dark, [...at, at[0], at[1] + r]); }
        brush.light(blob([[-width * 1.1, high * 0.4], [-width * 0.6, high * 0.96], [0, high * 1.1], [width * 0.7, high * 0.94], [width * 0.5, high * 0.7], [0, high * 0.82], [-width * 0.5, high * 0.66]], 7), '#b5da68');
        for (let i = 0; i < 20; i++) { const [x, y] = [(luck(i) - 0.5) * width * 1.8, high * (0.2 + luck(i + 30) * 0.72)]; brush.stroke([[x - 4, y - 7], [x, y], [x + 4, y - 8]], '#3f5f32', 2.4, 0.5); }
        // Light wakes up in it.
        if (lit > 0) brush.faint(lit, () => { brush.crack([[-36, high * 0.46], [-14, high * 0.54], [0, high * 0.44], [18, high * 0.54], [40, high * 0.44]], 11, EARTH.glow); });
      },
    });
    // Trees and flowers that grew while it slept.
    for (const [x, k, s] of [[-0.5, 0.9, 1.35], [-0.24, 1.0, 1.7], [0.4, 0.96, 1.5], [0.66, 0.78, 1.1]] as const) brush.at([x * width, high * k + 6], x * (0.3 + up * 0.3) + shake * 0.03, () => { tree(brush, [0, 0], s); });
    for (let i = 0; i < 9; i++) brush.light(disc((luck(i + 7) - 0.5) * width * 1.6, high * (0.3 + luck(i + 50) * 0.56), 3.6), ['#fff3c4', '#ffb35c', '#ffd6e8'][i % 3] ?? '#ffffff');
    // Its head lies on its arms, and looks up when it wakes.
    const head: Point = [lerp(-34, 4, up), lerp(-38, chest - 64, up) - breath * 0.6];
    brush.at(head, lerp(-0.14, 0, up), () => {
      brush.fill(poly([[-62, 30], [-70, -12], [-48, -46], [0, -58], [50, -46], [70, -10], [60, 32], [30, 46], [-32, 46]]), STONE.light, {
        to: '#6a6c64', axis: [0, -56, 0, 46],
        inside: () => {
          brush.light(poly([[-74, 30], [-74, -14], [-48, -50], [-36, -18], [-46, 20], [-34, 50]]), '#dcd9c8', STONE.main, [-60, -40, -40, 40]);
          brush.stroke([[44, 8], [52, 18], [46, 30]], '#54565a', 3, 0.7);
        },
      });
      brush.fill(blob([[-76, -8], [-58, -50], [0, -70], [60, -50], [76, -8], [58, -20], [44, -34], [20, -24], [2, -38], [-20, -24], [-42, -36], [-58, -18]], 7), EARTH.light, { to: EARTH.mid, axis: [0, -68, 0, -18], size: 0.7 });
      // A long nose, a beard of roots, and closed eyes. So it is no beast, and no gathering site either.
      both((side) => {
        if (lit < 0.15) { brush.stroke(curve([[side * 14, -2], [side * 29, 5], [side * 46, -2]]), '#3f413f', 5.5); for (const x of [22, 30, 38]) brush.stroke([[side * x, 4], [side * (x + 2), 10]], '#3f413f', 3); }
        else {
          const r = 12 * lit;
          brush.light(disc(side * 29, 0, 17, 5 + r * 0.75), DARK);
          brush.halo(side * 29, 0, 38, 0.8 * lit, EARTH.halo);
          brush.light(disc(side * 29, 0, r * 0.9, r * 0.84), EARTH.glow[2]);
          brush.light(disc(side * 29, 0, r * 0.66, r * 0.62), EARTH.glow[1]);
          brush.light(disc(side * 29, 0, r * 0.3), '#ffffff');
        }
        brush.fill(poly([[side * 8, -12], [side * 26, -20 + lit * 4], [side * 54, -16 - lit * 8], [side * 50, -6 - lit * 6], [side * 26, -9 + lit * 5]]), '#8d8c80', { size: 0.5 });
      });
      brush.fill(blob([[-9, -10], [9, -10], [15, 16], [0, 26], [-15, 16]], 7), '#b9b7a8', { to: '#8d8c80', axis: [0, -10, 0, 26], size: 0.6 });
      const open = lit * (blow === null ? 0.7 : 1);
      if (open > 0.1) brush.light(blob([[-26, 30], [0, 25], [26, 30], [20, 32 + open * 12], [-20, 32 + open * 12]], 7), DARK);
      for (const [x, long] of [[-36, 34], [-22, 46], [-7, 54], [9, 52], [24, 44], [38, 32]] as const) brush.fill(tube([[x, 34 + open * 10], [x * 1.1 + sway(x) * 0.5, 34 + long * 0.5 + open * 10], [x * 1.02 + sway(x + 1) * 0.9, 34 + long * lerp(0.5, 1, up) + open * 10]], [14, 11, 2]), x % 2 ? EARTH.main : EARTH.mid, { size: 0.45 });
    });
    both(arm);
  });
  if (rise < 0.2) for (let i = 0; i < 3; i++) {
    // It snores.
    const k = cycle(time / 2, i / 3);
    const [x, y, s] = [-4 + k * 46, -84 - k * 88, 5 + k * 9];
    brush.faint(1 - k, () => { brush.stroke([[x - s, y - s], [x + s, y - s], [x - s, y + s], [x + s, y + s]], '#f4ffc8', 4.4); });
  }
  if (rise > 0 && rise < 1) for (let i = 0; i < 10; i++) { const fall = span(rise, luck(i) * 0.4, 0.6 + luck(i) * 0.4); if (fall > 0 && fall < 1) brush.light(blob([[-6, 0], [0, -4], [7, 1], [0, 5]].map(([x = 0, y = 0]): Point => [x + (luck(i + 3) - 0.5) * 260, y - 190 + fall * 180])), i % 2 ? '#8a6a48' : EARTH.light); }
  banner(brush, -158, 88, 38, 66, tribe, sway, 1);
}

// ---------- Sky Sling ----------

/** A giant sling for whole units. `throwing` runs from 0 to 1, or is null. */
export function drawSkySling(g: CanvasRenderingContext2D, time: number, throwing: number | null): void {
  const brush = new Brush(g);
  const sway = swaying(time);
  const t = throwing ?? 0;
  brush.ground(158, 26);
  // Drawn back, let go, and trembling until it is still again.
  const pull = throwing === null ? 0.16 + wave(time) * 0.03 : t < 0.42 ? lerp(0.16, 1, smooth(t / 0.42)) : t < 0.5 ? lerp(1, -0.62, span(t, 0.42, 0.5)) : lerp(-0.62, 0.16, span(t, 0.5, 1)) + Math.sin(span(t, 0.5, 1) * 22) * 0.24 * (1 - span(t, 0.5, 1));
  const tips: readonly [Point, Point] = [[-104 + pull * 7, -234 + pull * 7], [110 - pull * 7, -240 + pull * 7]];
  const cup: Point = [3 - pull * 54, -140 + pull * 92];
  // Stairs up to it, and a floor of planks.
  for (const [x, y, w] of [[122, 4, 54], [108, -10, 44]] as const) brush.fill(poly([[x - w / 2, y + 12], [x - w / 2, y], [x + w / 2, y], [x + w / 2, y + 12]]), '#b07a4e', { size: 0.4 });
  brush.fill(poly([[-96, 10], [-84, -20], [92, -20], [102, 10]]), '#a06a42', { to: '#5a3628', axis: [0, -20, 0, 10], inside: () => { for (const x of [-60, -30, 0, 30, 60]) brush.stroke([[x, -22], [x * 1.1, 12]], '#4a2d28', 3, 0.7); } });
  const cord = (from: Point, color: string, w: number) => { brush.stroke(curve([from, [(from[0] + cup[0]) / 2, (from[1] + cup[1]) / 2 + 9 * (1 - Math.abs(pull))], cup]), color, w); };
  cord(tips[1], '#7c4d30', 9);
  // Two enormous horns, wrapped in cloth.
  ([[-1, tips[0]], [1, tips[1]]] as const).forEach(([side, tip]) => {
    brush.horn([[side * 26, 4], [side * 70, -56], [side * 92, -140], [tip[0], tip[1] - 2]], [40, 35, 27, 16], { rings: 4 });
    for (const [k, color] of [[0.52, FIRE.main], [0.57, AIR.main], [0.62, FIRE.light]] as const) { const [a, b]: [Point, Point] = [[side * 70, -56], [side * 92, -140]]; const p: Point = [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; brush.fill(tube([[p[0] - 18, p[1] + side * 4], [p[0] + 18, p[1] - side * 4]], [9, 9]), color, { size: 0.35 }); }
    brush.fill(disc(tip[0], tip[1] + 3, 15, 11), '#8a5638', { size: 0.45 });
    blades(brush, [tip[0], tip[1] - 16], 20, (time / 2) * TAU * side, side < 0 ? 1 : 0);
  });
  boulder(brush, [-36, 8], 22);
  boulder(brush, [34, 10], 20, { moss: false });
  // A skull of a bird where they meet.
  brush.at([2, -36], 0, () => {
    brush.fill(blob([[-32, -18], [0, -34], [32, -18], [26, 8], [9, 20], [0, 44], [-9, 20], [-26, 8]], 7), BONE, { to: '#c79d6c', axis: [0, -32, 0, 40], size: 0.6, inside: () => { brush.light(poly([[-9, 12], [9, 12], [0, 48]]), '#f0793a', '#a3331f', [0, 12, 0, 44]); } });
    both((side) => { brush.light(disc(side * 15, -6, 8.5, 8), DARK); brush.light(disc(side * 15, -6, 4.2), AIR.glow[1]); brush.light(disc(side * 15 - 1, -7, 1.7), '#ffffff'); });
    for (const [i, x] of [-22, -8, 8, 22].entries()) brush.feather([x * 0.6, -28], [x * 1.9, -66 + Math.abs(x) * 0.7 + sway(i) * 0.5], 14, i % 2 ? AIR.light : '#e4602f', i % 2 ? AIR.mid : '#8a2527');
  });
  // The cup, with a ball of wind in it.
  const load = throwing === null ? 0.85 : t < 0.42 ? 0.85 + t * 0.9 : 0;
  brush.halo(cup[0], cup[1] - 16, 66, 0.5, AIR.halo);
  if (load > 0) for (let i = 0; i < 3; i++) { const from = time * TAU + i * 2.1; brush.gust(Array.from({ length: 9 }, (_, j): Point => { const a = from + (j / 8) * 3.6; const r = (20 + i * 6) * load; return [cup[0] + Math.cos(a) * r, cup[1] - 20 + Math.sin(a) * r * 0.62 - i * 4]; }), 11); }
  brush.fill(blob([[cup[0] - 46, cup[1] - 15], [cup[0], cup[1] + 1], [cup[0] + 46, cup[1] - 15], [cup[0] + 29, cup[1] + 20], [cup[0], cup[1] + 29], [cup[0] - 29, cup[1] + 20]], 7), '#b9703e', { to: '#6b3a2a', axis: [0, cup[1] - 12, 0, cup[1] + 28], size: 0.7, inside: () => { brush.stroke(curve([[cup[0] - 40, cup[1] - 4], [cup[0], cup[1] + 13], [cup[0] + 40, cup[1] - 4]]), '#ffd9a0', 3); } });
  cord([tips[0][0], tips[0][1]], '#a06a42', 10);
  if (throwing !== null && t > 0.42) {
    // The wind carries whoever was in it up and away to the right.
    const fly = span(t, 0.42, 0.86);
    if (fly < 1) brush.faint(1 - fly ** 2, () => { for (const [i, k] of [0, -22, 20].entries()) brush.gust(Array.from({ length: 6 }, (_, j): Point => { const q = Math.max(0, fly * 1.2 - j * 0.1); return [cup[0] * 0.2 + k * 0.6 + q * 190, -130 + k * 0.5 - q * 190 + i * 6]; }), 30 - i * 6); });
    ripple(brush, 0, -140, 40 + fly * 90, '#ffffff', 9 * (1 - fly), 1 - fly, 0.5);
  }
  brush.fill(tube([[-142, 12], [-142, -116]], [9, 7]), WOOD, { size: 0.5 });
  const sock: Point[] = [[-142, -112], [-120, -116 + sway(0)], [-98, -108 + sway(1)], [-74, -114 + sway(2) * 1.4]];
  brush.fill(tube(sock, [24, 20, 15, 8]), '#f0793a', { size: 0.5, inside: () => { for (const x of [-126, -102, -80]) brush.light(poly([[x - 5, -140], [x + 6, -140], [x + 6, -90], [x - 5, -90]]), '#fdf3dc'); } });
}

