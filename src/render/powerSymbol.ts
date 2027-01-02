import type { GameObjects, Scene } from 'phaser';
import { type DeepReadonly, ELEMENTS, FORMS, type Power, powerId, WILD_CARDS } from '../sim';
import { type Frame, frameKey, type Movement, type Recipe } from './bake';
import { drawPowerSymbol } from './drawings/powerSymbols';
import { powerElement } from './powerInfo';
import { bake } from './sheets';

const KEY = 'power-symbols';
/** Texture pixels per game pixel, because it also grows when its power works. */
const SHARPNESS = 2;
const FRAME: Frame = { width: 92, height: 92, x: 46, y: 46 };

const EVERY: readonly Power[] = [
  ...ELEMENTS.flatMap((element): Power[] => [
    ...FORMS.map((form) => ({ kind: 'devotion', form, element }) as const),
    { kind: 'order', element },
  ]),
  ...WILD_CARDS.map((card) => ({ kind: 'wildCard', card }) as const),
];

const nameOf = (power: DeepReadonly<Power>) => `${powerId(power)}-${powerElement(power) ?? 'wild'}`;

export function powerSymbolSheet(): Recipe {
  const movements = (): Movement[] =>
    EVERY.map((power) => ({
      name: nameOf(power),
      count: 1,
      paint: (g) => {
        drawPowerSymbol(g, powerId(power), powerElement(power));
      },
    }));
  return { key: KEY, frame: FRAME, scale: SHARPNESS, movements };
}

export function createPowerSymbols(scene: Scene): void {
  bake(scene, powerSymbolSheet());
}

/** About 40 wide at a scale of 1. */
export function addPowerSymbol(scene: Scene): GameObjects.Image {
  return scene.add.image(0, 0, KEY, frameKey(nameOf({ kind: 'order', element: 'fire' }), 0));
}

export function setPowerSymbol(
  image: GameObjects.Image,
  power: DeepReadonly<Power>,
  scale: number,
): void {
  image.setFrame(frameKey(nameOf(power), 0)).setScale(scale / SHARPNESS);
}
