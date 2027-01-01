// What units wear from the element their lodge was infused with, instead of a tiny sign beside them. Each gift changes the
// outline in its own place, so that it can be told apart on a phone: flames on the weapon, a band of water around the
// hips, slabs of stone on the shoulders, and blades of wind behind the back.
import type { Gift } from '../../../sim';
import type { Build } from '../drawFigure';
import type { Limb } from '../draw';
import type { Look } from '../levels';
import type { LevelledUnit, Moving } from '../levelUnits';
import { between, type Brush, cycle, disc, type Point, poly, TAU, tube } from './brush';
import { blades, monolith, STONE } from './parts';

/** What a gift has to know about whoever wears it. */
export interface Wearer {
  brush: Brush;
  type: LevelledUnit;
  level: Look;
  /** In seconds. Every movement lasts one or two of them. */
  time: number;
  pose: Moving;
  b: Build;
  lean: number;
  local: (x: number, y: number) => Point;
  near: Limb;
  far: Limb;
}

/** Where the weapons hit. Fists are weapons too. */
function tips({ type, level, pose, b, near: { end: near }, far: { end: far } }: Wearer): Point[] {
  if (type === 'antiArmor') return [between(near, far, (b.arm * ([1.45, 1.75, 1.95] as const)[level - 1 as 0 | 1 | 2] + 34) / Math.max(1, Math.hypot(far[0] - near[0], far[1] - near[1])))];
  if (type !== 'melee') return [near, far];
  const long = level === 1 ? 36 : 50;
  return ([[near, pose.nearTurn], [far, pose.farTurn]] as const).map(([[x, y], turn]) => [x + Math.cos(turn) * long, y + Math.sin(turn) * long]);
}

/** One half of the band: behind the body, then in front of it. */
function band({ brush, local, b, level, time }: Wearer, front: boolean): void {
  const [x, y] = local(0, -b.torso * 0.3);
  const r = b.shoulders * 0.92 + (level === 3 ? 44 : 28);
  const wide = level === 3 ? 1.3 : 1;
  const points = Array.from({ length: 11 }, (_, i): Point => { const a = (front ? 0 : Math.PI) + (i / 10) * Math.PI; return [x + Math.cos(a) * r, y + Math.sin(a) * r * 0.34 + Math.sin(a * 2 + time * TAU) * 6]; });
  brush.stream(points, points.map((_, i) => (8 + 12 * Math.sin((i / 10) * Math.PI)) * wide), time, 2);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4 + time / 2) * TAU;
    if (Math.sin(a) > 0 !== front) continue;
    const [dx, dy] = [x + Math.cos(a) * r * 1.08, y + Math.sin(a) * r * 0.34 - 30];
    brush.light(tube([[dx, dy - 19], [dx, dy - 5], [dx, dy + 6]], [1, 13, 15]), '#175fc4');
    brush.light(tube([[dx, dy - 13], [dx, dy - 3], [dx, dy + 3]], [1, 9, 10]), '#8fe4ff');
  }
}

const PALE = '#e4e1cf';

export const WORN: Record<Gift, { behind?: (c: Wearer) => void; front?: (c: Wearer) => void }> = {
  /** The weapon burns, and embers fall from it. */
  kindle: {
    front(c) {
      const { brush, type, level, time } = c;
      const big = (type === 'ranged' || type === 'armored' ? 0.9 : 1.1) * (level === 3 ? 1.25 : 1);
      tips(c).forEach(([x, y], i) => {
        brush.fire(x, y + 16 * big, 44 * big, 74 * big, time + i * 0.4, -16, { light: 0.25 });
        for (let k = 0; k < 3; k++) { const fall = cycle(time, k / 3 + i * 0.2); brush.light(disc(x - 14 + k * 12 - fall * 16, y + 14 + fall * 60, 5 * (1 - fall * 0.95)), fall < 0.5 ? '#ffd27a' : '#ff6a24'); }
      });
    },
  },
  /** A band of water runs around the hips. */
  wellspring: { behind: (c) => { band(c, false); }, front: (c) => { band(c, true); } },
  /** One plate over the chest, and mossy slabs on the shoulders and the back. */
  stoneSkin: {
    behind({ brush, local, b, lean, level }) {
      const [s, h] = [b.shoulders, b.torso];
      const big = level === 3 ? 1.35 : 1;
      const slab = (x: number, y: number, w: number, high: number, turn: number) => { brush.at(local(x, y), lean + turn, () => { monolith(brush, [0, 0], w * big, high * big, 0); }); };
      slab(-s * 0.5, -h * 0.2, 44, 104, -1.15);
      slab(-s * 0.42, -h * 0.5, 50, 128, -0.74);
      slab(-s * 0.2, -h * 0.75, 42, 104, -0.34);
    },
    front({ brush, local, b, lean }) {
      const [s, h] = [b.shoulders, b.torso];
      brush.at(local(0, 0), lean, () => {
        brush.fill(poly([[-s * 0.3, -h * 0.72], [s * 0.1, -h * 0.8], [s * 0.42, -h * 0.66], [s * 0.36, -h * 0.26], [s * 0.06, -h * 0.06], [-s * 0.24, -h * 0.28]]), PALE, { to: STONE.dark, axis: [-s * 0.3, -h * 0.8, s * 0.3, 0], size: 0.6, inside: () => { brush.stroke([[s * 0.04, -h], [s * 0.1, -h * 0.5], [0, 0]], STONE.deep, 3, 0.7); } });
        for (const side of [1, -1]) brush.fill(poly([[side * s * 0.16, -h * 0.98], [side * s * 0.6, -h * 1.2], [side * (s * 0.62 + 40), -h * 0.84], [side * (s * 0.5 + 30), -h * 0.22], [side * s * 0.34, -h * 0.56]]), PALE, {
          to: STONE.mid, axis: [0, -h, 0, -h * 0.4], size: 0.7,
          inside: () => { brush.light(poly([[side * s * 0.1, -h * 1.2], [side * (s + 20), -h * 1.2], [side * (s + 20), -h * 0.86], [side * s * 0.6, -h * 0.84], [side * s * 0.36, -h * 0.94]]), '#a9d45a'); },
        });
      });
    },
  },
  /** A second pair of blades, made of wind, floats behind and follows every step. */
  twinBlades: {
    front({ brush, local, b, type, level, time }) {
      const bob = Math.sin(time * TAU) * 4;
      const [x, y] = local(0, -b.torso);
      const r = (type === 'armored' ? 33 : 29) * (level === 3 ? 1.25 : 1);
      for (const side of [-1, 1]) {
        const at: Point = [x - b.shoulders * 0.5 - (side < 0 ? 52 : 34), y + (side < 0 ? 8 : -66) + side * bob];
        brush.gust([[at[0] - 62, at[1] + 16 - side * bob], [at[0] - 30, at[1] + 20], at], 13);
        blades(brush, at, r, side * time * TAU, 0);
      }
    },
  },
};
