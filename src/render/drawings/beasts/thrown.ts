// What the units of Inked Beasts throw: the bird's blade, which flies back into its hand, and the jellyfish's ball of water.
import { tube } from '../fine/brush';
import { lookOf } from '../levels';
import type { Picture } from '../sparks';
import type { Thrown } from '../../fileArt';
import { birdSize, bladeOf, drawBlade } from './bird';
import { InkBrush } from './inkBrush';
import { jellySize, orbOf } from './jellyfish';
import { drawOrb } from './kit';
import { SCALE, STRIKE, THROWN } from './motion';

const LEVELS = [1, 2, 3] as const;
/** The wind behind a blade, which ends in the middle of its picture. */
const STREAK: Picture = {
  name: 'thrown-streak', width: 140, height: 12,
  paint: (g) => {
    const light = g.createLinearGradient(-66, 0, 0, 0);
    light.addColorStop(0, 'rgba(255, 255, 255, 0)');
    light.addColorStop(1, 'rgba(235, 255, 250, 0.95)');
    g.fillStyle = light;
    g.fill(tube([[-66, 0], [-30, 0], [0, 0]], [2, 5, 6]));
  },
};
const blade = (level: 1 | 2 | 3): Picture => {
  const size = Math.ceil(bladeOf(level) * 3.3 * SCALE);
  return { name: `thrown-blade-${level}`, width: size, height: size, paint: (g) => { g.scale(SCALE, SCALE); drawBlade(g, level); } };
};
/** How many pictures it has while it flies, which takes this many seconds. */
const ORB = { frames: 6, seconds: 0.3, trail: 46 };
const orb = (level: 1 | 2 | 3) => Array.from({ length: ORB.frames }, (_, i): Picture => ({
  name: `thrown-orb-${level}-${i}`, width: 104, height: 72,
  paint: (g) => {
    const brush = new InkBrush(g);
    const k = orbOf(level) / orbOf(1);
    for (const [w, color] of [[15, '#2f86dc'], [9, '#8fe6ff']] as const) brush.light(tube([[-ORB.trail, 0], [-ORB.trail / 2, 0], [0, 0]], [0.5, w * k * 0.5, w * k]), color);
    g.scale(SCALE, SCALE);
    drawOrb(brush, 23 * k, (i / ORB.frames) * ORB.seconds);
  },
}));
/** Where the hand of the drawing is, in front of the feet and above them. `size` is how much larger a level is. */
const reach = (x: number, up: number, size: number) => ({ x: x * size, up: up * size });

export const BLADE: Thrown = {
  ticks: 3, pictures: [STREAK, ...LEVELS.map(blade)], streak: STREAK.name,
  pictureOf: (level) => `thrown-blade-${lookOf(level)}`,
  hand: (level) => reach(29, 39, birdSize(lookOf(level))),
  high: 8, spin: 1800, returns: { after: THROWN[1] - STRIKE, high: 34, hand: (level) => reach(15, 37, birdSize(lookOf(level))) },
};
export const WATER_BALL: Thrown = {
  ticks: 6, pictures: LEVELS.flatMap(orb), frames: ORB.frames,
  pictureOf: (level) => `thrown-orb-${lookOf(level)}-`,
  hand: (level) => reach(50, 25, jellySize(lookOf(level)) / jellySize(1)),
  high: 26,
};
