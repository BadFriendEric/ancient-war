// What a gift looks like on whoever wears it. Each has a place of its own, so that it changes the outline there and can be
// told apart on a phone: coals where it hits, a band of water around the middle, wings of wind on the back, and a stone
// with roots on the back and stone around the feet.
import type { Gift } from '../../../sim';
import { ink, light, M, part } from './kit';
import { chestAt, type Leg } from './motion';
import { at, brushed, css, curve, form, type G, halo, luck, oval, type Point, ribbon, shine, stroke, TAU } from './paint';
import type { Character, Moment } from './record';
import { around, climbing, onStage } from './stage';
import { rock } from './stoneBearer';

type Wears = (g: G, now: Moment, who: Character, size: number) => void;
const WATER = ['#071634', '#14489a', '#2b8fe6', '#7fdcff', '#f2fdff'] as const;
const WIND = ['#0c3442', '#2c8792', '#7fe0d2', '#d2fff4', '#ffffff'] as const;
const WIDTHS = [1.35, 1, 0.72, 0.4, 0.16] as const;
const layered = (g: G, line: readonly Point[], width: number, tones: readonly string[], taper: number): void => { tones.forEach((tone, i) => { brushed(g, line, tone, width * (WIDTHS[i] ?? 0.2), taper); }); };

/** Cracked coal on what it hits with. Small and dark, because large flames mean that someone burns. */
const coals: Wears = (g, now, who, size) => {
  who.tips(now.joints).forEach((place, i) => { at(g, place, 0, () => {
    halo(g, 0, 0, 44, '#ff5a1c', 0.6);
    for (let n = 0; n < 5; n++) { const [t] = now.cycle(1, n / 5 + i * 0.3); const r = 4.4 * (1 - t); g.fillStyle = css('#6e1418'); g.fill(oval((luck(n + i) - 0.5) * 30 - t * 10, 12 + t * 54, r * 1.4).path); g.fillStyle = t < 0.5 ? '#ffc04a' : '#ff5a14'; g.fill(oval((luck(n + i) - 0.5) * 30 - t * 10, 12 + t * 54, r).path); }
    const whole = form([[-19, 4, true], [-15, -12, true], [-2, -18, true], [13, -14, true], [20, 1, true], [12, 15, true], [-8, 17, true]]);
    shine(g, whole, '#ff6a1c', '#ff5a14', 12); g.lineWidth = 3.4; g.strokeStyle = '#14060c'; g.stroke(whole.path);
    g.fillStyle = '#34161e'; for (const p of [[[-17, 2], [-14, -11], [-4, -16], [-2, -7], [-8, 2]], [[1, -17], [12, -13], [18, 0], [8, 3], [2, -5]], [[-15, 7], [-6, 6], [0, 0], [6, 8], [9, 14], [-7, 15]]] as Point[][]) g.fill(form(p.map(([x, y]) => [x, y, true] as const)).path);
    brushed(g, [[-10, -9], [-3, -12], [1, -14]], css('#ffd8b0', 0.7), 2, 0.5);
  }, size); });
};

/** One half of a ring of water around the body, and drops that go round with it. */
const ring = (front: boolean): Wears => (g, now, { build }, size) => {
  const [x, y] = now.joints.hip; const r = (build.hips * 0.5 + 34) * size;
  const line = Array.from({ length: 13 }, (_, i): Point => { const a = (front ? 0 : Math.PI) + (i / 12) * Math.PI; return [x + Math.cos(a) * r, y - 6 + Math.sin(a) * r * 0.32 + now.wave(1, a * 2) * 4]; });
  if (front) halo(g, x, y, r * 1.2, '#2f9dff', 0.3);
  // As wide at the sides as in the middle of the back, so that both halves meet.
  for (const [i, tone] of WATER.entries()) { const w = 15 * size * (WIDTHS[i] ?? 0.2); g.fillStyle = tone; g.fill(ribbon(line, line.map((_, n) => w * (0.5 + 0.5 * Math.sin((n / 12) * Math.PI))), 3).path); }
  for (let i = 0; i < 4; i++) { const from = ((now.phase + i / 4) % 1) * 9; brushed(g, curve(line, 4).slice(Math.floor(from * 5), Math.floor(from * 5) + 9), '#f2fdff', 2.6, 0.9); }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4 + now.phase) * TAU;
    if (Math.sin(a) > 0 !== front) continue;
    const [dx, dy] = [x + Math.cos(a) * r * 1.06, y - 34 + Math.sin(a) * r * 0.32];
    for (const [k, color] of [[1.35, '#071634'], [1, '#2b8fe6'], [0.6, '#9fe4ff']] as const) { g.fillStyle = color; g.fill(form([[dx, dy - 13 * k, true], [dx + 6.6 * k, dy + 1], [dx, dy + 8 * k], [dx - 6.6 * k, dy + 1]]).path); }
    g.fillStyle = '#ffffff'; g.fill(oval(dx - 1.6, dy, 1.6, 2.2).path);
  }
};

/** Two wings of three long feathers of wind each. */
const wings: Wears = (g, now, _, size) => {
  const place = chestAt(now.joints, -12, 8);
  halo(g, place[0] - 50 * size, place[1] - 30, 95 * size, '#5fe0d0', 0.35);
  for (const far of [true, false]) { const beat = now.wave(1.5, far ? 0.7 : 0) * 0.14; for (const [i, turn, long] of [[0, -1.02, 118], [1, -0.56, 134], [2, -0.1, 108]] as const) {
    const a = Math.PI - turn + beat * (1.3 - i * 0.3) + (far ? 0.36 : 0);
    const point = (k: number, bend: number): Point => [place[0] + (far ? 12 : 0) + Math.cos(a + bend) * long * k * size, place[1] + Math.sin(a + bend) * long * k * size];
    layered(g, [point(0.02, 0), point(0.38, 0.2), point(0.76, 0.13), point(1, -0.16)], (far ? 16 : 21) * size, far ? WIND.slice(0, 3) : WIND, 0.8);
  } }
};

const ROOT = { hi: '#c08a58', base: '#7c5238', low: '#4f3030', deep: '#1c1018' };
/** A mossy stone on its back, held by roots. */
const stone: Wears = (g, now, _, size) => {
  light.color = '#eaffb0';
  onStage(g, (s) => { at(s, chestAt(now.joints, -34, 24), now.joints.lean - 0.72, () => {
    rock(s, [[-27, 18], [-31, -44], [-18, -98], [2, -112], [22, -92], [30, -36], [26, 18]], M.STONE, 1, () => { for (const line of [[[-24, -30], [-8, -40], [-14, -62]], [[20, -20], [6, -30], [12, -52]]] as Point[][]) { stroke(s, line, ink('#1e2c1a'), 5, false); stroke(s, line, '#b8f04a', 2.6, false); } });
    for (let i = 0; i < 20; i++) { const x = -24 + luck(i) * 46; brushed(s, [[x, -108 + Math.abs(x) * 0.8], [x + 1, -98 + Math.abs(x) * 0.8], [x - 2, -86 + Math.abs(x) * 0.8 + luck(i * 3) * 8]], ink(i % 3 === 0 ? M.MOSS.hi : i % 3 === 1 ? M.MOSS.base : M.MOSS.low), 7, 0.7); }
    const sway = now.wave(0.5) * 3;
    for (const line of [[[18, 10], [-18, 4], [-48, -18], [-70 + sway, -14]], [[22, -4], [0, -34], [-34, -58], [-46 + sway, -88]], [[24, -20], [30, -56], [44, -80], [38 + sway, -108]]] as Point[][]) { part(s, ribbon(line, [12, 10, 7, 2]), ROOT, { drop: 2, size: 0.4 }); const [x, y] = line[3] ?? [0, 0]; for (const turn of [-0.8, 0.5]) at(s, [x, y], turn + sway * 0.03 - 1, () => { part(s, form([[-2, 0, true], [9, -7], [22, 0, true], [9, 6]]), M.MOSS, { drop: 1, size: 0.25 }); }); }
  }, size); }, [300, 430, 260, 40]);
};
/** Stone around a foot, which follows it as it rolls. */
function boot(s: G, { end, roll }: Leg, size: number, height: number): void {
  at(s, end, roll * 0.8, () => { at(s, [0, height], 0, () => {
    rock(s, [[-16, 2], [-19, -14], [-13, -32], [3, -37], [15, -28], [26, -9], [25, 2]], M.STONE, 0.6, () => { stroke(s, [[-2, -34], [3, -20], [-4, -6]], ink(M.STONE.deep), 2.4, false); });
    for (let i = 0; i < 20; i++) { const x = -15 + luck(i * 3) * 31; const y = -36 + Math.abs(x) * 0.45 + luck(i * 7) * 7; brushed(s, [[x, y], [x + (luck(i) - 0.5) * 7, y + 5], [x + (luck(i) - 0.5) * 12, y + 10]], ink([M.MOSS.low, M.MOSS.base, M.MOSS.hi][Math.floor(i / 7)] ?? M.MOSS.hi), 6 - Math.floor(i / 7) * 1.3, 0.7); }
    for (const [x, y] of [[-22, 1], [32, 2]] as const) part(s, ribbon([[x * 0.3, -12], [x * 0.75, -5], [x, y]], [8, 6, 1]), ROOT, { drop: 1, size: 0.25 });
  }, size); });
}
const boots: Wears = (g, now, { build }, size) => {
  light.color = '#eaffb0';
  const { nearLeg, farLeg } = now.joints; const wide = Math.min(1, size) * (build.thick ?? 1) ** 0.5;
  onStage(g, (s) => { boot(s, farLeg, wide * 0.94, build.ankle); boot(s, nearLeg, wide, build.ankle); });
};

/** `glow` is the light around the whole body. It is what shows the gift from afar. The red is far from the orange of fire. */
const WORN: Record<Gift, { glow: string; behind?: Wears; front?: Wears }> = {
  embers: { glow: '#ff1f3a', front: coals },
  wellspring: { glow: '#1f8cff', behind: ring(false), front: ring(true) },
  gust: { glow: '#f4ffff', behind: wings },
  rooted: { glow: '#4fe01e', behind: stone, front: boots },
};
/** How a gift shows from afar: an outline in its colour, or power that rises from the ground through whoever has it. */
export const boost: { look: 'outline' | 'surge' } = { look: 'outline' };

/** Streaks of light that shoot up around the body from a small light on the ground. It stays inside the ring at the feet, whose colour shows the owner. Straight and thin, because tongues would look like fire. */
function rising(g: G, now: Moment, { build }: Character, color: string, front: boolean): void {
  const [x] = now.joints.hip; const wide = build.shoulders * 0.75 + 50;
  const pulse = 1 + 0.12 * now.wave(1);
  if (!front) {
    at(g, [x, 2], 0, () => { halo(g, 0, 0, wide * 0.95 * pulse, color, 0.6); halo(g, 0, 0, wide * 0.5, '#ffffff', 0.4); }, 1, 0.24);
    halo(g, x, -70, wide * 1.25, color, 0.4);
  }
  const many = front ? 7 : 20;
  for (let i = 0; i < many; i++) {
    const [t] = now.cycle(front ? 1.5 : 1, (i * 0.618) % 1);
    // Spread evenly, and close to the edge of the body, where they can be seen.
    const k = ((i + 0.5) / many) * 2 - 1;
    const px = x + Math.sign(k) * Math.abs(k) ** 0.7 * wide; const side = 1 - 0.35 * Math.abs(k);
    const [high, long] = [(front ? 120 : 300) * side * t ** 1.3, (front ? 46 : 120) * (0.75 + luck(i) * 0.5) * Math.sin(Math.PI * Math.min(1, 0.2 + t * 0.8))];
    const fade = Math.min(1, (1 - t) * 2.2) * Math.min(1, t * 8); if (fade <= 0.02 || long < 6) continue;
    const y = 6 * Math.sqrt(1 - k * k) * (front ? 1.6 : -0.4) + 2 - high;
    const line: Point[] = [[px, y], [px + k * 2, y - long * 0.5], [px + k * 5, y - long]];
    const w = front ? 6 : 10;
    brushed(g, line, css('#05060f', 0.5 * fade), w * 1.5, 0.85); brushed(g, line, css(color, fade), w, 0.85); brushed(g, line, css('#ffffff', 0.9 * fade), w * 0.36, 0.85);
  }
}

/** The same character with a gift. `size` is how large the gift is on it. */
export function wearing(who: Character, gift: Gift, size = 1): Character {
  const { glow, behind, front } = WORN[gift];
  return { ...who, draw: (g, now) => {
    if (boost.look === 'surge') {
      rising(g, now, who, glow, false);
      behind?.(g, now, who, size);
      climbing.band = { color: glow, k: now.cycle(1, 0)[0] };
      who.draw(g, now);
      climbing.band = null;
      front?.(g, now, who, size);
      rising(g, now, who, glow, true);
      return;
    }
    around.color = glow;
    behind?.(g, now, who, size); who.draw(g, now);
    around.color = null;
    front?.(g, now, who, size);
  } };
}
