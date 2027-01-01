// The Spirit Healer: slender and calm, with its water on a tall crook, and a spring that follows it.
import type { Gift } from '../../../../sim';
import { type Limb, reach } from '../../draw';
import type { Tribe } from '../../drawFigure';
import { between, blob, BONE, Brush, CLOTHS, curve, DARK, disc, OLD_BONE, type Point, TAU, tube, WOOD } from '../brush';
import { drop, lily, spiral } from './flora';
import { keyed, keys, lerp, luck, shaded as faded, smooth, span } from './motion';
import { WEARING } from '../wearing';
import { pennant } from './parts';

const { water: WATER, earth: EARTH } = CLOTHS;
/** `attack` is how it heals. It never fights. */
export type HealerMove = 'idle' | 'walk' | 'attack' | 'cheer' | 'fall';
interface Healing { lean: number; y: number; head: number; hand: Point; turn: number; free: Point; size: number; train: number; sink: number }
/** `hand` holds the crook, and `turn` is how far it leans forward. `tip` is where the crook's foot would be. */
const REST: Healing = { lean: 0.03, y: 0, head: 0, hand: [62, -92], turn: 0.05, free: [24, -74], size: 21, train: 0, sink: 0 };
const MOVES = {
  attack: keys(REST, [
    [0, {}],
    [0.28, { lean: -0.1, head: -0.22, hand: [48, -126], turn: -0.12, free: [-34, -112], size: 31, y: -5 }],
    [0.46, { lean: 0.17, head: 0.08, hand: [70, -106], turn: 0.46, free: [56, -70], size: 27, y: 0 }, 'fast'],
    [0.76, { lean: 0.14, head: 0.06, hand: [68, -104], turn: 0.4, free: [54, -72], size: 11 }],
    [1, {}],
  ]),
  // It looks up once more. Then it sinks into its own spring, and only the crook stays for a moment.
  fall: keys(REST, [
    [0, {}],
    [0.2, { lean: -0.1, head: -0.34, free: [-28, -66], size: 24 }],
    [0.36, { lean: 0.1, head: 0.3, free: [20, -62], size: 24 }],
    [0.74, { lean: 0.14, head: 0.36, free: [22, -58], size: 24, sink: 1 }],
    [1, { lean: 0.14, head: 0.36, free: [22, -58], size: 24, sink: 1 }],
  ]),
  // Lifts its crook, and the drop shines.
  cheer: keys(REST, [
    [0, { lean: -0.04, head: -0.16, hand: [52, -112], turn: -0.02, free: [-62, -104], size: 23 }],
    [0.5, { lean: -0.1, head: -0.28, hand: [46, -138], turn: -0.1, free: [-78, -138], size: 30, y: -5 }],
    [1, { lean: -0.04, head: -0.16, hand: [52, -112], turn: -0.02, free: [-62, -104], size: 23 }],
  ]),
};

/** Where the drop hangs, seen from the hand that holds the crook. */
const HANG: Point = [34, -98];
const ballOf = ({ hand, turn }: Healing): Point => [hand[0] + HANG[0] * Math.cos(turn) - HANG[1] * Math.sin(turn), hand[1] + HANG[0] * Math.sin(turn) + HANG[1] * Math.cos(turn) + 10];

function crook(brush: Brush, { hand, turn }: Healing, sprout: number): void {
  brush.at(hand, turn, () => {
    const roll: Point[] = [[0, 92], [2, 20], [-2, -50], [-2, -104], ...spiral([22, -124], 27, 0.92, Math.PI, 1, 10)];
    brush.fill(tube(roll, roll.map((_, i) => 11 - i * 0.45)), '#b07a48', { to: WOOD, axis: [0, -140, 0, 90], size: 0.5 });
    for (const y of [-46, -38, -30]) brush.fill(tube([[-5, y], [3, y + 2]], [6, 6]), y === -38 ? '#eafcff' : WATER.main, { size: 0.3 });
    // Young leaves grow on it.
    for (const [x, y, a, size] of [[-4, -84, -2.5, 1], [8, -146, -1.2, 1.15], [-2, -66, -0.5, 0.8], [0, 30, -2.6, 0.9 * sprout]] as const) brush.at([x, y], a, () => { brush.fill(blob([[0, 0], [12, -8], [27, 0], [12, 7]], 7), EARTH.light, { to: EARTH.mid, axis: [0, 0, 27, 0], size: 0.35 }); }, size);
  });
}

/** A long, narrow face without teeth, two leaves for ears, and antlers like young branches. */
function head(brush: Brush, sway: (k: number) => number): void {
  // Antlers belong to the champion alone. These are shoots of a fern that are about to open.
  for (const [far, root, mid, top, r] of [[true, [18, -62], [26, -96], [10, -124], 15], [false, [-4, -64], [-10, -100], [-32, -126], 18]] as const) {
    const way = sway(far ? 1 : 0) * 0.6;
    const roll = spiral([top[0] - r * 0.4 + way, top[1] + r * 0.8], r, 1.15, -0.5, -1, 11);
    const stem: Point[] = [root, [mid[0] + way * 0.5, mid[1]], ...roll];
    for (const [k, side] of [[0.3, 1], [0.52, -1], [0.74, 1]] as const) { const at = between(root, mid, k * 1.25); brush.at(at, side > 0 ? -0.5 : -2.5, () => { brush.fill(blob([[0, 0], [9, -6], [21, 0], [9, 5]], 7), faded(far, EARTH.light), { to: faded(far, EARTH.mid), axis: [0, 0, 21, 0], size: 0.3 }); }); }
    brush.fill(tube(stem, stem.map((_, i) => 12 - i * 0.62)), faded(far, '#c4e86a'), { to: faded(far, EARTH.mid), axis: [...top, ...root], size: 0.4 });
    // Dew in the middle of each roll.
    const [x, y] = roll.at(-1) ?? top;
    brush.halo(x, y, 15, 0.6, '#8ff0d0');
    brush.light(disc(x, y, 4.6), '#d6fff2');
  }
  brush.fill(blob([[-26, 8], [-37, -26], [-27, -56], [4, -67], [31, -51], [27, -30], [31, -6], [12, 9]], 7), WATER.main, { to: WATER.deep, axis: [8, -60, -22, 8], inside: () => { for (const q of [[[-10, -60], [-25, -34], [-19, 6]], [[-2, -56], [-16, -34], [-14, 4]]] as Point[][]) brush.stroke(curve(q), WATER.deep, 2.8, 0.5); } });
  brush.light(blob([[-15, -4], [-13, -30], [6, -40], [28, -34], [30, -12], [14, 5]], 7), DARK);
  // Soft eyes: round below, with heavy lids.
  for (const [x, w] of [[3, 8.5], [21, 7.5]] as const) { brush.halo(x, -16, 19, 0.6, '#6ff0d8'); brush.light(blob([[x - w, -19], [x, -18], [x + w, -17], [x + w * 0.6, -10], [x - w * 0.6, -10.5]], 7), '#42d8c8'); brush.light(blob([[x - w * 0.6, -17.5], [x, -17], [x + w * 0.6, -16], [x + w * 0.3, -12], [x - w * 0.4, -12.4]], 7), '#e6fffa'); }
  const leaf = (far: boolean) => { brush.fill(blob([[-12, -46], [-34, -62], [-64, -54], [-44, -40], [-18, -36]].map(([x = 0, y = 0]): Point => (far ? [x + 10, y - 10] : [x, y + sway(2) * 0.5])), 7), faded(far, EARTH.light), { to: faded(far, EARTH.mid), axis: [-12, -46, -62, -54], size: 0.5, inside: () => { brush.stroke([[-14, -44 - (far ? 10 : 0)], [-58, -53 - (far ? 10 : 0)]], EARTH.dark, 2.4, 0.6); } }); };
  leaf(true);
  brush.fill(blob([[-20, -42], [-17, -60], [2, -72], [22, -70], [38, -58], [56, -47], [70, -35], [69, -27], [56, -26], [38, -31], [18, -33], [0, -35]], 7), BONE, {
    to: OLD_BONE, axis: [10, -72, 0, -26], shade: 0.3,
    inside: () => { brush.stroke(spiral([-3, -55], 8, 1.3, 0.4, 1, 10), WATER.main, 3.2); brush.stroke(curve([[44, -52], [52, -42], [50, -32]]), '#a87c52', 1.8, 0.7); brush.light(blob([[58, -48], [80, -42], [78, -22], [62, -24]], 6), '#5d4a55'); },
  });
  brush.light(blob([[11, -52], [21, -60], [33, -54], [33, -47], [22, -43], [13, -45]], 7), DARK);
  brush.halo(23, -51, 13, 0.5, '#6ff0d8');
  brush.light(disc(23, -51, 4.4, 3.6), '#8ff0d0');
  leaf(false);
}

/** At a moment `t` of its movement, from 0 to 1. */
export function drawHealer(g: CanvasRenderingContext2D, move: HealerMove, t: number, time: number, tribe: Tribe, gift: Gift | null = null): void {
  const brush = new Brush(g);
  const slow = Math.sin(time * Math.PI);
  let p: Healing = { ...REST, y: slow * 1.5, turn: 0.05 + slow * 0.015 };
  if (move === 'walk') {
    // It glides, and sets its crook down ahead of it once in every round, like a wanderer.
    const planted = t < 0.62;
    const k = planted ? t / 0.62 : (t - 0.62) / 0.38;
    const x = planted ? lerp(80, 48, k) : lerp(48, 80, smooth(k));
    p = { ...REST, lean: 0.1 + Math.sin(t * TAU) * 0.02, y: -3 - Math.sin(t * TAU) * 3, train: 0.8 + Math.sin(t * TAU) * 0.2, hand: [x, -96 - (planted ? 0 : Math.sin(k * Math.PI) * 18)], turn: planted ? lerp(-0.16, 0.2, k) : lerp(0.2, -0.16, smooth(k)), free: [20 - Math.sin(t * TAU) * 6, -72], head: 0.03 };
  }
  if (move === 'attack' || move === 'fall' || move === 'cheer') p = keyed(MOVES[move], t);
  const sway = (k: number) => Math.sin(time * TAU * (move === 'walk' ? 1 : 0.5) + k) * 4;
  const fading = move === 'fall' ? 1 - span(t, 0.88, 1) : 1;
  // A spring follows it.
  brush.faint(fading, () => {
    const grow = move === 'fall' ? 1 + smooth(span(t, 0.24, 0.5)) * 0.5 : 1;
    brush.light(disc(-8, 2, 50 * grow, 12 * grow), '#1f6fc8');
    brush.light(disc(-8, 1, 41 * grow, 8.6 * grow), '#4fb4f0');
    for (const q of [0, 0.5]) { const ring = (time * 0.5 + q) % 1; brush.faint(1 - ring, () => { brush.g.lineWidth = 2.4; brush.g.strokeStyle = '#d8f7ff'; brush.g.beginPath(); brush.g.ellipse(-8, 1, 46 * ring * grow, 9 * ring * grow, 0, 0, TAU); brush.g.stroke(); }); }
  });
  const body = () => {
    const turn = (x: number, y: number): Point => [x - y * p.lean, y];
    const long = p.train;
    // A cloak of leaves that trails behind it on the ground.
    brush.fill(blob([turn(14, -130), turn(-16, -130), turn(-30, -104), [-38 - long * 8, -62], [-54 - long * 24 + sway(0), -26], [-86 - long * 34 + sway(1), -3], [-58 - long * 20, 2], [-10, 0], [14, -40]], 7), EARTH.mid, {
      to: EARTH.deep, axis: [0, -130, -60, 0],
      inside: () => { for (let row = 0; row < 6; row++) for (let i = 0; i < 6; i++) { const y = -112 + row * 21; const x = -8 - i * 15 - row * (5 + long * 4) + (row % 2) * 7; brush.fill(blob([[x - 8, y - 9], [x + 8, y - 9], [x + 7, y + 5], [x - 3, y + 16], [x - 10, y + 5]], 7), (i + row) % 3 === 0 ? EARTH.light : EARTH.main, { to: EARTH.dark, axis: [x, y - 9, x, y + 16], size: 0.35 }); } },
    });
    const far = reach(turn(15, -112), p.hand, 35, 1);
    const sleeve = ({ from, joint, end }: Limb, isFar: boolean) => {
      brush.fill(tube([from, joint, end], [17, 17, 20]), faded(isFar, WATER.main), { to: faded(isFar, WATER.mid), axis: [...from, ...end], size: 0.5 });
      // The end of the sleeve hangs down, like water over an edge.
      const a = between(joint, end, 0.55);
      brush.fill(blob([a, end, [end[0] + 3, end[1] + 10], [(a[0] + end[0]) / 2 - 2 + sway(3) * 0.6, end[1] + 27], [a[0] - 2, a[1] + 11]], 8), faded(isFar, '#62c8f0'), { to: faded(isFar, WATER.main), axis: [...end, end[0], end[1] + 27], size: 0.4 });
      brush.fill(disc(...end, 7), faded(isFar, '#23505e'), { size: 0.4 });
    };
    sleeve(far, true);
    // The robe: narrow at the waist, and wide and wet at the ground.
    const hem: Point[] = [[46 + sway(0), -5], [34, 1], [22 + sway(1) * 0.5, -3], [8, 2], [-6 + sway(2) * 0.5, -3], [-20, 2], [-36 - long * 14, -2]];
    brush.fill(blob([turn(-20, -126), turn(-25, -108), turn(-15, -84), [-26 - long * 4, -46], ...[...hem].reverse(), [32, -44], turn(16, -84), turn(24, -108), turn(18, -126)], 7), WATER.main, {
      to: '#6fd6f2', axis: [0, -100, 0, 0],
      inside: () => {
        for (let i = 0; i < 5; i++) { const q = i / 4 - 0.5; brush.stroke(curve([turn(q * 20, -84), [q * 52, -44], [q * 86 - long * 6, 4]]), i % 2 ? '#a4e4fa' : WATER.mid, 3.4, 0.55); }
        // A panel of moss down the front, with the sign of its spring.
        brush.light(blob([turn(2, -88), turn(17, -86), [26, -44], [30, 6], [10, 6], [10, -44]], 7), EARTH.main, EARTH.dark, [0, -88, 0, 4]);
        brush.stroke(spiral([18, -30], 7.5, 1.4, 0.3, 1, 10), '#dff9ff', 2.8);
        for (const y of [-52, -60]) brush.stroke(curve([[11, y], [17, y + 4], [24, y]], 3), '#dff9ff', 2.6, 0.9);
      },
    });
    brush.fill(tube([turn(-17, -85), turn(0, -81), turn(18, -85)], [9, 10, 9]), BONE, { to: OLD_BONE, axis: [-16, -84, 18, -84], size: 0.35 });
    pennant(brush, turn(-12, -88), 0.5 - p.lean, 48, tribe, time);
    // Leaves around its shoulders.
    for (const [count, r, y, size] of [[6, 31, -112, 26], [5, 23, -122, 21]] as const) for (let i = 0; i < count; i++) { const q = i / (count - 1) - 0.5; const [x, top] = turn(q * 2 * r, y + Math.abs(q) * 13); brush.fill(blob([[x - 7, top - 5], [x + 7, top - 5], [x + 7 + q * 8, top + size * 0.5], [x + q * 16 + sway(i) * 0.4, top + size], [x - 7 + q * 8, top + size * 0.5]], 7), i % 2 ? EARTH.main : EARTH.light, { to: EARTH.dark, axis: [x, top, x, top + size], size: 0.4 }); }
    lily(brush, turn(5, -98), 0.45, 0.8);
    brush.at(turn(2, -128), p.lean * 0.5 + p.head, () => { head(brush, sway); }, 1);
    sleeve(reach(turn(-17, -112), p.free, 35, 1), false);
  };
  const staffFading = move === 'fall' ? 1 - span(t, 0.84, 0.98) : 1;
  brush.faint(staffFading, () => { crook(brush, p, move === 'fall' ? 1 + span(t, 0.5, 0.8) * 1.5 : 1); });
  g.save();
  if (p.sink > 0) { g.beginPath(); g.rect(-400, -600, 800, 603); g.clip(); }
  const worn = gift === null || move === 'fall' ? {} : WEARING[gift];
  const places = { time, size: 1, lean: p.lean, tips: [ballOf(p)], waist: [0, -70] as Point, round: 58, back: [-14 + 100 * p.lean, -104 + p.y] as Point, feet: [[-34, 0], [32, 0]] as Point[] };
  worn.behind?.(brush, places);
  brush.at([0, p.y + p.sink * 290], 0, body);
  g.restore();
  // The drop hangs in the roll of its crook.
  const ball = ballOf(p);
  const falls = move === 'fall' ? span(t, 0.66, 0.78) : 0;
  const at: Point = [ball[0], lerp(ball[1], -6, falls * falls)];
  if (falls < 1) {
    brush.stroke([ball, [ball[0], ball[1] - 22]], '#c8f2ff', 2.6, 0.8 * (1 - falls));
    drop(brush, [at[0], at[1] + p.size * 0.35], p.size, time, falls * 0.5);
  }
  worn.front?.(brush, places);
  if (move === 'fall') {
    const k = span(t, 0.77, 0.94);
    if (k > 0 && k < 1) for (let i = 0; i < 11; i++) { const a = Math.PI + (i / 10) * Math.PI; const r = (4 + luck(i) * 4) * (1 - k); brush.light(disc(at[0] + Math.cos(a) * 64 * k, Math.sin(a) * 62 * Math.sin(k * Math.PI) - 4, r, r * 1.3), i % 3 ? '#62d4ff' : '#eafcff'); }
    brush.faint(fading, () => { lily(brush, [-8, 1], 1.7 * smooth(span(t, 0.66, 0.8)), smooth(span(t, 0.7, 0.86))); });
  }
}
