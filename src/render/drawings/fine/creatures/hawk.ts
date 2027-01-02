// Hawk Riders: a Great Hawk, with a small hunter and a long lance on its back.
import type { Gift } from '../../../../sim';
import type { Tribe } from '../../drawFigure';
import { Brush, LEATHER, type Point, TAU, tube } from '../brush';
import { type Key, keyed, keys, lerp, type Play, smooth, span, STRIKE } from './motion';
import { type Places, WEARING } from '../wearing';
import { hawk, type HawkPose, hunter, lance, pennant, rake } from './parts';

/** `fly` is the whole way over the enemy: the game moves the picture up. `land` comes after it. */
export type HawkMove = 'idle' | 'walk' | 'fly' | 'land' | 'attack' | 'cheer' | 'fall';
export interface Ridden extends HawkPose { aim: number; hand: Point; lean: number; seat: number }

const foot = (p: number, wide: number, lift: number): Point => (p < 0.5 ? [lerp(wide, -wide, p * 2), 0] : [lerp(-wide, wide, smooth(p * 2 - 1)), -lift * Math.sin((p * 2 - 1) * Math.PI)]);

const STAND: Ridden = { at: [-12, -90], pitch: -0.12, beat: 0.2, open: 0.06, nearFoot: [-14, 0], nearGrip: 0, farFoot: [16, 0], farGrip: 0, turn: 0.05, gape: 0, tail: 0, shift: [0, 0], aim: -1.02, hand: [24, -74], lean: -0.04, seat: 0 };
const TUCKED = { nearFoot: [-52, -48], farFoot: [-34, -50], nearGrip: 0, farGrip: 0 } as const;
const MOVES = {
  fly: keys(STAND, [
    [0, { at: [-16, -62], beat: 1, open: 0.9, pitch: -0.3, aim: -0.7 }],
    [0.14, { at: [0, -110], beat: -1, open: 1, pitch: -0.7, nearFoot: [-50, -22], nearGrip: 0, farFoot: [-28, -18], farGrip: 0, aim: -0.75, shift: [0, -8] }, 'fast'],
    [0.28, { at: [0, -100], beat: 1, open: 1, pitch: -0.42, ...TUCKED, aim: -0.5 }],
    [0.4, { at: [0, -100], beat: -0.8, open: 1, pitch: -0.1, ...TUCKED, aim: -0.25, tail: 0.6 }],
    [0.52, { at: [0, -100], beat: 0.12, open: 1, pitch: 0.06, ...TUCKED, aim: 0, tail: 1 }],
    [0.72, { at: [0, -100], beat: 0.05, open: 1, pitch: 0.16, ...TUCKED, aim: 0.16, tail: 1, shift: [4, 4] }],
    [0.88, { at: [0, -104], beat: 1, open: 1, pitch: -0.34, nearFoot: [58, -32], nearGrip: 1, farFoot: [76, -42], farGrip: 1, aim: 0.3, gape: 6, tail: 1 }],
    [1, { at: [-8, -76], beat: 1, open: 1, pitch: -0.3, nearFoot: [14, 0], nearGrip: 0.6, farFoot: [44, 0], farGrip: 0.6, aim: 0.2, gape: 7, tail: 1 }],
  ]),
  land: keys(STAND, [
    [0, { at: [-8, -76], beat: 1, open: 1, pitch: -0.3, nearFoot: [14, 0], nearGrip: 0.6, farFoot: [44, 0], farGrip: 0.6, aim: 0.2, gape: 7, tail: 1 }],
    [0.3, { at: [4, -60], beat: -0.1, open: 1, pitch: 0.14, nearFoot: [0, 0], nearGrip: 0.3, farFoot: [34, 0], farGrip: 0.3, aim: 0.1, gape: 8, tail: 0.8 }],
    [0.62, { at: [-6, -84], beat: 0.5, open: 0.6, pitch: -0.1, nearFoot: [-8, 0], nearGrip: 0, farFoot: [20, 0], farGrip: 0, aim: -0.4, gape: 4 }],
    [1, {}],
  ]),
  attack: keys(STAND, [
    [0, {}],
    [0.32, { at: [-34, -112], pitch: -0.78, beat: 1, open: 1, nearFoot: [40, -76], nearGrip: 1, farFoot: [-8, 0], farGrip: 0, gape: 5, aim: -0.9, lean: -0.2, turn: 0.34, tail: 0.6 }],
    [STRIKE, { at: [36, -76], pitch: 0.26, beat: -0.75, open: 1, nearFoot: [104, -6], nearGrip: 1, farFoot: [22, 0], farGrip: 0, gape: 9, aim: 0.24, hand: [74, -52], lean: 0.6, shift: [14, 20], tail: 1 }, 'fast'],
    [0.64, { at: [34, -74], pitch: 0.28, beat: -0.4, open: 1, nearFoot: [102, 0], nearGrip: 1, farFoot: [22, 0], farGrip: 0, gape: 5, aim: 0.22, hand: [66, -52], lean: 0.56, shift: [10, 22], tail: 1 }],
    [1, {}],
  ]),
  fall: keys(STAND, [
    [0, { gape: 7 }],
    [0.2, { at: [-26, -124], pitch: -0.7, beat: 1, open: 1, nearFoot: [-30, -34], nearGrip: 1, farFoot: [0, -28], farGrip: 1, gape: 9, aim: -1.5, lean: -0.3, tail: 1 }],
    [0.34, { at: [-22, -150], pitch: -0.5, beat: -0.4, open: 1, nearFoot: [-40, -74], nearGrip: 0, farFoot: [-20, -70], farGrip: 0, gape: 9, aim: -1.9, lean: -0.5, tail: 1 }],
    [0.58, { at: [6, -32], pitch: 0.34, beat: 0.16, open: 0.95, nearFoot: [-56, -4], nearGrip: 0, farFoot: [-40, -2], farGrip: 0, gape: 3, aim: 0.5, lean: 0.9, shift: [2, 40], turn: 0.3, tail: 0.4 }, 'fast'],
    [1, { at: [8, -24], pitch: 0.3, beat: -0.1, open: 0.9, nearFoot: [-58, -2], nearGrip: 0, farFoot: [-42, 0], farGrip: 0, aim: 0.6, lean: 1, shift: [2, 44], turn: 0.36 }],
  ]),
  // Rears up with wide wings, and holds its lance up high.
  cheer: keys(STAND, [
    [0, { at: [-14, -96], pitch: -0.34, beat: 0.35, open: 0.8, gape: 4, aim: -1.3, hand: [20, -104], lean: -0.14, turn: -0.1, tail: 0.5 }],
    [0.5, { at: [-16, -108], pitch: -0.5, beat: 0.95, open: 1, nearFoot: [-18, -4], farFoot: [14, -4], nearGrip: 0.6, farGrip: 0.6, gape: 10, aim: -1.45, hand: [14, -142], lean: -0.2, turn: -0.2, tail: 1 }],
    [1, { at: [-14, -96], pitch: -0.34, beat: 0.35, open: 0.8, gape: 4, aim: -1.3, hand: [20, -104], lean: -0.14, turn: -0.1, tail: 0.5 }],
  ]),
} satisfies Partial<Record<HawkMove, Key<Ridden>[]>>;

/** Where everything is, at a moment `t` of a movement. */
export function hawkPose(move: HawkMove, t: number, time: number, play: Play = keyed): Ridden {
  let p = STAND;
  if (move === 'idle') p = { ...STAND, at: [-12, -90 + Math.sin(time * Math.PI) * 2], turn: 0.05 + Math.sin(time * Math.PI) * 0.06, shift: [0, Math.sin(time * Math.PI + 1) * 2] };
  if (move === 'walk') {
    const half = (t * 2) % 1;
    // The body glides on while the head stays where it is, and then darts ahead.
    const bob = half < 0.68 ? lerp(13, -15, half / 0.68) : lerp(-15, 13, smooth((half - 0.68) / 0.32));
    p = { ...STAND, at: [-12, -86 - Math.sin(half * Math.PI) * 7], pitch: -0.06, open: 0.16 + 0.06 * Math.sin(t * TAU * 2), nearFoot: foot(t, 46, 34), farFoot: foot((t + 0.5) % 1, 46, 34), shift: [bob, 4] };
  }
  if (move !== 'idle' && move !== 'walk') p = play(MOVES[move], t);
  return p;
}

/** At a moment `t` of its movement, from 0 to 1. */
export function drawHawk(g: CanvasRenderingContext2D, move: HawkMove, t: number, time: number, tribe: Tribe, gift: Gift | null = null): void {
  const brush = new Brush(g);
  const p = hawkPose(move, t, time);
  const worn = gift === null || move === 'fall' ? {} : WEARING[gift];
  const places: Places = { time, size: 1.1, lean: p.pitch, tips: [], waist: [p.at[0] + 4, p.at[1] + 2], round: 92, back: [p.at[0] - 34, p.at[1] - 26], feet: [p.farFoot, p.nearFoot] };
  const gone = move === 'fall' ? span(t, 0.66, 0.98) : 0;
  worn.behind?.(brush, places);
  brush.faint(1 - gone, () => {
    brush.at([0, 0], 0, () => {
      const nearWing = hawk(brush, p, {
        time, ragged: move === 'fall' ? span(t, 0.1, 0.6) : 0,
        rider: (on) => {
          const k = 0.72;
          const q = (x: number, y: number): Point => { const [a, b] = on(x, y); return [a / k, b / k]; };
          pennant(brush, on(-14, -44), p.pitch + 0.12, 92, tribe, time);
          // The saddle.
          brush.fill(tube([on(-18, -32), on(4, -48), on(28, -40)], [14, 20, 13]), LEATHER, { size: 0.5 });
          brush.at([0, 0], 0, () => { hunter(brush, { hip: q(4, -52 + p.seat), lean: p.lean + p.pitch * 0.5, head: -0.1, near: q(...p.hand), far: q(48, -56), nearFoot: q(20, -2), farFoot: q(36, -6) }, {
            time, angry: move === 'attack' && t > 0.2 && t < 0.8,
            weapon: () => {
              const aim = p.aim + p.pitch * 0.4;
              lance(brush, aim, 205);
              const end: Point = [Math.cos(aim) * 138, Math.sin(aim) * 138];
              if (gift === 'embers') worn.front?.(brush, { ...places, tips: [end], size: 1.25 });
            },
          }); }, k);
        },
      });
      nearWing();
    }, 0.94);
  });
  if (gift !== 'embers') worn.front?.(brush, places);
  if (move === 'attack') rake(brush, span(t, STRIKE - 0.04, 0.74), [128, -70], 1.2, 0.1);
}
