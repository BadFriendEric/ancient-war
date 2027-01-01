import { type GameObjects, Input, type Scene } from 'phaser';
import { BUD_IDS, type BudId } from '../sim';
import { BUD_NAMES, budOnTree } from './budInfo';
import { type Point, TREE } from './map';
import { COLORS, textStyle } from './style';
import { TREE_SCALE } from './treePicture';
import { type Bud, budFolder, budPlace } from './treePlan';

/** Over the whole land and the units, and below the buds on offer and all panels. */
const DARK = { depth: 0.49, alpha: 0.62, ms: 180 };
/** In front of the glowing buds. */
const NAME_DEPTH = 0.51;
const PILL = { height: 48, padding: 20, margin: 8 };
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
  #names: { bud: BudId; box: GameObjects.Rectangle; text: GameObjects.Text }[] = [];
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
  update(offered: readonly BudId[]): void {
    const open = offered.length > 0;
    const { delta } = this.#scene.game.loop;
    const change = (DARK.alpha * delta) / DARK.ms;
    const alpha = open ? Math.min(DARK.alpha, this.#dark.alpha + change) : 0;
    this.#dark.setVisible(open).setAlpha(alpha);
    this.#hint.setVisible(open);
    const shown = offered.join(' ');
    if (shown === this.#shown) return;
    this.#shown = shown;
    for (const { box, text } of this.#names) {
      box.destroy();
      text.destroy();
    }
    this.#names = offered.map((bud) => this.#addName(bud));
  }

  #addName(id: BudId) {
    const bud = budOnTree(id);
    const [x, y] = budPlace(bud);
    const at = { x: TREE.x + x * TREE_SCALE, y: TREE.y + y * TREE_SCALE };
    // One above and one below, so that they can't meet.
    const top = at.y + (bud.twig === 'village' ? -AWAY : AWAY);
    const text = this.#scene.add
      .text(0, top, BUD_NAMES[id], { ...textStyle(28), fontStyle: 'bold' })
      .setOrigin(0.5)
      .setDepth(NAME_DEPTH + 0.001);
    const width = text.width + 2 * PILL.padding;
    const left = Math.max(at.x, width / 2 + PILL.margin);
    const box = this.#scene.add
      .rectangle(left, top, width, PILL.height, COLORS.shade, 0.95)
      .setRounded(PILL.height / 2)
      .setStrokeStyle(3, COLORS[bud.element])
      .setDepth(NAME_DEPTH);
    text.setX(left);
    return { bud: id, box, text };
  }
}
