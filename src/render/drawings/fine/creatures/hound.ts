// Ash Hounds: burnt down to ash and bone, with a fire along their back that never went out.
import type { Gift } from '../../../../sim';
import { reach } from '../../draw';
import type { Tribe } from '../../drawFigure';
import { blob, BONE, Brush, CLOTHS, curve, DARK, disc, mix, OLD_BONE, type Point, poly, TAU, tube } from '../brush';
import { clamp, keyed, keys, luck, mixPoint, type Play, shaded, smooth, span, STRIKE } from './motion';
import { WEARING } from '../wearing';
import { pennant, rake, TRIBE } from './parts';

const { fire: FIRE } = CLOTHS;
export type HoundMove = 'idle' | 'walk' | 'attack' | 'cheer' | 'fall';
const faded = (far: boolean, color: string) => shaded(far, color, '#180f22', 0.42);

const ASH = { light: '#cbc4c6', main: '#8f868d', mid: '#675e68', dark: '#453d49', deep: '#272029' };
export interface Dog { hip: Point; chest: Point; head: Point; turn: number; gape: number; tail: number; arch: number; nearFront: Point; farFront: Point; nearHind: Point; farHind: Point; fire: number }
const DOG: Dog = { hip: [-46, -78], chest: [34, -80], head: [78, -112], turn: 0.1, gape: 0, tail: -0.5, arch: 0, nearFront: [38, 0], farFront: [54, 0], nearHind: [-58, 0], farHind: [-40, 0], fire: 1 };
const MOVES = {
  // A leap with open jaws, a shake, and away again before anyone can hit back.
  attack: keys(DOG, [
    [0, {}],
    [0.28, { hip: [-62, -56], chest: [6, -54], head: [44, -70], turn: 0.05, gape: 2, tail: -0.9, arch: 9, nearFront: [30, 0], farFront: [44, 0], nearHind: [-62, 0], farHind: [-44, 0] }],
    [STRIKE, { hip: [-4, -96], chest: [74, -118], head: [124, -134], turn: 0.05, gape: 12, tail: 0.3, nearFront: [124, -84], farFront: [134, -100], nearHind: [-60, -36], farHind: [-46, -46] }, 'fast'],
    [0.56, { hip: [14, -80], chest: [82, -104], head: [122, -118], turn: 0.5, gape: 0, tail: -0.6, nearFront: [112, -58], farFront: [122, -70], nearHind: [-10, 0], farHind: [8, 0] }],
    [0.66, { hip: [10, -76], chest: [78, -98], head: [116, -116], turn: -0.25, gape: 0, tail: -0.9, nearFront: [106, -52], farFront: [116, -62], nearHind: [-8, 0], farHind: [8, 0] }],
    [0.84, { hip: [-40, -94], chest: [34, -100], head: [72, -130], turn: 0.1, gape: 3, tail: -0.2, nearFront: [48, -34], farFront: [60, -40], nearHind: [-30, -26], farHind: [-16, -32], arch: 7 }],
    [1, {}],
  ]),
  fall: keys(DOG, [
    [0, { gape: 6 }],
    [0.22, { hip: [-40, -88], chest: [30, -98], head: [58, -146], turn: -0.7, gape: 10, tail: -1.2, nearFront: [52, -32], farFront: [66, -40] }],
    [0.48, { hip: [-44, -40], chest: [28, -28], head: [76, -26], turn: 0.3, gape: 5, tail: 0.2, nearFront: [70, -4], farFront: [84, -2], nearHind: [-78, -2], farHind: [-64, 0], fire: 0.5 }, 'fast'],
    [1, { hip: [-44, -22], chest: [28, -18], head: [80, -16], turn: 0.1, gape: 2, tail: 0.3, nearFront: [72, -2], farFront: [86, 0], nearHind: [-80, 0], farHind: [-66, 0], fire: 0 }],
  ]),
  // Throws back its head and howls.
  cheer: keys(DOG, [
    [0, { head: [62, -140], turn: -0.75, gape: 5, tail: -1.2 }],
    [0.5, { hip: [-48, -70], chest: [30, -92], head: [46, -162], turn: -1.05, gape: 12, tail: -1.6, nearFront: [40, -12], farFront: [58, -16], fire: 1.25 }],
    [1, { head: [62, -140], turn: -0.75, gape: 5, tail: -1.2 }],
  ]),
};

/** A long, narrow skull with ears that lie back in the wind. The middle of its head is at 0,0. */
export function houndHead(brush: Brush, { gape, time, fire }: { gape: number; time: number; fire: number }): void {
  const sway = Math.sin(time * TAU) * 3;
  for (const [dx, dy, far] of [[8, -4, true], [0, 0, false]] as const) {
    brush.fill(blob([[-2 + dx, -16 + dy], [-26 + dx, -46 + dy + sway], [-66 + dx, -58 + dy + sway], [-44 + dx, -30 + dy], [-20 + dx, -4 + dy]], 7), faded(far, ASH.main), { to: faded(far, ASH.dark), axis: [0, -10, -60, -54], size: 0.5, inside: () => { brush.light(blob([[-8 + dx, -15 + dy], [-28 + dx, -38 + dy + sway], [-54 + dx, -51 + dy + sway], [-30 + dx, -28 + dy]], 7), FIRE.dark); } });
  }
  brush.light(blob([[2, 2], [30, 4], [52, 8 + gape], [30, 12 + gape], [0, 14]], 7), mix(DARK, FIRE.glow[2], clamp(gape / 9) * 0.8));
  brush.at([-2, 8], gape * 0.05, () => {
    for (const [x, long] of [[34, 9], [48, 14]] as const) brush.at([x, 6], Math.PI, () => { brush.fang(0, 0, 3.6, long, -0.2); });
    brush.fill(blob([[-10, -2], [20, 4], [56, 3], [54, 11], [24, 15], [-4, 10]], 7), BONE, { to: OLD_BONE, axis: [0, 0, 0, 14], size: 0.5 });
  });
  for (const [x, long] of [[30, 10], [42, 9], [58, 20]] as const) brush.fang(x, 4, 4.4, long, -0.2);
  brush.fill(blob([[-26, 2], [-26, -14], [-8, -27], [14, -23], [34, -13], [62, -8], [72, 0], [66, 9], [36, 8], [12, 10], [-8, 14]], 7), BONE, {
    to: OLD_BONE, axis: [10, -26, 0, 14], shade: 0.3, size: 0.7,
    inside: () => {
      // Burnt from the nose upwards.
      brush.light(blob([[46, -20], [80, -12], [80, 14], [56, 12], [50, 0]], 7), ASH.dark);
      brush.crack([[-16, -18], [-6, -10], [-14, -2]], 3.6, FIRE.glow);
    },
  });
  brush.light(blob([[2, -12], [18, -14], [28, -6], [14, 0], [4, -2]], 7), DARK);
  if (fire > 0.1) brush.halo(16, -7, 18, 0.7 * fire, FIRE.halo);
  brush.light(poly([[7, -11], [25, -6], [15, -2]]), mix(DARK, FIRE.glow[1], fire));
  brush.fill(poly([[-4, -14], [14, -22], [34, -9], [30, -6], [12, -15]]), BONE, { shade: 0.2, size: 0.4 });
}

function dogLeg(brush: Brush, from: Point, foot: Point, hind: boolean, far: boolean): void {
  const long = hind ? 43 : 35;
  const [x, y] = foot;
  const limb = reach(from, [x - (hind ? 8 : 2), y - 15], long, hind ? 1 : -1);
  brush.fill(tube([from, limb.joint, limb.end], hind ? [38, 17, 10] : [27, 15, 10]), faded(far, ASH.main), { to: faded(far, ASH.dark), axis: [...from, ...limb.end], size: 0.6 });
  brush.fill(tube([limb.end, [x, y - 4], [x + 11, y - 3]], [10, 11, 10]), faded(far, ASH.deep), { size: 0.4 });
  // Its feet still glow.
  brush.light(disc(x + 12, y - 2, 4.4, 2.6), faded(far, FIRE.glow[2]));
}

/** Where everything is, at a moment `t` of a movement. */
export function houndPose(move: HoundMove, t: number, time: number, play: Play = keyed): Dog {
  let p = DOG;
  if (move === 'idle') { const b = Math.sin(time * Math.PI); p = { ...DOG, head: [78 + b * 2, -110 + Math.sin(time * TAU) * 4], turn: 0.1 + b * 0.08, tail: -0.6 + Math.sin(time * TAU) * 0.35, gape: 2 + Math.sin(time * TAU) * 1.5, chest: [34, -80 - Math.sin(time * TAU) * 1.5] }; }
  if (move === 'walk') {
    const c = Math.cos(t * TAU);
    const s = Math.sin(t * TAU);
    const step = (at: number, wide: number, k: number): Point => { const a = (t + k) * TAU; return [at + wide * Math.cos(a), Math.min(0, Math.sin(a) * 36)]; };
    // Stretches out flat, then folds up so far that its back feet land in front of its front feet.
    p = { ...DOG, hip: [-46 - c * 10, -82 - s * 9], chest: [36 + c * 12, -82 + s * 7], arch: 9 - c * 11, head: [84 + c * 16, -104 + s * 5], turn: 0.12 - s * 0.06, tail: 0.05 + c * 0.2, gape: 3 + c * 2, nearFront: step(44, 74, 0), farFront: step(56, 74, -0.1), nearHind: step(-30, 74, 0.5), farHind: step(-20, 74, 0.4) };
  }
  if (move === 'attack' || move === 'fall' || move === 'cheer') p = play(MOVES[move], t);
  return p;
}

/** At a moment `t` of its movement, from 0 to 1. */
export function drawHound(g: CanvasRenderingContext2D, move: HoundMove, t: number, time: number, tribe: Tribe, gift: Gift | null = null): void {
  const brush = new Brush(g);
  const p = houndPose(move, t, time);
  const gone = move === 'fall' ? span(t, 0.5, 0.86) : 0;
  const [hip, chest] = [p.hip, p.chest];
  const mid: Point = [(hip[0] + chest[0]) / 2, (hip[1] + chest[1]) / 2 - p.arch];
  const tilt = Math.atan2(chest[1] - hip[1], chest[0] - hip[0]);
  const neck: Point = [chest[0] + 12, chest[1] - 12];
  const worn = gift === null || move === 'fall' ? {} : WEARING[gift];
  const places = { time, size: 0.86, lean: tilt, tips: [[p.head[0] + 58 * Math.cos(p.turn) - 10 * Math.sin(p.turn), p.head[1] + 58 * Math.sin(p.turn) + 10 * Math.cos(p.turn)] as Point], waist: [mid[0] + 8, mid[1] + 6] as Point, round: 78, back: [mid[0], mid[1] - 22] as Point, feet: [p.farHind, p.farFront, p.nearHind, p.nearFront] };
  worn.behind?.(brush, places);
  brush.faint(1 - gone, () => {
    // Its tail is a whip of smoke with a spark at the end.
    const tail = Array.from({ length: 5 }, (_, i): Point => { const a = Math.PI + 0.1 - p.tail * (0.4 + i * 0.12) + Math.sin(time * TAU - i) * 0.12; return [hip[0] - 12 + Math.cos(a) * i * 22, hip[1] - 8 - Math.sin(Math.PI - a) * i * 22]; });
    const end = tail[4] ?? hip;
    brush.fill(tube(tail, [15, 12, 9, 6, 3]), ASH.mid, { to: ASH.deep, axis: [...hip, ...end], size: 0.5 });
    if (p.fire > 0.2) brush.fire(end[0], end[1] + 5, 15, 24 * p.fire, time, -8, { light: 0.25, sparks: 0 });
    dogLeg(brush, [hip[0] + 8, hip[1] + 4], p.farHind, true, true);
    dogLeg(brush, [chest[0] + 4, chest[1] + 8], p.farFront, false, true);
    // A deep chest and hardly any belly.
    brush.fill(tube([[hip[0] - 6, hip[1]], [mid[0] - 10, mid[1] - 4], [chest[0] - 8, chest[1] + 4], [chest[0] + 14, chest[1] + 2]], [34, 27, 56, 42]), ASH.main, {
      to: ASH.deep, axis: [mid[0], mid[1] - 26, mid[0], mid[1] + 34],
      inside: () => {
        for (const k of [0, 1, 2]) brush.crack(curve([[chest[0] - 8 - k * 12, chest[1] - 8], [chest[0] - 14 - k * 12, chest[1] + 8], [chest[0] - 8 - k * 11, chest[1] + 24]], 4), 4.4 * p.fire + 0.5, FIRE.glow);
        brush.light(blob([[hip[0] - 20, hip[1] - 20], [mid[0], mid[1] - 20], [chest[0], chest[1] - 30], [chest[0], chest[1] - 18], [mid[0], mid[1] - 10], [hip[0], hip[1] - 10]], 7), ASH.light);
      },
    });
    // A mane that burns from its head to its tail.
    if (p.fire > 0.15) for (const [k, size] of [[0.05, 0.5], [0.3, 0.62], [0.58, 0.86], [0.84, 1.1]] as const) { const at = k < 0.5 ? mixPoint(hip, mid, k * 2) : mixPoint(mid, chest, k * 2 - 1); brush.fire(at[0], at[1] - 10 - k * 8, 27 * size, 40 * size * p.fire, time + k, -20 * size - tilt * 20, { light: k > 0.8 ? 0.3 : 0, sparks: 1 }); }
    dogLeg(brush, hip, p.nearHind, true, false);
    dogLeg(brush, [chest[0] - 2, chest[1] + 8], p.nearFront, false, false);
    brush.fill(tube([[chest[0] + 2, chest[1] - 4], [(neck[0] + p.head[0]) / 2, (neck[1] + p.head[1]) / 2 + 3], [p.head[0] - 8, p.head[1] + 2]], [44, 30, 28]), ASH.main, { to: ASH.mid, axis: [...p.head, ...chest], size: 0.6 });
    const collar: [Point, Point] = [[neck[0] + 4, neck[1] - 16], [neck[0] + 20, neck[1] + 4]];
    brush.at([collar[0][0] - 2, collar[0][1] - 4], tilt + 0.1, () => { pennant(brush, [0, 0], 0, 62, tribe, time); }, 0.62);
    brush.fill(tube(collar, [11, 11]), TRIBE[tribe][1], { size: 0.4 });
  });
  // At the end only its skull is left.
  const last = move === 'fall' ? span(t, 0.84, 1) : 0;
  brush.faint(1 - last, () => { brush.at(p.head, p.turn, () => { houndHead(brush, { gape: p.gape, time, fire: p.fire }); }, 0.98); });
  worn.front?.(brush, places);
  // Ash blows off behind it as it runs, and is all that remains when it falls.
  if (move === 'walk') for (let i = 0; i < 6; i++) { const k = (t + i / 6) % 1; brush.faint(0.5 * (1 - k), () => { brush.light(disc(hip[0] - 20 - k * 74, hip[1] + 8 - luck(i) * 40 - k * 10, 5 + k * 8, 4 + k * 6), i % 2 ? ASH.light : ASH.mid); }); }
  if (gone > 0) {
    const k = span(t, 0.46, 1);
    for (let i = 0; i < 22; i++) { const out = smooth(k); const r = (5 + luck(i) * 9) * (1 - k * 0.6); brush.faint((1 - k) * 0.9, () => { brush.light(disc(-70 + luck(i) * 150 - out * 50 * luck(i + 3), -8 - luck(i + 5) * 30 - out * 60 * luck(i + 7), r, r * 0.8), i % 3 ? ASH.main : ASH.light); }); }
  }
  if (move === 'attack') rake(brush, span(t, STRIKE, 0.7), [156, -104], 0.7, 0.2);
}
