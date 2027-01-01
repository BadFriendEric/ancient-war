// Everything of Beast Cloaks 3, "Moonlit ink", by the folders that art sets use. Whatever it doesn't have yet comes from
// Beast Cloaks 2, so that it can be tried in a real match from the first drawing on.
import type { Folder } from '../../artSets';
import type { Movement } from '../../bake';
import type { DrawnArt, DrawnStyle } from '../../fileArt';
import { FINE } from '../fine/set';
import type { Look } from '../levels';
import type { LevelledUnit } from '../levelUnits';
import { stronghold } from './castle';
import { DANCER_STRIDE, emberDancer } from './emberDancer';
import { EXTENTS } from './extents';
import { lodge } from './lodges';
import type { G } from './paint';
import { type Character, recorded } from './record';
import { paintInkLand } from './land';
import { INK_PICTURES } from './sparks';
import { BEARER_STRIDE, stoneBearer } from './stoneBearer';
import { SPEAR_STRIDE, tideSpear } from './tideSpear';
import { paintInkVillage } from './village';
import { SLINGER_STRIDE, windSlinger } from './windSlinger';

/** Game pixels per unit of a drawing. They are drawn taller than those of version 2, and shown about as large. */
const SCALE = 0.38;
/** Texture pixels per game pixel. */
const SHARP = 1.5;
/** Pictures and seconds of each movement. The seconds are those that cloth and fire need in the game. */
const MOVES = { idle: [24, 2], walk: [20, 0.84], attack: [30, 1.1], cheer: [8, 0.6] } as const;

/** `seconds` is how long its attack takes in the game. Those with tall horns are drawn a little smaller. */
const fighter = (who: Character, stride: number, seconds: number = MOVES.attack[1], scale = SCALE) => (): Omit<DrawnArt, 'extent'> => ({
  scale, sharpness: SHARP, stride: stride * scale,
  movements: Object.entries(MOVES).map(([name, [count, usual]]): Movement => recorded(who, name, count, name === 'attack' ? seconds : usual)),
});

/** The sizes of version 2, so that everything keeps its place. */
const SIZE = { lodge: 0.35, castle: 0.4 };
/** Something that never stops. Each round takes two seconds. */
const place = (scale: number, paint: (g: G, phase: number) => void, count = 24) => (): Omit<DrawnArt, 'extent'> => ({ scale, sharpness: SHARP, stride: 1, movements: [{ name: 'idle', count, paint }] });
const lodges = (who: LevelledUnit, level: Look) => place(SIZE.lodge, (g, phase) => { lodge(g, who, level, phase); });

const MAKERS: Partial<Record<`${Folder}/${Look}`, () => Omit<DrawnArt, 'extent'>>> = {
  'ember-dancer/1': fighter(emberDancer, DANCER_STRIDE),
  'stone-bearer/1': fighter(stoneBearer, BEARER_STRIDE, 1.5, 0.36),
  'tide-spear/1': fighter(tideSpear, SPEAR_STRIDE, 2.2, 0.35),
  'wind-slinger/1': fighter(windSlinger, SLINGER_STRIDE),
  'ember-dancer-lodge/1': lodges('melee', 1),
  'stone-bearer-lodge/1': lodges('armored', 1),
  'tide-spear-lodge/1': lodges('antiArmor', 1),
  'wind-slinger-lodge/1': lodges('ranged', 1),
  'castle/1': place(SIZE.castle, (g, phase) => { stronghold(g, 0, phase); }),
  'castle-enemy/1': place(SIZE.castle, (g, phase) => { stronghold(g, 1, phase); }),
};

/** What this style has drawn itself so far. */
export const INK_OWN = Object.keys(MAKERS);

export function inkArt(folder: Folder, look: Look): DrawnArt | null {
  const made = MAKERS[`${folder}/${look}`]?.();
  if (made === undefined) return null;
  const [left, up, right, down] = EXTENTS[`${folder}/${look}`] ?? [300, 340, 320, 60];
  return { ...made, extent: { left, up, right, down } };
}

export const INK: DrawnStyle = {
  artOf: (folder, look, gift = null) => (gift === null ? inkArt(folder, look) : null) ?? FINE.artOf(folder, look, gift),
  paintLand: paintInkLand,
  paintVillage: paintInkVillage,
  effects: INK_PICTURES,
};
