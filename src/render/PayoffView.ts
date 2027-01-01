import type { GameObjects, Scene } from 'phaser';
import { type DeepReadonly, type PlayerId, type PlayerView, type Rules } from '../sim';
import { type Payoff, type PayoffMemory, payoffs, rememberPayoffs } from './payoffs';
import { isCalm } from './effects/calm';
import type { FlashLimiter } from './effects/FlashLimiter';
import { hutFoot } from './HutView';
import { BEAST_NAMES } from './hutInfo';
import { type Point, roadPosition } from './map';
import { COLORS, outlinedTextStyle, PLAYER_COLORS } from './style';

/** Above the units, and below the texts that rise. */
const DEPTH = 0.23;
/** Above everything on the land, and below the buttons. */
const NAME_DEPTH = 0.3;
const NAME_Y = 205;
const NAME_MS = 2_000;
const ROAR_MS = 1_300;
const BREATH_MS = 1_100;
const FLASH_MS = 350;
/** The picture stands still for this long, and the shaking can still be seen. */
const FREEZE_MS = 250;
/** Never more often than this, or the match would stutter. */
const FREEZE_EVERY_MS = 3_000;
/** The jaws of the largest beast: above the road in pixels, and ahead of it in lane units. */
const JAWS = { up: 108, ahead: 3_500 };
/** From white heat at the jaws to smoke at the far end. */
const FIRE = [0xfff0b0, 0xffc04a, 0xff7a2f, 0xd8431f] as const;

interface Show {
  moment: Payoff;
  from: Point;
  age: number;
  ms: number;
}

/**
 * The moments when a building that builds up goes off: shaking, a short stop of the picture, a
 * large name, and stand-ins for what comes out. The match itself never stops.
 */
export class PayoffView {
  readonly #scene: Scene;
  readonly #flashes: FlashLimiter;
  readonly #graphics: GameObjects.Graphics;
  readonly #flash: GameObjects.Rectangle;
  readonly #name: GameObjects.Text;
  readonly #whose: GameObjects.Text;
  #memory: PayoffMemory | null = null;
  #shows: Show[] = [];
  #nameAge = NAME_MS;
  #flashAge = FLASH_MS;
  #frozen = 0;
  #sinceFreeze = FREEZE_EVERY_MS;

  constructor(scene: Scene, flashes: FlashLimiter) {
    this.#scene = scene;
    this.#flashes = flashes;
    this.#graphics = scene.add.graphics({ lineJoin: 'round' }).setDepth(DEPTH);
    this.#flash = scene.add
      .rectangle(640, 360, 1280, 720, 0xffe2b0)
      .setDepth(DEPTH)
      .setVisible(false);
    this.#name = scene.add
      .text(640, NAME_Y, '', {
        ...outlinedTextStyle(84, COLORS.highlightText),
        strokeThickness: 12,
      })
      .setOrigin(0.5)
      .setDepth(NAME_DEPTH)
      .setVisible(false);
    this.#whose = scene.add
      .text(640, NAME_Y - 62, '', outlinedTextStyle(32))
      .setOrigin(0.5)
      .setDepth(NAME_DEPTH)
      .setVisible(false);
  }

  /** Call after every tick. */
  recordTick(view: PlayerView): void {
    const memory = this.#memory;
    this.#memory = rememberPayoffs(view);
    if (memory === null) return;
    for (const moment of payoffs(memory, view)) this.#begin(moment);
  }

  /**
   * Call once a frame, with real milliseconds. While this is `true`, leave the picture as it is. The
   * match goes on, and the picture catches up afterwards.
   */
  isFrozen(delta: number): boolean {
    this.#sinceFreeze += delta;
    this.#frozen = Math.max(0, this.#frozen - delta);
    return this.#frozen > 0;
  }

  /** `elapsed` is play time since the last frame, in milliseconds. */
  update(rules: DeepReadonly<Rules>, elapsed: number): void {
    const g = this.#graphics.clear();
    this.#shows = this.#shows.filter((show) => (show.age += elapsed) < show.ms);
    for (const show of this.#shows) {
      if (show.moment.kind === 'hatch') drawRoar(g, show, show.moment.player);
      else drawBreath(g, show, show.moment, rules.huts.beastNest.breathReach);
    }
    this.#nameAge += elapsed;
    const t = Math.min(1, this.#nameAge / NAME_MS);
    const alpha = Math.min(1, t * 12, (1 - t) * 4);
    const landing = isCalm() ? 0 : Math.max(0, 1 - t * 10);
    this.#name
      .setVisible(t < 1)
      .setAlpha(alpha)
      .setScale(1 + landing);
    this.#whose.setVisible(t < 1).setAlpha(alpha);
    this.#flashAge += elapsed;
    const left = Math.max(0, 1 - this.#flashAge / FLASH_MS);
    this.#flash.setVisible(left > 0).setAlpha(0.4 * left);
  }

  #begin(moment: Payoff): void {
    const { player } = moment;
    if (moment.kind === 'breath') {
      this.#shows.push({ moment, from: roadPosition(player, moment.at), age: 0, ms: BREATH_MS });
      this.#shake(300, 0.005);
      return;
    }
    const { slot, size } = moment;
    const from = slot === null ? roadPosition(player, 0) : hutFoot(player, slot);
    this.#shows.push({ moment, from, age: 0, ms: ROAR_MS });
    this.#shake(500 + size * 200, 0.006 + size * 0.003);
    this.#freeze();
    if (this.#flashes.allow(this.#scene.time.now, isCalm())) this.#flashAge = 0;
    this.#announce(BEAST_NAMES[size - 1] ?? '', player);
  }

  #announce(name: string, player: PlayerId): void {
    this.#name.setText(name.toUpperCase());
    this.#whose
      .setText(player === 0 ? 'Your egg hatches' : 'The enemy’s egg hatches')
      .setColor(player === 0 ? '#a8d8ef' : '#ff9c8a');
    this.#nameAge = 0;
  }

  #shake(ms: number, strength: number): void {
    if (!isCalm()) this.#scene.cameras.main.shake(ms, strength, true);
  }

  #freeze(): void {
    if (isCalm() || this.#sinceFreeze < FREEZE_EVERY_MS) return;
    this.#frozen = FREEZE_MS;
    this.#sinceFreeze = 0;
  }
}

/** Rings that spread over the whole valley. The calm version shows only one. */
function drawRoar(g: GameObjects.Graphics, { from, age, ms }: Show, player: PlayerId): void {
  const rings = isCalm() ? 1 : 4;
  for (let i = 0; i < rings; i++) {
    const t = age / ms - i * 0.13;
    if (t <= 0 || t >= 1) continue;
    const wide = 1_500 * Math.sqrt(t);
    g.lineStyle(26 * (1 - t) + 2, i % 2 === 0 ? 0xffc04a : PLAYER_COLORS[player], 0.9 * (1 - t));
    g.strokeEllipse(from.x, from.y - 30, wide, wide * 0.55);
  }
}

/** A stream of fire along the road, which always follows its bends. */
function drawBreath(
  g: GameObjects.Graphics,
  { age, ms }: Show,
  { player, at }: Extract<Payoff, { kind: 'breath' }>,
  reach: number,
): void {
  const t = age / ms;
  const puffs = 26;
  const reached = Math.min(1, t * 3.5);
  const fade = Math.min(1, (1 - t) * 2.5);
  for (let i = puffs - 1; i >= 0; i--) {
    const share = i / (puffs - 1);
    if (share > reached) continue;
    const { x, y } = roadPosition(player, at + JAWS.ahead + reach * share);
    const wave = isCalm() ? 0 : Math.sin(age / 45 + i * 1.7) * 10 * share;
    const size = 16 + 54 * share;
    const color = FIRE[Math.min(FIRE.length - 1, Math.floor(share * FIRE.length))] ?? COLORS.fire;
    // From the jaws down to the ground.
    const up = JAWS.up * (1 - share) ** 1.5;
    g.fillStyle(color, fade * (0.85 - 0.35 * share)).fillCircle(x, y - up + wave, size);
  }
}
