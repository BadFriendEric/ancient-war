// Everything of Inked Beasts, by the folders that art sets use. Whatever it doesn't have yet comes from Beast Cloaks 2, so that
// it can be played from the first drawing on. Units at any level, and champions before and after they awaken, are its own.
import type { Folder } from '../../artSets';
import type { Movement } from '../../bake';
import type { DrawnArt, DrawnStyle } from '../../fileArt';
import { FINE } from '../fine/set';
import type { Look } from '../levels';
import { drawBear } from './bear';
import { drawBird } from './bird';
import { drawCrocodile } from './crocodile';
import { EXTENTS } from './extents';
import { drawFox } from './fox';
import type { G } from './inkBrush';
import { drawJellyfish } from './jellyfish';
import { drawLion } from './lion';
import { BLADE, WATER_BALL } from './thrown';
import { type Action, type Animal, SCALE, strideOf, TAU } from './motion';

type Paint = (g: G, action: Action, phase: number, count: number) => void;
type Made = Omit<DrawnArt, 'extent'>;

/** Texture pixels per game pixel. Whoever has awakened is so large that all their pictures would not fit into one texture of a phone. */
const SHARPNESS = { usual: 1.5, awake: 1.25 };
/** Pictures of a cheer. */
const CHEERS = 8;

/** The numbers are the pictures of each movement. `tall` is when it has drawn back in its attack: it cheers around that moment. */
const fighter = (animal: Animal, [idle, walk, attack]: readonly [number, number, number], tall: number, paint: Paint, sharpness = SHARPNESS.usual) => (): Made => {
  const move = (name: Action, count: number): Movement => ({ name, count, paint: (g, phase) => { paint(g, name, phase, count); } });
  return {
    scale: SCALE, sharpness, stride: strideOf(animal) * SCALE,
    movements: [move('idle', idle), move('walk', walk), move('attack', attack), { name: 'cheer', count: CHEERS, paint: (g, phase) => { paint(g, 'attack', tall + 0.03 * Math.sin(phase * TAU), attack); } }],
  };
};
type Level = 1 | 2 | 3;
const fox = (level: Level) => fighter('fox', [24, 28, 36], 0.3, (g, ...now) => { drawFox(g, level, ...now); });
const bird = (level: Level) => fighter('bird', [24, 44, 38], 0.37, (g, ...now) => { drawBird(g, level, ...now); });
const bear = (level: Level) => fighter('bear', [24, 32, 44], 0.36, (g, ...now) => { drawBear(g, level, ...now); });
const jellyfish = (level: Level) => fighter('jellyfish', [24, 32, 56], 0.38, (g, ...now) => { drawJellyfish(g, level, ...now); });
const lion = (awake: boolean) => fighter('lion', [32, 32, 36], 0.4, (g, ...now) => { drawLion(g, awake, ...now); }, SHARPNESS[awake ? 'awake' : 'usual']);
const crocodile = (awake: boolean) => fighter('crocodile', [32, 32, 36], 0.4, (g, ...now) => { drawCrocodile(g, awake, ...now); }, SHARPNESS[awake ? 'awake' : 'usual']);

const MAKERS: Partial<Record<`${Folder}/${Look}`, () => Made>> = {
  'ember-dancer/1': fox(1), 'ember-dancer/2': fox(2), 'ember-dancer/3': fox(3),
  'wind-slinger/1': bird(1), 'wind-slinger/2': bird(2), 'wind-slinger/3': bird(3),
  'stone-bearer/1': bear(1), 'stone-bearer/2': bear(2), 'stone-bearer/3': bear(3),
  'tide-spear/1': jellyfish(1), 'tide-spear/2': jellyfish(2), 'tide-spear/3': jellyfish(3),
  'champion/1': lion(false), 'champion-awake/1': lion(true),
  'champion-enemy/1': crocodile(false), 'champion-awake-enemy/1': crocodile(true),
};
/** What this style has of its own. */
export const BEASTS_OWN = Object.keys(MAKERS);

function own(folder: Folder, look: Look): DrawnArt | null {
  const id = `${folder}/${look}` as const;
  const make = MAKERS[id];
  if (make === undefined) return null;
  const [left, up, right, down] = EXTENTS[id] ?? [400, 560, 400, 90];
  return { extent: { left, up, right, down }, ...make() };
}

export const BEASTS: DrawnStyle = {
  ...FINE,
  thrown: { ranged: BLADE, antiArmor: WATER_BALL },
  // Above the larger heads.
  championBar: 150,
  // Its own units wear no gifts yet. Then a small sign shows the gift, instead of a unit in the other style.
  artOf: (folder, look, gift = null) => {
    const art = own(folder, look);
    return art === null ? FINE.artOf(folder, look, gift) : gift === null ? art : null;
  },
};
