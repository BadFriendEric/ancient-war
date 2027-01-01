// What a gift looks like on whoever wears it, made for any body: two legs, four legs or wings. Each gift has a place of
// its own, so that it changes the outline there and can be told apart on a phone: flames where it hits, a band of water
// around the middle, wings of wind on the back, and a stone with roots on the back and stone around the feet.
import type { Gift } from '../../../sim';
import { type Brush, blob, CLOTHS, curve, cycle, disc, type Point, poly, TAU, tube } from './brush';
import { monolith, STONE } from './parts';

/** Where a gift goes on a body, in the units of its drawing. */
export interface Places {
  /** In seconds. Every movement here repeats after one of them. */
  time: number;
  /** 1 for an ordinary unit at level 2. */
  size: number;
  /** What it hits with. */
  tips: readonly Point[];
  /** The middle of its body, and how far the band of water is from it. */
  waist: Point;
  round: number;
  /** Between its shoulders, and how far its body leans forward. */
  back: Point;
  lean: number;
  feet: readonly Point[];
}

const { fire: FIRE, earth: EARTH } = CLOTHS;
const ROOT = { main: '#9a6b42', dark: '#54352c' };

/** One half of the band: behind the body, then in front of it. */
function band(brush: Brush, { waist: [x, y], round: r, time, size }: Places, front: boolean): void {
  const points = Array.from({ length: 11 }, (_, i): Point => { const a = (front ? 0 : Math.PI) + (i / 10) * Math.PI; return [x + Math.cos(a) * r, y + Math.sin(a) * r * 0.34 + Math.sin(a * 2 + time * TAU) * 6]; });
  brush.stream(points, points.map((_, i) => (8 + 12 * Math.sin((i / 10) * Math.PI)) * size), time, 2);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4 + time / 2) * TAU;
    if (Math.sin(a) > 0 !== front) continue;
    const [dx, dy] = [x + Math.cos(a) * r * 1.08, y + Math.sin(a) * r * 0.34 - 30];
    brush.light(tube([[dx, dy - 19], [dx, dy - 5], [dx, dy + 6]], [1, 13, 15]), '#175fc4');
    brush.light(tube([[dx, dy - 13], [dx, dy - 3], [dx, dy + 3]], [1, 9, 10]), '#8fe4ff');
  }
}

/** A wing of three long feathers of wind. They beat twice a second. */
function windWing(brush: Brush, time: number, size: number, far: boolean): void {
  const beat = Math.sin(time * TAU * 2 + (far ? 0.7 : 0)) * 0.13;
  for (const [i, turn, long] of [[0, -0.98, 112], [1, -0.5, 126], [2, -0.04, 104]] as const) {
    const a = Math.PI - turn + beat * (1.2 - i * 0.3) + (far ? 0.34 : 0);
    const at = (k: number, bend: number): Point => [Math.cos(a + bend) * long * k * size, Math.sin(a + bend) * long * k * size];
    brush.faint(far ? 0.72 : 1, () => { brush.gust(curve([at(0.04, 0), at(0.4, 0.2), at(0.78, 0.13), at(1, -0.16)], 4), (far ? 15 : 19) * size); });
  }
}

/** Stone around a foot, with moss on it and toes of root that hold on to the ground. */
function stoneBoot(brush: Brush, [x, y]: Point, size: number): void {
  brush.at([x, y], 0, () => {
    for (const [dx, dy] of [[-27, 6], [33, 6], [7, 9]] as const) brush.fill(tube([[dx * 0.2, -14], [dx * 0.7, -3], [dx, dy]], [13, 9, 3]), ROOT.main, { to: ROOT.dark, axis: [0, -14, dx, dy], size: 0.4 });
    brush.fill(poly([[-17, 5], [-21, -13], [-13, -35], [4, -40], [17, -30], [25, -10], [22, 5]]), '#dcd9c8', {
      to: STONE.dark, axis: [-8, -40, 8, 6], size: 0.55,
      inside: () => { brush.stroke([[-2, -40], [3, -22], [-5, -6]], STONE.deep, 3, 0.7); brush.light(blob([[-20, -28], [-12, -44], [8, -46], [22, -30], [12, -30], [6, -22], [-4, -30], [-12, -20]], 7), EARTH.light); },
    });
  }, size);
}

function stoneBack(brush: Brush, { back, lean, size, time }: Places): void {
  brush.at(back, lean, () => {
    const sway = Math.sin(time * TAU) * 2;
    brush.at([-8, 26], -0.62, () => { monolith(brush, [0, 0], 54, 128, -6); });
    // Roots hold the stone. Leaves grow where they end.
    for (const [list, leaf] of [[[[0, 20], [-52, 2], [-92, -44], [-112, -34]], 2.7], [[[6, 4], [-14, -50], [-58, -92], [-48, -118]], -1.1]] as const) {
      const points = list.map(([x, y], i): Point => [x + sway * (i / 3), y]);
      const [ex, ey] = points.at(-1) ?? [0, 0];
      brush.fill(tube(curve(points, 4), Array.from({ length: 13 }, (_, i) => 15 - i * 0.9)), ROOT.main, { to: ROOT.dark, axis: [-60, -100, 0, 20], size: 0.45 });
      for (const turn of [-0.7, 0.35]) brush.at([ex, ey], leaf + turn, () => { brush.fill(blob([[-4, 0], [12, -10], [30, 0], [12, 9]], 7), EARTH.light, { to: EARTH.mid, axis: [0, 0, 30, 0], size: 0.4 }); });
    }
  }, size);
}

/** What is painted before the body, and what after it. */
export const WEARING: Record<Gift, { behind?: (brush: Brush, places: Places) => void; front?: (brush: Brush, places: Places) => void }> = {
  /** A coal glows on what it hits with. Small and dark, because large flames mean that someone burns. */
  embers: {
    front(brush, { tips, time, size }) {
      tips.forEach(([x, y], i) => {
        brush.at([x, y], 0, () => {
          brush.halo(0, 0, 46, 0.5, '#ff5a1c');
          brush.fire(0, -6, 24, 40, time + i * 0.4, -8, { sparks: 0, light: 0 });
          brush.fill(poly([[-19, 4], [-16, -11], [-3, -18], [13, -14], [20, 1], [13, 15], [-8, 17]]), '#43232a', { to: '#1d0f18', axis: [-10, -18, 12, 16], size: 0.5 });
          brush.light(tube([[-12, -7], [-2, 2], [3, 12]], [3, 6, 2]), FIRE.glow[1]);
          brush.light(tube([[-2, 2], [8, -4], [13, -10]], [5, 5, 2]), FIRE.glow[1]);
          for (let k = 0; k < 2; k++) { const fall = cycle(time, k / 2 + i * 0.2); brush.light(disc(-8 + k * 14 - fall * 10, 14 + fall * 46, 4.5 * (1 - fall * 0.95)), fall < 0.5 ? FIRE.glow[1] : '#ff6a24'); }
        }, size);
      });
    },
  },
  wellspring: { behind: (brush, places) => { band(brush, places, false); }, front: (brush, places) => { band(brush, places, true); } },
  gust: {
    behind(brush, { back, lean, time, size }) { brush.at(back, lean, () => { brush.at([14, -4], 0, () => { windWing(brush, time, size, true); }); windWing(brush, time, size, false); }); },
  },
  rooted: {
    behind: stoneBack,
    front(brush, { feet, size }) { for (const foot of feet) stoneBoot(brush, foot, size); },
  },
};
