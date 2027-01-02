// What the buildings share. Everything stands on 0,0 and repeats every two seconds. Light burns inside, so the hides glow
// like a lantern, and the ribs are dark against it.
import { burning } from './fire';
import { ink, M, type Material, part } from './kit';
import { at, angle, between, blendOf, brushed, type Corner, css, curve, form, type G, halo, inside, last, luck, nth, oval, type Point, ribbon, shine, type Shape, sprite, stroke, TAU, turned } from './paint';
import type { Air, Worn } from './record';

export type Tribe = 0 | 1;
/** From the middle of a light to its edge. */
export interface Lamp { core: string; hot: string; glow: string; deep: string }
export const GOLD: Lamp = { core: '#fff8d8', hot: '#ffc858', glow: '#ff8a24', deep: '#7a2414' };
export const LAMPS = {
  fire: { core: '#fff3c4', hot: '#ffae3c', glow: '#ff5a14', deep: '#6e1418' },
  water: { core: '#f2fdff', hot: '#8fe0ff', glow: '#2f9dff', deep: '#0c2f74' },
  earth: { core: '#fbffe0', hot: '#cdf56a', glow: '#7cc42c', deep: '#1f4a24' },
  air: { core: '#ffffff', hot: '#b4fff0', glow: '#3fd0c4', deep: '#124a58' },
} as const satisfies Record<string, Lamp>;
/** The colours of each player's own hides, and of the light in their skulls. */
export const TRIBE: Record<Tribe, { cloth: Material; lamp: Lamp; mark: string }> = {
  0: { cloth: { hi: '#86d4ff', base: '#2f80c8', low: '#1c4d92', deep: '#0a1d48' }, lamp: { core: '#f2fbff', hot: '#8fdcff', glow: '#2f8fff', deep: '#123a86' }, mark: '#dff6ff' },
  1: { cloth: { hi: '#ff9474', base: '#cc3b34', low: '#84202f', deep: '#2e0918' }, lamp: { core: '#fff1df', hot: '#ff9a6a', glow: '#ff3a24', deep: '#7c1420' }, mark: '#ffe0c8' },
};

// ---------- Time ----------

const SECONDS = 2;
const here = Array.from({ length: 110 }, () => ({ tip: [0, 0] as Point, root: [0, 0] as Point }));
export type Now = Air & Pick<Worn, 'wave' | 'action' | 'phase'>;
/** A moment of something that never goes anywhere. Whatever it asks for fits into `seconds`. */
export function nowAt(phase: number, seconds = SECONDS): Now {
  const times = (perSecond: number) => Math.max(1, Math.round(perSecond * seconds));
  return {
    action: 'idle', phase, tick: 1 / 120, ground: 0,
    wave: (perSecond, offset = 0) => Math.sin(phase * times(perSecond) * TAU + offset),
    cycle: (perSecond, offset) => { const whole = phase * times(perSecond) + offset; return [whole % 1, Math.floor(whole) % times(perSecond)]; },
  };
}
export const flame = (g: G, place: Point, size: number, now: Now, seed: number): void => { at(g, place, 0, () => { burning(g, now, { past: here, size, seed, at: () => [0, 0], root: () => [0, 0] }); }); };
/** The headwear of a unit, without the unit. Its crest moves in the wind. */
export function worn(g: G, place: Point, size: number, now: Now, head: (g: G, now: Worn, empty: boolean) => void): void {
  const crest: Point[] = [[0, 0], turned([60, 0], -2.4 + now.wave(0.5) * 0.05)];
  at(g, place, 0, () => { head(g, { ...now, joints: { neck: [0, 0], head: 0 }, lines: { crest } }, true); }, size);
}

/** The light of the moon on walls, darker near the ground. */
export const MOONLIT = ['#8ea4e6', '#5868ae'] as const;

// ---------- Ground ----------

/** Where it stands: a dark bed, and the light that falls out of its door. */
export function bed(g: G, wide: number, lamp: Lamp | null, bright = 0.6): void {
  at(g, [0, 8], 0, () => { halo(g, 0, 0, wide, '#03040e', 0.85); halo(g, 0, 0, wide * 0.8, '#03040e', 0.8); }, 1.25, 0.24);
  if (lamp !== null) at(g, [0, 20], 0, () => { halo(g, 0, 0, wide * 0.9, lamp.glow, bright); }, 1, 0.3);
}

// ---------- Parts ----------

/** A rib, tusk or horn, pale even at night. */
export function bone(g: G, line: readonly Point[], widths: readonly number[], far = false, rings = 0): void {
  part(g, ribbon(line, widths, 10), far ? { ...M.BONE, hi: '#9fb0d4', base: '#7a88b4', low: '#47548c', deep: '#1c2450' } : M.BONE, { drop: 2, size: Math.min(1, 0.22 + nth(widths, 0) / 30), turn: 1.2, grain: 0.9, paint: () => {
    const all = curve(line, 10);
    for (let i = 0; i < rings; i++) { const k = 2 + i * 3; at(g, nth(all, k), angle(nth(all, k), nth(all, k + 1)), () => { brushed(g, [[1, -12], [-1.5, 0], [1, 12]], ink('#6f4a3a', 0.6), 1.8); }); }
  } });
}
export function bound(g: G, place: Point, turn: number, thick: number, turns = 3, m: Material = M.ROPE): void {
  at(g, place, turn, () => { for (let i = 0; i < turns; i++) part(g, oval((i - (turns - 1) / 2) * 3.8, 0, 2.3, thick, 0.16), m, { drop: 1, size: 0.18, grain: 0 }); });
}
export function post(g: G, line: readonly Point[], widths: readonly number[], m: Material = M.WOOD): void { part(g, ribbon(line, widths), m, { drop: 2, size: 0.45, turn: 1.5, grain: 1 }); }
export function fang(g: G, [x, y]: Point, turn: number, long: number, wide: number): void {
  at(g, [x, y], turn, () => { part(g, form([[-wide, -2, true], [wide, -2, true], [wide * 0.6, long * 0.5], [-wide * 0.2, long, true], [-wide * 0.8, long * 0.5]]), M.BONE, { drop: 2, size: 0.3 + wide * 0.03, grain: 0.3 }); });
}
/** A row of stitches along a line. */
export function stitched(g: G, points: readonly Point[], color: string, every = 2): void {
  const line = curve(points, 6);
  stroke(g, points, css('#05030c', 0.7), 2.6);
  line.forEach((p, i) => { if (i % every === 0 && i < line.length - 1) at(g, p, angle(p, nth(line, i + 1)), () => { stroke(g, [[-0.6, -4], [0.6, 4]], color, 1.9, false); }); });
}
/** Zigzags between two lines: a painted hem. */
export function hem(g: G, x: number, y: number, high: number, colors: readonly [string, string, string]): void {
  brushed(g, [[-x, y], [0, y + 6], [x, y]], ink(colors[0]), high, 0.05);
  const many = Math.round(x / 9);
  for (let i = 0; i < many; i++) { const cx = -x + ((i + 0.5) * 2 * x) / many; const cy = y + 6 * (1 - (cx / x) ** 2); g.fillStyle = ink(colors[1 + (i % 2)] ?? colors[1]); g.fill(form([[cx - 8, cy + high * 0.42, true], [cx, cy - high * 0.36, true], [cx + 8, cy + high * 0.42, true]]).path); }
  brushed(g, [[-x, y - high * 0.55], [0, y + 6 - high * 0.55], [x, y - high * 0.55]], colors[1], 2.6, 0.1);
}

export interface Hide {
  outline: readonly Corner[];
  m: Material;
  lamp: Lamp;
  /** Where the light inside is, and how far it reaches. */
  light?: readonly [x: number, y: number, r: number, strength: number];
  /** The ribs behind the hide, dark in front of the light. */
  ribs: readonly (readonly Point[])[];
  seams?: readonly (readonly Point[])[];
  paint?: () => void;
}
/** Hides over a skeleton, with a light inside. */
export function hides(g: G, { outline, m, lamp, light: [lx, ly, r, strength] = [0, -30, 170, 0.85], ribs, seams = [], paint }: Hide): void {
  part(g, form(outline), m, { drop: 0, size: 1.9, turn: 1.3, grain: 0.9, paint: () => {
    // Folds that hang from the ribs.
    for (const rib of ribs) { brushed(g, rib.map(([x, y]): Point => [x + 7, y + 3]), ink(m.deep, 0.5), 17, 0.6); brushed(g, rib.map(([x, y]): Point => [x - 8, y]), ink(m.hi, 0.28), 9, 0.7); }
    paint?.();
    g.save(); g.globalCompositeOperation = 'screen'; halo(g, lx, ly, r, lamp.glow, strength); halo(g, lx, ly, r * 0.62, lamp.hot, strength * 0.7); g.restore();
    for (const rib of ribs) brushed(g, rib, css('#0a0412', 0.55), 8, 0.35);
    for (const seam of seams) stitched(g, seam, ink(m.hi));
  } });
}

/** An opening full of light, with its glow in the air. `flicker` is about 1. */
export function doorway(g: G, x: number, y: number, w: number, h: number, lamp: Lamp, flicker: number): void {
  const arch = (k: number, up: number): Shape => form([[x - w * k, y, true], [x - w * 0.92 * k, y - h * 0.55 * up], [x - w * 0.4 * k, y - h * 0.95 * up], [x, y - h * up], [x + w * 0.45 * k, y - h * 0.94 * up], [x + w * 0.95 * k, y - h * 0.52 * up], [x + w * k, y, true]]);
  const whole = arch(1, 1);
  g.fillStyle = '#05020a'; g.fill(whole.path);
  inside(g, whole, () => {
    g.fillStyle = blendOf(g, [x, y, x, y - h], [lamp.hot, lamp.glow, lamp.deep, '#0a0310']); g.fillRect(x - w, y - h, w * 2, h);
    halo(g, x, y, h * 0.95 * flicker, lamp.core, 0.95);
    // Posts inside, and somebody's things on the floor.
    for (const side of [-1, 1]) { brushed(g, [[x + side * w * 0.62, y + 4], [x + side * w * 0.56, y - h * 0.5], [x + side * w * 0.2, y - h]], css('#1a0712', 0.8), 5, 0.3); brushed(g, [[x + side * w * 0.92, y - 2], [x + side * w * 0.6, y - 7], [x + side * w * 0.45, y - 1]], css('#14060f', 0.85), 8, 0.6); }
  });
  halo(g, x, y - h * 0.35, h * 1.05, lamp.glow, 0.34 * flicker);
}

/** Yours is round and the enemy's is jagged, like the rings on the road. */
export function sign(g: G, [x, y]: Point, r: number, tribe: Tribe): void {
  const { mark, cloth } = TRIBE[tribe];
  const star = (k: number): Shape => form(Array.from({ length: 8 }, (_, i): Corner => { const a = (i / 8) * TAU; const d = r * k * (i % 2 === 1 ? 0.5 : 1.35); return [x + Math.sin(a) * d, y - Math.cos(a) * d, true]; }));
  const shape = (k: number): Shape => (tribe === 0 ? oval(x, y, r * k) : star(k));
  g.fillStyle = ink(cloth.deep); g.fill(shape(1.2).path);
  g.fillStyle = mark; g.fill(shape(1).path);
  g.fillStyle = css(cloth.deep); g.fill(shape(0.6).path);
  g.fillStyle = mark; g.fill(oval(x, y, r * 0.28).path);
}

/** Cloth that hangs from a beam and moves at its lower end. */
export function banner(g: G, [x, y]: Point, w: number, long: number, m: Material, sway: number, paint: (shift: number) => void): void {
  const s = (k: number): number => sway * k * k;
  part(g, form([[x - w, y, true], [x + w, y, true], [x + w + s(0.5), y + long * 0.5], [x + w * 0.94 + s(0.9), y + long * 0.86, true], [x + w * 0.45 + s(0.95), y + long * 0.8], [x + s(1), y + long, true], [x - w * 0.5 + s(0.95), y + long * 0.82], [x - w * 0.94 + s(0.9), y + long * 0.88, true], [x - w + s(0.5), y + long * 0.5]]), m, { drop: 3, size: 0.7, turn: 1.5, paint: () => {
    for (const k of [-0.5, 0.15, 0.7]) brushed(g, [[x + w * k, y], [x + w * k + s(0.5) + 2, y + long * 0.5], [x + w * k + s(1), y + long]], ink(m.deep, 0.45), 6, 0.6);
    paint(s(0.55));
  } });
  post(g, [[x - w - 7, y], [x, y - 1.5], [x + w + 7, y]], [5, 6, 5]);
}

/** A bowl of bone and stone with a fire. */
export function brazier(g: G, [x, y]: Point, size: number, now: Now, seed: number): void {
  at(g, [x, y], 0, () => {
    sprite(g, 'home-bowl', [-34, -26, 34, 24], (s) => {
      part(s, form([[-25, -10, true], [25, -10, true], [18, 8], [8, 15], [-8, 15], [-18, 8]]), M.COAL, { drop: 0, size: 0.6, paint: () => { for (let i = 0; i < 6; i++) brushed(s, [[-20 + i * 8, -8], [-16 + i * 6.4, 2], [-10 + i * 4, 12]], css('#ff6a1c', 0.55), 1.6); } });
      for (const k of [-1, 1]) bone(s, [[k * 16, 6], [k * 29, -4], [k * 27, -22]], [9, 7, 1]);
      part(s, ribbon([[-26, -11], [0, -8], [26, -11]], [5, 6, 5]), M.ROPE, { drop: 1, size: 0.25 });
      halo(s, 0, -12, 24, '#ff8a24', 0.9);
    });
    flame(g, [0, -14], 1.25, now, seed);
  }, size);
}

const TURF = ['#0c2018', '#24502c', '#4f8c36', '#9ccc50', '#e4f8a0'] as const;
/** Moss in tufts along a line, from the shade to the light. */
export function turf(g: G, line: readonly Point[], size: number, seed: number): void {
  const places = curve(line, 4);
  TURF.forEach((color, pass) => { for (const [i, [x, y]] of places.entries()) for (let n = 0; n < (pass > 2 ? 2 : 4); n++) {
    const k = seed * 13 + i * 11 + n * 5 + pass * 41;
    const [px, py] = [x + (luck(k) - 0.5) * size * 2, y + (luck(k + 1) - 0.6) * size * (1.5 - pass * 0.15) - pass * size * 0.12];
    const lean = (luck(k + 2) - 0.5) * size;
    brushed(g, [[px, py - size * 0.35], [px + lean * 0.4, py + size * 0.15], [px + lean, py + size * (0.75 - pass * 0.08)]], css(color, 0.97), size * (0.62 - pass * 0.09), 0.75);
  } });
}

/** A sharpened stake. */
export function stake(g: G, x: number, y: number, high: number, seed: number): void {
  const lean = (luck(seed) - 0.5) * 8;
  part(g, form([[x - 7, y, true], [x - 6.4 + lean * 0.5, y - high * 0.7, true], [x + lean, y - high, true], [x + 6.4 + lean * 0.5, y - high * 0.72, true], [x + 7, y, true]]), M.WOOD, { drop: 2, size: 0.4, grain: 1, paint: () => { brushed(g, [[x + lean, y - high], [x + lean * 0.8, y - high * 0.84], [x + lean * 0.6, y - high * 0.7]], ink(M.ROPE.hi, 0.8), 9, 0.3); } });
}
/** Light in the cracks of something hard. */
export const cracks = (g: G, lines: readonly (readonly Point[])[], lamp: Lamp, wide = 3): void => { for (const line of lines) { stroke(g, line, css(lamp.deep), wide * 2.4, false); g.save(); g.shadowColor = lamp.glow; g.shadowBlur = 7; stroke(g, line, lamp.glow, wide * 1.3, false); g.restore(); stroke(g, line, lamp.core, wide * 0.5, false); } };

export function crystal(g: G, place: Point, high: number, lamp: Lamp, lean: number): void {
  at(g, place, lean, () => {
    const w = high * 0.24;
    const whole = form([[-w * 0.7, 2, true], [-w, -high * 0.66, true], [0, -high, true], [w, -high * 0.6, true], [w * 0.7, 2, true]]);
    g.save(); g.shadowColor = lamp.glow; g.shadowBlur = 8; g.fillStyle = lamp.deep; g.fill(whole.path); g.restore();
    g.fillStyle = lamp.glow; g.fill(form([[-w * 0.7, 2, true], [-w, -high * 0.66, true], [0, -high, true], [w * 0.1, -high * 0.55, true], [0, 2, true]]).path);
    g.fillStyle = lamp.hot; g.fill(form([[-w * 0.5, 0, true], [-w * 0.8, -high * 0.64, true], [-w * 0.1, -high * 0.9, true], [-w * 0.2, -high * 0.5, true]]).path);
    brushed(g, [[0, -high], [w * 0.1, -high * 0.55], [0, 0]], lamp.core, 1.4, 0.4);
  });
}
export { between, last, shine };
