import type { GameObjects, Scene } from 'phaser';
import {
  type DeepReadonly,
  ELEMENTS,
  type ElementType,
  FORMS,
  type Power,
  powerId,
  WILD_CARDS,
} from '../sim';
import { frameAround, frameKey, type MovingRecipe, RANKS } from './bake';
import { drawnStyle } from './fileArt';
import { powerElement } from './powerInfo';
import { bakeLater, bakeStill, isBaked } from './sheets';

// The moving pictures on the cards of an Ascension, in styles that paint them ahead. Other styles draw the whole card
// again and again.

/** Texture pixels per game pixel. */
const SHARPNESS = 1.25;

const sheets = new Map<string, MovingRecipe>();

function sheetOf(power: DeepReadonly<Power>): MovingRecipe | null {
  const relics = drawnStyle()?.relics;
  if (relics === undefined) return null;
  const element: ElementType | null = powerElement(power);
  const key = `relic-${powerId(power)}-${element ?? 'wild'}`;
  let sheet = sheets.get(key);
  if (sheet === undefined) {
    const movement = relics.picture(powerId(power), power.kind, element);
    sheet = {
      key,
      frame: frameAround(relics.extent, SHARPNESS),
      scale: SHARPNESS,
      movements: () => [movement],
    };
    sheets.set(key, sheet);
  }
  return sheet;
}

const EVERY: readonly Power[] = [
  ...ELEMENTS.flatMap((element): Power[] => [
    ...FORMS.map((form) => ({ kind: 'devotion', form, element }) as const),
    { kind: 'order', element },
  ]),
  ...WILD_CARDS.map((card) => ({ kind: 'wildCard', card }) as const),
];

/** For the build, which paints them ahead. */
export const relicSheets = (): MovingRecipe[] =>
  EVERY.map(sheetOf).filter((sheet) => sheet !== null);

/** Call it as soon as a power may be shown, because its picture takes a moment. */
export function prepareRelic(scene: Scene, power: DeepReadonly<Power>): void {
  const sheet = sheetOf(power);
  if (sheet !== null) bakeLater(scene, sheet, RANKS.figures);
}

/** Shows the picture of a power, with its card's top left corner at 0,0. Hidden in styles without one. */
export function showRelic(
  image: GameObjects.Image,
  power: DeepReadonly<Power>,
  seconds: number,
): void {
  const relics = drawnStyle()?.relics;
  const sheet = sheetOf(power);
  image.setVisible(relics !== undefined && sheet !== null);
  if (relics === undefined || sheet === null) return;
  if (!isBaked(sheet.key)) bakeStill(image.scene, sheet, RANKS.figures);
  const { key, frame } = sheet;
  const count = sheet.movements()[0]?.count ?? 1;
  const name = frameKey('idle', Math.floor(((seconds / relics.seconds) % 1) * count));
  image
    .setTexture(key, name)
    .setOrigin(frame.x / frame.width, frame.y / frame.height)
    .setScale(1 / SHARPNESS);
}
