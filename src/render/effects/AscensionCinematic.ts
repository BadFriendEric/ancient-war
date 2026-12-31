import type { GameObjects, Scene } from 'phaser';
import type { PlayerId, Power } from '../../sim';
import { COLORS, PLAYER_COLORS, textStyle } from '../style';
import { addUnitArt } from '../unitArt';

/** What the scene shows right now. The same input always gives the same picture. */
export interface CinematicMoment {
  phase: 'clash' | 'choosing' | 'reveal';
  /** How far through this phase, from 0 to 1. Smooth between ticks. */
  progress: number;
  /** Which Ascension, counted from 0. */
  ascension: number;
  /** Your choice so far. It can still change until the reveal. */
  own: Power | null;
  /** Only known during the reveal. */
  enemy: Power | null;
  /** Without flashes, shaking or fast movement. */
  calm: boolean;
}

/** Above the battle and its pop-up, below the choices, the status bar and the calm switch. */
const DEPTH = 0.9;
/** The middle of the champions, so that all of them is above the choices. */
const MIDDLE = 265;
const SCALE = 2;
/** How far each champion is from the middle. */
const APART = { start: 520, locked: 95, thrown: 300 };

/**
 * The full-screen scene of an Ascension. It only draws: the rules own the time, and
 * `AscensionChoice` has the choices and all taps. Nothing in here may be interactive.
 *
 * This is a stand-in. Everything inside the class can be replaced, but keep `update` as it is.
 */
export class AscensionCinematic {
  readonly #screen: GameObjects.Container;
  readonly #backdrop: GameObjects.Rectangle;
  readonly #champions: readonly [GameObjects.Image, GameObjects.Image];
  readonly #label: GameObjects.Text;

  constructor(scene: Scene) {
    this.#backdrop = scene.add.rectangle(640, 360, 1280, 720, COLORS.shade);
    const champion = (player: PlayerId) =>
      addUnitArt(scene, 'champion', 1, player, SCALE).setTint(PLAYER_COLORS[player]);
    this.#champions = [champion(0), champion(1)];
    this.#label = scene.add.text(640, 110, '', textStyle(30)).setOrigin(0.5);
    this.#screen = scene.add
      .container(0, 0, [this.#backdrop, ...this.#champions, this.#label])
      .setDepth(DEPTH)
      .setVisible(false);
  }

  /** Call every frame, with `null` when there is no Ascension. It may start anywhere and jump. */
  update(moment: CinematicMoment | null): void {
    this.#screen.setVisible(moment !== null);
    if (moment === null) return;
    const { phase, progress, ascension, calm } = moment;
    this.#backdrop.setAlpha(phase === 'clash' ? Math.min(1, progress * 5) : 1);
    this.#label.setText(`Clash ${ascension + 1}: ${phase} ${Math.floor(progress * 100)}%`);

    const { start, locked, thrown } = APART;
    let apart = locked;
    if (phase === 'clash') apart = start + (locked - start) * progress * progress;
    if (phase === 'reveal') apart = locked + (thrown - locked) * progress;
    const push = phase === 'choosing' && !calm ? Math.sin(progress * 60) * 6 : 0;
    const [own, enemy] = this.#champions;
    own.setPosition(640 - apart + push, MIDDLE);
    enemy.setPosition(640 + apart + push, MIDDLE);
  }
}
