import { type GameObjects, Input, type Scene } from 'phaser';
import type { DeepReadonly, PlayerView, Rules } from '../../sim';
import { isCalm } from '../effects/calm';
import { GUEST } from '../gathererTaps';
import { fruitSpot } from '../GreatBudView';
import { addIcon } from '../landArt';
import { areaOf, CASTLES, placePosition, type Point } from '../map';
import { changeSettings } from '../settings';
import { COLORS, textStyle } from '../style';
import { HintPlan, type Light, type Words } from './hintPlan';

/** At the top, where nothing happens in the first minutes. Left of the button that pauses the match. */
const AT = { x: 580, y: 46, height: 58 };
/** Below the pop-ups, because whoever opened one is busy with it. */
const DEPTH = 0.75;
/** Above the shade of an Ascension. */
const DEPTH_IN_CHOICE = 1.25;
const PADDING = 22;
const GAP = 9;
const SKIP = { width: 100, height: 88 };
const PULSE_MS = 1_100;

interface Area extends Point {
  width: number;
  height: number;
}

/** Where things that move are now. */
export interface Places {
  gatherer: (id: number) => Point | undefined;
  /** Their feet. */
  enemy: (id: number) => Point | undefined;
}

/** Shows one short line at a time in the first match, and a light around what it means. */
export class HintView {
  readonly #scene: Scene;
  readonly #light: GameObjects.Graphics;
  #plan: HintPlan | null;
  #container: GameObjects.Container | null = null;
  #shown = '';

  constructor(scene: Scene, isOn: boolean) {
    this.#scene = scene;
    this.#plan = isOn ? new HintPlan() : null;
    this.#light = scene.add.graphics().setDepth(0.24);
  }

  /** `elapsed` is play time in milliseconds. `isFree` is whether nothing else covers the land. */
  update(
    view: PlayerView,
    rules: DeepReadonly<Rules>,
    elapsed: number,
    places: Places,
    isFree: boolean,
  ): void {
    this.#light.clear();
    const hint = this.#plan?.update(view, rules, elapsed) ?? null;
    const shown = hint === null ? '' : JSON.stringify(hint.words);
    if (shown !== this.#shown) {
      this.#shown = shown;
      this.#container?.destroy();
      this.#container = hint === null ? null : this.#create(hint.words);
    }
    this.#container?.setDepth(view.choice === null ? DEPTH : DEPTH_IN_CHOICE);
    const area = hint === null || !isFree ? undefined : areaFor(hint.light, places);
    if (area) this.#shine(area);
  }

  #create(words: Words): GameObjects.Container {
    const scene = this.#scene;
    const { x, y, height } = AT;
    let right = 0;
    const parts = words.map((word) => {
      const isText = typeof word === 'string';
      const part = isText
        ? scene.add.text(right, 0, word, textStyle(28, '#fff6e0')).setOrigin(0, 0.5)
        : addIcon(scene, word.symbol);
      if (!isText) part.setPosition(right + part.displayWidth / 2, 0);
      right += part.displayWidth + GAP;
      return part;
    });
    const width = right - GAP + 2 * PADDING + SKIP.width;
    const left = -width / 2;
    for (const part of parts) part.setX(part.x + left + PADDING);
    const edge = width / 2 - SKIP.width;
    const skip = scene.add
      .zone(edge + SKIP.width / 2, 0, SKIP.width, SKIP.height)
      .setInteractive({ useHandCursor: true })
      .on(Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
        this.#plan = null;
        changeSettings({ hints: false });
      });
    return scene.add.container(x, y, [
      scene.add
        .rectangle(0, 0, width, height, COLORS.shade, 0.94)
        .setRounded(height / 2)
        .setStrokeStyle(3, COLORS.highlight),
      ...parts,
      scene.add.rectangle(edge, 0, 2, height - 22, COLORS.neutral, 0.5),
      scene.add.text(edge + SKIP.width / 2 - 3, 0, 'Skip', textStyle(24, '#b8bfcc')).setOrigin(0.5),
      skip,
    ]);
  }

  #shine({ x, y, width, height }: Area): void {
    const now = this.#scene.time.now / PULSE_MS;
    const beat = isCalm() ? 0.5 : 0.5 + 0.5 * Math.sin(now * 2 * Math.PI);
    const g = this.#light;
    for (const [more, wide, alpha] of [
      [26, 14, 0.14],
      [15, 10, 0.26],
      [6, 5, 0.95],
    ] as const) {
      const grow = more + beat * 9;
      g.lineStyle(wide, COLORS.highlight, alpha * (0.65 + 0.35 * beat));
      g.strokeEllipse(x, y, width + grow, height + grow, 48);
    }
    // An arrow that points down at it.
    const tip = y - height / 2 - 18 - beat * 10;
    g.fillStyle(COLORS.shade).fillTriangle(x - 23, tip - 29, x + 23, tip - 29, x, tip + 6);
    g.fillStyle(COLORS.highlight).fillTriangle(x - 15, tip - 24, x + 15, tip - 24, x, tip - 2);
  }
}

/** How large the light is, and where its middle is. */
function areaFor(light: Light, places: Places): Area | undefined {
  if (light === null) return undefined;
  if ('place' in light) {
    const { x, y } = placePosition(light.place);
    const { width, height } = areaOf(light.place);
    const isPlot = typeof light.place === 'number';
    return isPlot ? { x, y: y + 12, width: 128, height: 66 } : { x, y, width, height };
  }
  if ('fruit' in light) return { ...fruitSpot(light.fruit), width: 100, height: 100 };
  if ('castle' in light) return { ...CASTLES[0], width: 150, height: 130 };
  const feet =
    'guest' in light
      ? GUEST
      : 'enemy' in light
        ? places.enemy(light.enemy)
        : places.gatherer(light.gatherer);
  return feet && { x: feet.x, y: feet.y - 32, width: 74, height: 86 };
}
