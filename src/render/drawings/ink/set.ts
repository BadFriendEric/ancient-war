// Everything of Beast Cloaks 3, "Moonlit ink", by the folders that art sets use. Whatever it doesn't have yet comes from
// Beast Cloaks 2, so that it can be tried in a real match from the first drawing on.
import type { Folder } from '../../artSets';
import type { Movement } from '../../bake';
import type { DrawnArt, DrawnStyle } from '../../fileArt';
import { FINE } from '../fine/set';
import type { Look } from '../levels';
import { DANCER_STRIDE, emberDancer } from './emberDancer';
import { EXTENTS } from './extents';
import { type Character, recorded } from './record';

/** Game pixels per unit of a drawing. They are drawn taller than those of version 2, and shown about as large. */
const SCALE = 0.38;
/** Texture pixels per game pixel. */
const SHARP = 1.5;
/** Pictures and seconds of each movement. The seconds are those that cloth and fire need in the game. */
const MOVES = { idle: [24, 2], walk: [20, 0.84], attack: [30, 1.1], cheer: [8, 0.6] } as const;

const fighter = (who: Character, stride: number) => (): Omit<DrawnArt, 'extent'> => ({
  scale: SCALE, sharpness: SHARP, stride: stride * SCALE,
  movements: Object.entries(MOVES).map(([name, [count, seconds]]): Movement => recorded(who, name, count, seconds)),
});

const MAKERS: Partial<Record<`${Folder}/${Look}`, () => Omit<DrawnArt, 'extent'>>> = {
  'ember-dancer/1': fighter(emberDancer, DANCER_STRIDE),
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
  paintLand: FINE.paintLand,
};
