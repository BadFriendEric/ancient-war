import type { GameObjects, Scene } from 'phaser';
import {
  type DeepReadonly,
  type ElementType,
  ORDERS,
  type PlayerId,
  type PlayerView,
  type Rules,
  TICK_RATE,
} from '../../sim';
import { PALETTES, TRIBES } from '../drawings/drawFigure';
import { NIGHT, TAU } from '../drawings/pieces';
import { addIcon, setIcon } from '../landArt';
import type { Point } from '../map';
import { POWER_NAMES, withEcho } from '../powerInfo';
import { outlinedTextStyle } from '../style';
import { isCalm } from './calm';
import { Brush, colorOf } from './clash/Brush';
import { Stamps } from './clash/Stamps';
import { EFFECTS, SHARPNESS } from './effectArt';

/** Over your castle, and beside the enemy's, where the switch for the effects stays free. */
const PLACES: readonly [Point, Point] = [
  { x: 150, y: 150 },
  { x: 1008, y: 150 },
];
/** Below the pop-ups, above everything on the road. */
const DEPTH = 0.3;
const DUSK = { depth: 0.00005, color: 0x140a24, alpha: 0.38 };
/** Of the picture of a beast. */
const SCALE = 0.78;
const BAR = { y: 238, width: 190, height: 10 };
const CHARGE = 21;
/** Milliseconds to appear and to leave. */
const FADE = { in: 400, out: 600 };
/** It stays this long after its last spot has landed, in seconds. */
const LINGERS = 0.3;
const PICTURES: Record<ElementType, string> = {
  fire: 'spirit-strike',
  water: 'spirit-unbroken',
  earth: 'spirit-rally',
  air: 'spirit-unbroken',
};

/** Where the spot of a Command is thrown from. */
export function throwFrom(player: PlayerId, index: number): Point {
  const { x, y } = PLACES[player];
  return { x: x + ((index % 3) - 1) * 60, y: y - 60 };
}

interface Beast {
  player: PlayerId;
  picture: GameObjects.Image;
  element: ElementType;
  shown: number;
}

/**
 * The spirit of a champion rises while its player strikes the road with a Command. Yours holds a
 * charge for each spot that is left, above a bar with the time. The enemy's only shows while you
 * can see a spot on its way, because the rest is theirs to know.
 */
export class Beasts {
  readonly #scene: Scene;
  readonly #dusk: GameObjects.Rectangle;
  readonly #glows: Stamps;
  readonly #beasts: readonly [Beast, Beast];
  readonly #light: Stamps;
  readonly #charges: Brush;
  readonly #icons: GameObjects.Image[] = [];
  readonly #bar: GameObjects.Graphics;
  /** What the enemy is doing. */
  readonly #name: GameObjects.Text;

  constructor(scene: Scene) {
    this.#scene = scene;
    this.#dusk = scene.add.rectangle(640, 360, 1280, 720, DUSK.color).setDepth(DUSK.depth);
    const layer = <T extends GameObjects.Container | GameObjects.Graphics>(object: T): T => {
      scene.add.existing(object);
      object.setDepth(DEPTH);
      return object;
    };
    this.#glows = new Stamps(scene);
    layer(this.#glows.container);
    const beast = (player: PlayerId): Beast => ({
      player,
      picture: scene.add
        .image(0, 0, EFFECTS, PICTURES.fire)
        .setScale(SCALE / SHARPNESS)
        .setFlipX(player === 1)
        .setDepth(DEPTH),
      element: 'fire',
      shown: 0,
    });
    this.#beasts = [beast(0), beast(1)];
    this.#light = new Stamps(scene);
    layer(this.#light.container);
    this.#charges = new Brush(layer(scene.make.graphics({}, false)));
    this.#bar = layer(scene.make.graphics({}, false));
    this.#name = scene.add
      .text(PLACES[1].x, BAR.y + 4, '', outlinedTextStyle(28))
      .setOrigin(0.5)
      .setDepth(DEPTH);
  }

  /** `time` is match time in ticks, and `elapsed` play time in milliseconds. */
  draw(view: PlayerView, rules: DeepReadonly<Rules>, time: number, elapsed: number): void {
    const { own, enemy } = view;
    const calm = isCalm();
    const clock = this.#scene.time.now / 1000;
    for (const layer of [this.#glows, this.#light, this.#charges]) layer.clear();
    for (const beast of this.#beasts) {
      const { player } = beast;
      const { spots } = player === 0 ? own : enemy;
      const last = spots.findLast(({ landsAt }) => time < landsAt + LINGERS * TICK_RATE);
      const placing = player === 0 ? own.placing : null;
      const element = placing?.element ?? last?.element;
      // It only changes once the one before has gone.
      if (element !== undefined && (beast.shown === 0 || placing !== null)) beast.element = element;
      const change = element === undefined ? -elapsed / FADE.out : elapsed / FADE.in;
      beast.shown = Math.min(1, Math.max(0, beast.shown + change));
      this.#drawBeast(beast, calm ? 0 : Math.sin(clock * 2 + player) * 5);
    }
    const [mine, theirs] = this.#beasts;
    // The land grows dark, so that this feels rare. The calm version keeps its light.
    const dark = calm ? 0 : Math.max(mine.shown, theirs.shown);
    this.#dusk.setVisible(dark > 0).setAlpha(DUSK.alpha * dark);
    this.#drawCharges(own.placing, withEcho(own, rules), mine.shown, clock);
    this.#name
      .setVisible(theirs.shown > 0)
      .setAlpha(theirs.shown)
      .setText(POWER_NAMES[ORDERS[theirs.element]]);
  }

  #drawBeast({ player, picture, element, shown }: Beast, bob: number): void {
    picture.setVisible(shown > 0);
    if (shown === 0) return;
    const { x, y } = PLACES[player];
    const [, warm, deep] = TRIBES[player];
    this.#glows.glow(x, y + bob, 210, 210, deep, shown * 0.8);
    picture
      .setFrame(PICTURES[element])
      .setPosition(x, y + bob)
      .setAlpha(shown * 0.92);
    this.#light.glow(x, y + bob - 40, 90, 90, warm, shown * 0.3);
  }

  /** One for each spot that is left, between its antlers, and the time below it. */
  #drawCharges(
    placing: PlayerView['own']['placing'],
    { orders }: DeepReadonly<Rules>,
    shown: number,
    clock: number,
  ): void {
    this.#bar.clear();
    const most = placing === null ? 0 : Math.max(orders.spots, placing.spotsLeft);
    for (const icon of this.#icons.slice(placing?.spotsLeft ?? 0)) icon.setVisible(false);
    if (placing === null) return;
    const [, warm, deep] = PALETTES[placing.element].glow;
    const { x, y } = PLACES[0];
    for (let i = 0; i < placing.spotsLeft; i++) {
      // The used ones leave from the left.
      const place = most - placing.spotsLeft + i;
      const a = most === 1 ? 0 : (place / (most - 1) - 0.5) * 1.9;
      const [cx, cy] = [x + Math.sin(a) * 92, y + 2 - Math.cos(a) * 60];
      const pulse = isCalm() ? 0 : 0.2 * Math.sin(clock * 4);
      this.#light.glow(cx, cy, CHARGE * 2, CHARGE * 2, warm, shown * (0.6 + pulse));
      this.#charges.disc(cx, cy, CHARGE + 2, CHARGE + 2, NIGHT, shown);
      this.#charges.disc(cx, cy, CHARGE - 3, CHARGE - 3, deep, shown);
      this.#charges.arc(cx, cy, [CHARGE, CHARGE], [0, TAU], 4, warm, shown);
      let icon = this.#icons[i];
      if (icon === undefined) {
        icon = addIcon(this.#scene, placing.element).setDepth(DEPTH);
        icon.setScale(icon.scale * (CHARGE / 17));
        this.#icons.push(icon);
      }
      setIcon(icon, placing.element);
      icon.setPosition(cx, cy).setAlpha(shown).setVisible(true);
    }
    const left = Math.min(1, placing.ticksLeft / Math.max(1, orders.placeTicks));
    const [from, { width, height }] = [x - BAR.width / 2, BAR];
    this.#bar
      .fillStyle(colorOf(NIGHT), shown)
      .fillRoundedRect(from - 3, BAR.y - 3, width + 6, height + 6, 8);
    // Too short to be round at the very end.
    if (width * left < height) return;
    this.#bar
      .fillStyle(colorOf(warm), shown)
      .fillRoundedRect(from, BAR.y, width * left, height, height / 2);
  }
}
