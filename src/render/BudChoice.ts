import { type GameObjects, Input, type Scene } from 'phaser';
import { BUD_IDS, type BudId, type PlayerView } from '../sim';
import { BUD_NAMES, budOnTree, closesWhat } from './budInfo';
import { type Point, TREE } from './map';
import { COLORS, textStyle } from './style';
import { TREE_SCALE } from './treePicture';
import { type Bud, budFolder, budPlace } from './treePlan';

/** Over the whole land and the units, and below the buds on offer and all panels. */
const DARK = { depth: 0.49, alpha: 0.62, ms: 180 };
/** In front of the glowing buds. */
const NAME_DEPTH = 0.51;
const PILL = { height: 48, more: 28, padding: 20, margin: 8 };
/** What you give up. */
const GIVEN_UP = '#ffb0a0';
/** From the middle of a bud to its name, which is above it or below it. */
const AWAY = 76;

/**
 * While you choose a bud, the land goes dark and only the buds on offer shine, with their names.
 * `LandView` draws the buds themselves.
 */
export class BudChoice {
  readonly #scene: Scene;
  readonly #dark: GameObjects.Rectangle;
  readonly #hint: GameObjects.Text;
  #names: { bud: BudId; box: GameObjects.Rectangle; texts: GameObjects.Text[] }[] = [];
  #shown = '';

  constructor(
    scene: Scene,
    tapped: (at: Point) => Bud | null,
    choose: (bud: BudId) => void,
    cancel: () => void,
  ) {
    this.#scene = scene;
    this.#dark = scene.add
      .rectangle(640, 360, 1280, 720, 0x100a22)
      .setDepth(DARK.depth)
      .setVisible(false)
      // Also catches the taps meant for a bud, because those are only pictures.
      .setInteractive()
      .on(Input.Events.GAMEOBJECT_POINTER_DOWN, ({ worldX: x, worldY: y }: Input.Pointer) => {
        const bud = tapped({ x, y });
        const id = bud && BUD_IDS.find((one) => budFolder(budOnTree(one)) === budFolder(bud));
        const named = this.#names.find(({ box }) => box.getBounds().contains(x, y))?.bud;
        const chosen = id ?? named;
        if (chosen === undefined) cancel();
        else choose(chosen);
      });
    this.#hint = scene.add
      .text(TREE.x, 690, 'Tap a bud, or anywhere else to go back', textStyle(26))
      .setOrigin(0.5)
      .setDepth(NAME_DEPTH)
      .setVisible(false);
  }

  /** Nothing on offer closes the choice. */
  update(offered: readonly BudId[], own: PlayerView['own']): void {
    const open = offered.length > 0;
    const { delta } = this.#scene.game.loop;
    const change = (DARK.alpha * delta) / DARK.ms;
    const alpha = open ? Math.min(DARK.alpha, this.#dark.alpha + change) : 0;
    this.#dark.setVisible(open).setAlpha(alpha);
    this.#hint.setVisible(open);
    const shown = offered.join(' ');
    if (shown === this.#shown) return;
    this.#shown = shown;
    for (const { box, texts } of this.#names) for (const one of [box, ...texts]) one.destroy();
    this.#names = offered.map((bud) => this.#addName(bud, closesWhat(bud, own)));
  }

  /** `closes` says what you give up. */
  #addName(id: BudId, closes: string | null) {
    const bud = budOnTree(id);
    const [x, y] = budPlace(bud);
    const at = { x: TREE.x + x * TREE_SCALE, y: TREE.y + y * TREE_SCALE };
    // One above and one below, so that they can't meet.
    const more = closes === null ? 0 : PILL.more;
    const top = at.y + (bud.twig === 'village' ? -AWAY - more / 2 : AWAY + more / 2);
    const style = { ...textStyle(28), fontStyle: 'bold' };
    const texts = [this.#scene.add.text(0, top - more / 2, BUD_NAMES[id], style)];
    if (closes !== null)
      texts.push(this.#scene.add.text(0, top + more / 2, closes, textStyle(24, GIVEN_UP)));
    for (const text of texts) text.setOrigin(0.5).setDepth(NAME_DEPTH + 0.001);
    const width = Math.max(...texts.map((text) => text.width)) + 2 * PILL.padding;
    const left = Math.max(at.x, width / 2 + PILL.margin);
    const box = this.#scene.add
      .rectangle(left, top, width, PILL.height + more, COLORS.shade, 0.95)
      .setRounded(PILL.height / 2)
      .setStrokeStyle(3, COLORS[bud.element])
      .setDepth(NAME_DEPTH);
    for (const text of texts) text.setX(left);
    return { bud: id, box, texts };
  }
}
