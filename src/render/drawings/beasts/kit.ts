// What the animals of Inked Beasts share: fire, water, crystals and bone, and the one who paints a picture of a movement.
import { blob, BONE, Brush, type Color, CLOTHS, disc, type Glow, mix, OLD_BONE, type Point, poly, tube } from '../fine/brush';
import { type G, type InkBrush, inked, InkBrush as Ink } from './inkBrush';
import { type Action, type Animal, type Joints, type Lag, lagsOf, scaleOf, secondsOf, TAU } from './motion';

export type Colors = readonly [bright: string, shaded: string];

/** One picture of a movement: where everything is, how it hangs, and the brush. */
export interface Scene extends Joints {
  brush: InkBrush;
  /** From 0 to a whole number over the movement, about one for every second. */
  time: number;
  cape: Lag;
  head: Lag;
  sway: (k: number) => number;
}
/** What a level adds: behind the whole animal, and in front of it. */
export interface Look<S extends Scene> {
  size?: number;
  behind?: (c: S) => void;
  front?: (c: S) => void;
}

/** Paints one picture with its feet at 0,0. `of` says where everything is, and `count` is how many pictures the movement has. */
export function drawAnimal<J extends Joints, S extends J & Scene>(
  g: G, animal: Animal, { size = 1, behind, front }: Look<S>, joints: J, count: number, more: Omit<S, keyof J | keyof Scene>, paint: (c: S) => void,
): void {
  const { action, phase, pose: { tall } } = joints;
  const brush = new Ink(g);
  const time = phase * Math.max(1, Math.round(secondsOf(animal, action, size)));
  const c = { ...joints, ...more, ...lagsOf(animal, action, phase, count, size), brush, time, sway: (k: number) => Math.sin(time * TAU + k) * 4 } as unknown as S;
  const scale = scaleOf(animal) * size;
  g.save();
  g.scale(scale * (1 + (1 - tall) * 0.75), scale * tall);
  inked(brush, () => { behind?.(c); paint(c); front?.(c); });
  g.restore();
}

/** How far something soft on the head hangs behind. */
export function lagOf({ head, sway }: Scene, i = 0): Point { const [x, y] = head(1); return [x * 1.1 + sway(i) * 0.8, y * 1.1 + sway(i + 1) * 0.6]; }
/** The same for a crown, which is stiffer. `k` is how far it is from the head. */
export function late(c: Scene, k = 1, i = 0): Point { const [x, y] = lagOf(c, i); return [x * 0.55 * k, y * 0.45 * k]; }
/** Arms and legs on the far side are darker. */
export const shaded = (isFar: boolean, color: string): Color => (isFar ? mix(color, '#241035', 0.3) : color);
export const glowLine = (brush: InkBrush, points: readonly Point[], w: number, glow: Glow): void => { brush.crack(points, w, glow); };
/** Light in the eye of a skull. */
export function litEye(brush: InkBrush, x: number, y: number, [hot, warm]: Glow, halo: string, r = 7): void {
  brush.halo(x, y, r * 2.8, 0.7, halo);
  brush.light(disc(x, y, r), warm);
  brush.light(disc(x - 1, y - 1.5, r * 0.45), hot);
}

/** One tongue of fire that stands on x, y and bends to the side. */
function tongue([x, y]: Point, w: number, h: number, lean: number, time: number, dx: number, size: number, k: number, tall = 1): Path2D {
  const a = time * TAU + k;
  const high = h * size * tall * (1 + 0.07 * Math.sin(a));
  return tube([0, 0.2, 0.45, 0.72, 1].map((q): Point => [x + dx * (1 - q * 0.4) + lean * q * q * size + Math.sin(a - q * 4) * w * 0.12 * q, y - high * q]), [0.74, 1.06, 0.84, 0.42, 0].map((v) => Math.max(0.8, w * size * v)));
}
/** A fire of fat tongues with a dark ember line around all of them. */
export function blaze(brush: InkBrush, x: number, y: number, w: number, h: number, time: number, lean = 0): void {
  if (brush.outer) return;
  const one = (dx: number, size: number, k: number, tall = 1) => tongue([x, y], w, h, lean, time, dx, size, k, tall);
  const [hot, warm, deep] = CLOTHS.fire.glow;
  brush.halo(x, y - h * 0.4, h * 0.95, 0.34, '#ff9a2a');
  const outside = [one(-w * 0.34, 0.62, 2, 0.95), one(w * 0.34, 0.58, 4.2, 0.88), one(0, 1, 0)];
  for (const path of outside) brush.ember(path, deep);
  for (const path of outside) brush.light(path, deep);
  brush.light(one(-w * 0.2, 0.36, 2.4), warm);
  brush.light(one(w * 0.03, 0.66, 0.5), warm);
  brush.light(one(0, 0.36, 1), hot);
  for (const i of [0, 1]) {
    const up = (time + i / 2) % 1;
    const r = w * 0.08 * (1 - up);
    brush.light(disc(x + (i === 1 ? 1 : -1) * w * 0.28, y - h * (0.7 + up * 0.5), r, r * 1.4), warm);
  }
}

/** A ball of water around 0,0 with waves inside and drops that circle it. */
export function drawOrb(brush: Brush, r: number, time: number): void {
  if (r < 1) return;
  brush.halo(0, 0, r * 2.3, 0.55, CLOTHS.water.halo);
  brush.light(disc(0, 0, r + 3), '#163f86');
  brush.light(disc(0, 0, r), '#2f8fe6');
  const wave = Math.sin(time * TAU * 2) * r * 0.16;
  brush.light(blob([[-r * 0.92, -r * 0.1 + wave], [-r * 0.3, -r * 0.34 - wave], [r * 0.3, -r * 0.02 + wave], [r * 0.9, -r * 0.24 - wave], [r * 0.6, -r * 0.72], [0, -r * 0.93], [-r * 0.62, -r * 0.7]], 5.6), '#7fdcff');
  brush.light(disc(-r * 0.34, -r * 0.46, r * 0.24, r * 0.17), '#ffffff');
  for (const i of [0, 1, 2]) {
    const a = time * TAU * 2 + (i / 3) * TAU;
    brush.light(disc(Math.cos(a) * r * 1.5, Math.sin(a) * r * 0.62, r * 0.17 + 1), i === 1 ? '#ffffff' : '#8fe6ff');
  }
}

export function crystal(brush: InkBrush, at: Point, turn: number, w: number, long: number): void {
  brush.at(at, turn, () => {
    brush.fill(poly([[-w, 4], [-w * 0.9, -long * 0.66], [0, -long], [w * 0.9, -long * 0.6], [w, 4]]), '#7fd64a', {
      to: '#3f9a3c', axis: [0, -long, 0, 0], size: 0.4,
      inside: () => { brush.light(poly([[-w, 4], [-w * 0.9, -long * 0.66], [0, -long], [-w * 0.1, 4]]), '#d8ff8a'); },
    });
  });
}

/** Something long made of bone. */
export function boned(brush: InkBrush, points: readonly Point[], widths: readonly number[], [bright, old]: Colors = [BONE, OLD_BONE], size = 0.5): void {
  const [first, last] = [points[0] as Point, points.at(-1) as Point];
  brush.fill(tube(points, widths), bright, { to: old, axis: [...last, ...first], size, shade: 0.3 });
}
/** A string with teeth around a neck. */
export function toothString(brush: InkBrush, points: readonly Point[], size: number): void {
  brush.fill(tube(points, points.map(() => 6)), '#8a5638', { size: 0.3 });
  for (const [x, y] of points.slice(1, -1)) brush.fill(blob([[x - size * 0.5, y], [x + size * 0.5, y], [x, y + size * 1.5]], 6), BONE, { size: 0.3 });
}
export function flower(brush: InkBrush, x: number, y: number, r: number): void {
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; brush.fill(disc(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.8), '#fff6dc', { size: 0.25 }); }
  brush.light(disc(x, y, r * 0.66), '#ffc84a');
}

/** Height above the ground, and the size and thickness of a ring around the body. */
export type Ring = readonly [y: number, radius: number, width: number];
/** Two long streaks that run around the body. The far part of their way belongs behind it, and the near one in front. */
export function rings({ brush, time, hip }: Scene, list: readonly Ring[], [main, light, dark]: readonly [string, string, string], flat: number, isNear: boolean): void {
  const N = 22;
  for (const [y, rx, w] of list) for (const start of [0, 0.5]) {
    const ry = rx * flat;
    let run: { at: Point; wide: number }[] = [];
    const paint = () => {
      if (run.length > 1) {
        const line = run.map(({ at }) => at);
        brush.fill(tube(line, run.map(({ wide }) => wide)), main, { to: dark, axis: [0, y - ry, 0, y + ry + w], size: 0.4, shade: 0.15 });
        brush.light(tube(line, run.map(({ wide }) => wide * 0.4)), light);
      }
      run = [];
    };
    for (let i = 0; i < N; i++) {
      const q = i / (N - 1);
      const a = (time + start + q * 0.36 + y * 0.004) * TAU;
      if (Math.sin(a) >= 0 === isNear) run.push({ at: [hip[0] * 0.6 + Math.cos(a) * rx, y + Math.sin(a) * ry - q * 7], wide: w * Math.sin(Math.PI * q) ** 0.7 + 0.6 });
      else paint();
    }
    paint();
  }
}
/** Both halves of them, for a level. */
export const ringed = (list: readonly Ring[], colors: readonly [string, string, string], flat: number) => ({
  behind: (c: Scene) => { rings(c, list, colors, flat, false); },
  front: (c: Scene) => { rings(c, list, colors, flat, true); },
});

export type { Action, G };
