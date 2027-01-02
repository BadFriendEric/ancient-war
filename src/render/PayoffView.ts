import type { GameObjects, Scene } from 'phaser';
import {
  type ChampionForm,
  type DeepReadonly,
  LANE_LENGTH,
  PLOT_PLACES,
  type PlayerId,
  type PlayerView,
  type Rules,
  type SummonType,
  TICK_MS,
} from '../sim';
import { EMERGES } from './championShape';
import { type Payoff, type PayoffMemory, payoffs, rememberPayoffs } from './payoffs';
import { isCalm } from './effects/calm';
import type { FlashLimiter } from './effects/FlashLimiter';
import { FORM_NAMES, RELIC_NAMES } from './formPlan';
import { type FormMoment, FormView } from './FormView';
import { hutFoot } from './HutView';
import { BEAST_NAMES } from './hutInfo';
import { type Point, roadPosition } from './map';
import { SHAKE } from './screenShake';
import { StormView } from './StormView';
import { COLORS, outlinedTextStyle, PLAYER_COLORS } from './style';
import { SUMMON_NAMES } from './summonInfo';

/** Above the units, and below the texts that rise. */
const DEPTH = 0.23;
/** Above everything on the land, and below the buttons. */
const NAME_DEPTH = 0.3;
const NAME_Y = 205;
const NAME_MS = 2_000;
const ROAR_MS = 1_300;
const BREATH_MS = 1_100;
const BLOW_MS = 900;
const LAND_MS = 650;
const SUMMON_MS = 1_300;
const FLASH_MS = 350;
/** The picture stands still for this long, and the shaking can still be seen. */
const FREEZE_MS = 250;
/** The same for a single huge blow. Too short to notice, but it makes the blow feel heavy. */
const STOP_MS = 50;
/** Never more often than this, or the match would stutter. */
const FREEZE_EVERY_MS = 2_500;
const STOP_EVERY_MS = 1_500;
/** The jaws of the largest beast: above the road in pixels, and ahead of it in lane units. */
/** About how far the enemy's front line is ahead of whoever arrives, in lane units. */
const ICE_BEFORE = 8_000;
const JAWS = { up: 108, ahead: 3_500 };
const FLASH = 0xffe2b0;
const SUMMON_FLASHES: Record<SummonType, number> = {
  frostSpirit: 0xd6f4ff,
  sandWorm: 0xffd596,
  groveGiant: 0xdcf7a4,
};
/** How long the screen shakes, and how much. */
const SUMMON_SHAKES: Record<SummonType, readonly [ms: number, strength: number]> = {
  frostSpirit: [450, 0.007],
  sandWorm: [800, 0.016],
  groveGiant: [900, 0.012],
};
const FORM_FLASHES: Record<ChampionForm, number> = {
  tideShaman: 0xd6f4ff,
  magmaGolem: 0xffc98a,
  mammothRider: 0xe6f5b8,
  thunderbird: 0xe2dcff,
};
/** The name of a relic is smaller, because the large moment is still to come. */
const RELIC_SIZE = 0.62;
/** Names of forms are below the line of the front, so that they never hide who has just changed. */
const FORM_NAME_Y = 378;
/** How long, and how strong. */
const POWER_SHAKES = {
  wave: [600, 0.005],
  breaks: [450, 0.01],
  charge: [550, 0.009],
  dive: [260, 0.007],
} as const;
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
  readonly #storms: StormView;
  readonly #forms: FormView;
  #nameSize = 1;
  #memory: PayoffMemory | null = null;
  #shows: Show[] = [];
  #nameAge = NAME_MS;
  #flashAge = FLASH_MS;
  #frozen = 0;
  #sinceFreeze = FREEZE_EVERY_MS;
  #sinceStop = STOP_EVERY_MS;

  constructor(scene: Scene, flashes: FlashLimiter) {
    this.#scene = scene;
    this.#flashes = flashes;
    this.#storms = new StormView(scene, flashes);
    this.#forms = new FormView(scene);
    this.#graphics = scene.add.graphics({ lineJoin: 'round' }).setDepth(DEPTH);
    this.#flash = scene.add.rectangle(640, 360, 1280, 720, FLASH).setDepth(DEPTH).setVisible(false);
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
  recordTick(view: PlayerView, rules: DeepReadonly<Rules>): void {
    const memory = this.#memory;
    this.#memory = rememberPayoffs(view);
    if (memory === null) return;
    for (const moment of payoffs(memory, view)) this.#begin(moment, rules);
  }

  /** Call right after a huge blow was drawn. */
  stop(): void {
    if (isCalm() || this.#sinceFreeze < FREEZE_EVERY_MS || this.#sinceStop < STOP_EVERY_MS) return;
    this.#frozen = Math.max(this.#frozen, STOP_MS);
    this.#sinceStop = 0;
  }

  /**
   * Call once a frame, with real milliseconds. While this is `true`, leave the picture as it is. The
   * match goes on, and the picture catches up afterwards.
   */
  isFrozen(delta: number): boolean {
    this.#sinceFreeze += delta;
    this.#sinceStop += delta;
    this.#frozen = Math.max(0, this.#frozen - delta);
    return this.#frozen > 0;
  }

  /** `spots` is where everyone stands now. `elapsed` is play time since the last frame, in milliseconds. */
  update(
    view: PlayerView,
    rules: DeepReadonly<Rules>,
    spots: readonly [ReadonlyMap<number, Point>, ReadonlyMap<number, Point>],
    elapsed: number,
  ): void {
    const g = this.#graphics.clear();
    this.#shows = this.#shows.filter((show) => (show.age += elapsed) < show.ms);
    for (const show of this.#shows) {
      if (show.moment.kind === 'hatch') drawRoar(g, show, show.moment.player);
      else if (show.moment.kind === 'breath') {
        drawBreath(g, show, show.moment, rules.huts.beastNest.breathReach);
      } else if (show.moment.kind === 'land') {
        drawLanding(g, show, show.moment, rules.huts.skySling.landReach);
      } else if (show.moment.kind === 'blow') {
        drawBlow(g, show, show.moment, rules.huts.sleepingGiant.reach ?? 0);
      } else if (show.moment.kind === 'summon') {
        drawSummon(g, show, show.moment, rules);
      }
    }
    this.#storms.update(elapsed);
    this.#forms.update(view, rules, spots, elapsed);
    this.#nameAge += elapsed;
    const t = Math.min(1, this.#nameAge / NAME_MS);
    const alpha = Math.min(1, t * 12, (1 - t) * 4);
    const landing = isCalm() ? 0 : Math.max(0, 1 - t * 10);
    this.#name
      .setVisible(t < 1)
      .setAlpha(alpha)
      .setScale((1 + landing) * this.#nameSize);
    this.#whose.setVisible(t < 1).setAlpha(alpha);
    this.#flashAge += elapsed;
    const left = Math.max(0, 1 - this.#flashAge / FLASH_MS);
    this.#flash.setVisible(left > 0).setAlpha(0.4 * left);
  }

  #begin(moment: Payoff, rules: DeepReadonly<Rules>): void {
    const { player } = moment;
    if (moment.kind === 'strike') {
      this.#storms.strike(player, moment.at, moment.isGiant);
      return;
    }
    if (moment.kind === 'storm') {
      const { x, y } = hutFoot(player, moment.slot);
      const ms = rules.huts.thunderhead.crossTicks * TICK_MS;
      this.#storms.begin(player, { x, y: y - 90 }, ms, moment.infusion);
      this.#shake(900, 0.006);
      this.#freeze();
      this.#announce(
        'Thunderstorm',
        player,
        'Your storm breaks loose',
        'The enemy’s storm breaks loose',
      );
      return;
    }
    if (moment.kind === 'breath') {
      this.#shows.push({ moment, from: roadPosition(player, moment.at), age: 0, ms: BREATH_MS });
      this.#shake(300, 0.005);
      return;
    }
    if (moment.kind === 'land') {
      this.#shows.push({ moment, from: roadPosition(player, moment.at), age: 0, ms: LAND_MS });
      this.#shake(moment.heavy ? 260 : 160, moment.heavy ? 0.006 : 0.003);
      return;
    }
    if (moment.kind === 'wake') {
      this.#shake(1_200, 0.004);
      this.#announce('The giant wakes', player, 'Your hill stirs', 'The enemy’s hill stirs');
      return;
    }
    if (moment.kind === 'blow') {
      this.#shows.push({ moment, from: hutFoot(player, moment.slot), age: 0, ms: BLOW_MS });
      this.#shake(450, 0.014);
      this.#freeze();
      return;
    }
    if (moment.kind === 'summon') {
      const { summon, at } = moment;
      this.#shows.push({ moment, from: roadPosition(player, at), age: 0, ms: SUMMON_MS });
      const [ms, strength] = SUMMON_SHAKES[summon];
      this.#shake(ms, strength);
      this.#freeze();
      if (this.#flashes.allow(this.#scene.time.now, isCalm())) {
        this.#flashAge = 0;
        this.#flash.setFillStyle(SUMMON_FLASHES[summon]);
      }
      const name = SUMMON_NAMES[summon];
      this.#announce(name, player, 'Your dance is answered', 'The enemy’s dance is answered');
      return;
    }
    if (moment.kind !== 'hatch') {
      this.#beginForm(moment, rules);
      return;
    }
    const { slot, size } = moment;
    const from = slot === null ? roadPosition(player, 0) : hutFoot(player, slot);
    this.#shows.push({ moment, from, age: 0, ms: ROAR_MS });
    this.#shake(500 + size * 200, 0.006 + size * 0.003);
    this.#freeze();
    if (this.#flashes.allow(this.#scene.time.now, isCalm())) {
      this.#flashAge = 0;
      this.#flash.setFillStyle(FLASH);
    }
    const name = BEAST_NAMES[size - 1] ?? '';
    this.#announce(name, player, 'Your egg hatches', 'The enemy’s egg hatches');
  }

  #beginForm(moment: FormMoment, rules: DeepReadonly<Rules>): void {
    this.#forms.begin(moment, rules);
    const { kind, player } = moment;
    if (kind === 'relic') {
      const name = RELIC_NAMES[moment.form];
      this.#announce(
        name,
        player,
        'Your champion takes up',
        'The enemy’s champion takes up',
        RELIC_SIZE,
        FORM_NAME_Y,
      );
    } else if (kind === 'transform') {
      // The ground trembles while it gathers its power.
      this.#shake((rules.forms.transformTicks - EMERGES) * TICK_MS, 0.0035);
    } else if (kind === 'formed') {
      if (moment.id !== null) {
        this.#shake(800, 0.014);
        this.#freeze();
        if (this.#flashes.allow(this.#scene.time.now, isCalm())) {
          this.#flashAge = 0;
          this.#flash.setFillStyle(FORM_FLASHES[moment.form]);
        }
      }
      const does = moment.id === null ? 'will return as' : 'becomes';
      const name = FORM_NAMES[moment.form];
      this.#announce(
        name,
        player,
        `Your champion ${does}`,
        `The enemy’s champion ${does}`,
        1,
        FORM_NAME_Y,
      );
    } else {
      const [ms, strength] = POWER_SHAKES[kind];
      this.#shake(ms, strength);
    }
  }

  /** A large name, and above it whose it is: yours, or the enemy's. */
  #announce(
    name: string,
    player: PlayerId,
    yours: string,
    theirs: string,
    size = 1,
    y = NAME_Y,
  ): void {
    this.#nameSize = size;
    this.#name.setY(y);
    this.#whose.setY(y - 24 - 38 * size);
    this.#name.setText(name.toUpperCase());
    this.#whose
      .setText(player === 0 ? yours : theirs)
      .setColor(player === 0 ? '#a8d8ef' : '#ff9c8a');
    this.#nameAge = 0;
  }

  #shake(ms: number, strength: number): void {
    if (!isCalm()) this.#scene.cameras.main.shake(ms, strength * SHAKE, true);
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

/** Ice that runs along the road, earth that flies apart, or leaves and light around a giant. */
function drawSummon(
  g: GameObjects.Graphics,
  { from: { x, y }, age, ms }: Show,
  { player, summon, at }: Extract<Payoff, { kind: 'summon' }>,
  { ritual }: DeepReadonly<Rules>,
): void {
  const t = age / ms;
  const calm = isCalm();
  const color = SUMMON_FLASHES[summon];
  for (const delay of calm ? [0] : [0, 0.1, 0.22]) {
    const wave = (t - delay) / (1 - delay);
    if (wave <= 0) continue;
    const wide = (summon === 'frostSpirit' ? 900 : 620) * Math.sqrt(wave);
    g.lineStyle(26 * (1 - wave) + 2, color, 1 - wave).strokeEllipse(x, y + 10, wide, wide * 0.4);
  }
  if (summon === 'frostSpirit') {
    // Ice shoots up, one spike after the other, as far as it freezes.
    const reach = ritual.behind + ritual.frostReach + ICE_BEFORE;
    const spikes = 22;
    for (let i = 0; i < spikes; i++) {
      const share = i / (spikes - 1);
      const local = calm ? 1 : Math.min(1, Math.max(0, t * 4.5 - share * 1.6) * 2);
      if (local === 0) continue;
      const place = Math.min(LANE_LENGTH, at + reach * share);
      const foot = roadPosition(player, place, ((i * 47) % 110) - 55);
      const tall = (36 + ((i * 29) % 40)) * local;
      const alpha = Math.min(1, (1 - t) * 3);
      g.fillStyle(0x6db9ea, alpha);
      g.fillTriangle(foot.x - 13, foot.y + 14, foot.x + 13, foot.y + 14, foot.x + 5, foot.y - tall);
      g.fillStyle(0xeafaff, alpha);
      g.fillTriangle(foot.x - 13, foot.y + 14, foot.x, foot.y + 14, foot.x + 5, foot.y - tall);
    }
    return;
  }
  if (calm) return;
  const isWorm = summon === 'sandWorm';
  const pieces = isWorm ? 26 : 20;
  for (let i = 0; i < pieces; i++) {
    const side = ((i * 0.618) % 1) * 2 - 1;
    const far = side * (isWorm ? 300 : 210) * Math.sqrt(t);
    const high = (isWorm ? 230 : 150) + ((i * 53) % 130);
    const size = (isWorm ? 9 : 7) + ((i * 13) % 10);
    const px = x + far;
    const py = y + 10 + ((i * 31) % 40) - 20 - 4 * high * t * (1 - t);
    const alpha = Math.min(1, (1 - t) * 3);
    if (isWorm) {
      g.fillStyle([0xeab05c, 0x9a6230, 0x6b4a2c][i % 3] ?? color, alpha);
      g.fillTriangle(px - size, py + size, px + size, py + size * 0.6, px, py - size);
    } else {
      const turn = Math.sin(t * 14 + i) * size;
      g.fillStyle([0xb9e06a, 0x86b548, 0x8fe0ff][i % 3] ?? color, alpha);
      g.fillTriangle(px - size, py, px + size, py + turn * 0.3, px + turn, py - size);
    }
  }
}

/** The ground breaks open along the giant's whole stretch of road, and stones fly up. */
function drawBlow(
  g: GameObjects.Graphics,
  { from, age, ms }: Show,
  { player, slot }: Extract<Payoff, { kind: 'blow' }>,
  reach: number,
): void {
  const t = age / ms;
  const at = PLOT_PLACES[slot] ?? 0;
  const middle = roadPosition(player, at);
  for (const delay of isCalm() ? [0] : [0, 0.12, 0.24]) {
    const wave = (t - delay) / (1 - delay);
    if (wave <= 0) continue;
    const wide = 420 * Math.sqrt(wave);
    g.lineStyle(30 * (1 - wave) + 2, 0xe6cfa0, 1 - wave);
    g.strokeEllipse((from.x + middle.x) / 2, (from.y + middle.y) / 2, wide, wide * 0.5);
  }
  const spread = Math.min(1, t * 5);
  const stones = 15;
  for (let i = 0; i < stones; i++) {
    const side = (i / (stones - 1)) * 2 - 1;
    if (Math.abs(side) > spread) continue;
    const across = ((i * 37) % 50) - 25;
    const { x, y } = roadPosition(player, Math.max(0, at + reach * side), across);
    // Each rises and falls once. In the calm version, only the cracks show.
    const local = Math.min(1, Math.max(0, t - Math.abs(side) * 0.2) * 1.5);
    const up = isCalm() ? 0 : 4 * (60 + ((i * 23) % 50)) * local * (1 - local);
    const size = 9 + ((i * 13) % 9);
    g.lineStyle(7, 0x3a2c1c, 0.8 * (1 - t)).lineBetween(x - 20, y + 10, x + 18, y + 4);
    if (isCalm()) continue;
    g.fillStyle(i % 3 === 0 ? 0x8fbf4a : 0x6d6a5c, Math.min(1, (1 - t) * 3));
    g.fillTriangle(x - size, y - up + size, x + size, y - up + size * 0.6, x, y - up - size);
  }
}

/** A gust of dust that reaches as far as the blow does, and streaks where they came down. */
function drawLanding(
  g: GameObjects.Graphics,
  { from: { x, y }, age, ms }: Show,
  { player, at, heavy }: Extract<Payoff, { kind: 'land' }>,
  reach: number,
): void {
  const t = age / ms;
  const edge = roadPosition(player, Math.min(LANE_LENGTH, at + reach));
  const wide = 2 * Math.abs(edge.x - x) * Math.sqrt(t);
  const color = heavy ? 0xe6cfa0 : COLORS.air;
  g.fillStyle(color, 0.35 * (1 - t)).fillEllipse(x, y + 10, wide, wide * 0.42);
  g.lineStyle((heavy ? 20 : 13) * (1 - t) + 2, color, 1 - t);
  g.strokeEllipse(x, y + 10, wide, wide * 0.42);
  if (isCalm() || t > 0.5) return;
  const back = player === 0 ? -1 : 1;
  for (const i of [-1, 0, 1]) {
    g.lineStyle(7, 0xffffff, 0.8 * (1 - 2 * t));
    g.lineBetween(x + back * 150 + i * 24, y - 150 - i * 14, x + back * 30 + i * 18, y - 30);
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
