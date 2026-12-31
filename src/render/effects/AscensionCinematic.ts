import type { GameObjects, Scene } from 'phaser';
import type { DeepReadonly, Power } from '../../sim';
import { COLORS } from '../style';
import { hasClashArt } from './clash/clashArt';
import { FirstClash } from './clash/FirstClash';
import type { FlashLimiter } from './FlashLimiter';

/** What the scene shows right now. The same input always gives the same picture. */
export interface CinematicMoment {
  phase: 'clash' | 'choosing' | 'reveal';
  /** How far through this phase, from 0 to 1. Smooth between ticks. */
  progress: number;
  /** Which Ascension, counted from 0. */
  ascension: number;
  /** Your choice so far. It can still change until the reveal. */
  own: DeepReadonly<Power> | null;
  /** Only known during the reveal. */
  enemy: DeepReadonly<Power> | null;
  /**
   * How far each champion is along the road, or `null` while it is away. Yours is first. Their
   * light flies there when the match goes on.
   */
  champions: readonly [number | null, number | null];
  /** Without flashes, shaking or fast movement. */
  calm: boolean;
}

/** Above the battle and its pop-up, below the choices, the status bar and the calm switch. */
const DEPTH = 0.9;

/**
 * The full-screen scene of an Ascension. It only draws: the rules own the time, and
 * `AscensionChoice` has the choices and all taps. Nothing in here may be interactive.
 *
 * All three Ascensions show the first clash until the others are made.
 */
export class AscensionCinematic {
  /** Dark, for when the scene cannot be shown. The choices work without it. */
  readonly #backdrop: GameObjects.Rectangle;
  #clash: FirstClash | null = null;

  constructor(scene: Scene, flashes: FlashLimiter) {
    this.#backdrop = scene.add
      .rectangle(640, 360, 1280, 720, COLORS.shade)
      .setDepth(DEPTH)
      .setVisible(false);
    if (!hasClashArt(scene)) return;
    this.#try(() => {
      this.#clash = new FirstClash(scene, flashes, DEPTH);
    });
  }

  /** Call every frame, with `null` when there is no Ascension. It may start anywhere and jump. */
  update(moment: CinematicMoment | null): void {
    this.#try(() => this.#clash?.update(moment));
    this.#backdrop.setVisible(moment !== null && this.#clash === null);
  }

  /** A mistake in the scene must never stop the match. */
  #try(show: () => void): void {
    try {
      show();
    } catch (error) {
      console.error('The clash cannot be shown.', error);
      this.#clash?.hide();
      this.#clash = null;
    }
  }
}
