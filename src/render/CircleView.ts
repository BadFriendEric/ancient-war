import type { GameObjects, Scene } from 'phaser';
import {
  circleOpensAt,
  type DeepReadonly,
  type PlayerId,
  type PlayerView,
  type Rules,
  type SummonType,
  TICK_RATE,
} from '../sim';
import { RANKS } from './bake';
import {
  arrivalPoint,
  CIRCLE,
  type CircleLook,
  circleLook,
  circleStatus,
  comingText,
  danceStep,
  nextStone,
  STONE_SPOTS,
} from './circlePlan';
import { isCalm } from './effects/calm';
import { standOnFeet } from './fileArt';
import { sheetOf as gathererSheet } from './GathererView';
import { areaOf, ENEMY_CIRCLE, type Point } from './map';
import { SHAKE } from './screenShake';
import { bake, bakeStill } from './sheets';
import { SIZES } from './sizes';
import { COLORS, outlinedTextStyle } from './style';
import { summonElements, SUMMON_NAMES } from './summonInfo';
import { villageSheet } from './villageSheet';

export const CIRCLE_FOLDERS = ['ritual-ground', 'ritual-stone'] as const;

/** Above the terrain, and below everyone who stands on it. */
const GROUND_DEPTH = -0.4;
const LIGHT_DEPTH = -0.39;
/** In front of everyone on the land, and below everything on the road. */
const BEAMS_DEPTH = 0.0079;
/** On the road: below the feet of everyone, and its name above them. */
const MARK_DEPTH = 0.000_35;
const NAME_DEPTH = 0.21;
/** While you can't know who comes, and for the stones. */
const GOLD = 0xffe08a;
const ROUND_SECONDS = 1.2;
/** How long a stone shows that it just woke up, or that its light was used up. */
const STONE_SHOW = 0.9;
/** From the foot of a stone up to the middle of its light, and down to its seconds. */
const STONE_LIGHT = 32;
const STONE_TALL = 62;
const STONE_TEXT = 16;
/** The ground trembles for this long before someone arrives, in ticks. */
const TREMBLES = 22;
/** From the middle of the road down to the name of whoever comes, and to another one beside it. */
const NAME = { down: 66, more: -27, beside: 200 };
const THEIRS = '#ff9c8a';
const YOURS = '#a8d8ef';

export function createCircleArt(scene: Scene): void {
  bakeStill(scene, villageSheet('ritual-ground'), RANKS.later);
  // All of it at once: whether a stone is lit decides whom you can call.
  bake(scene, villageSheet('ritual-stone'));
}

interface Circle {
  player: PlayerId;
  at: Point;
  size: number;
  stones: GameObjects.Image[];
  /** How many were awake in the last frame. */
  awake: number | null;
  /** When each stone last changed, in seconds, and whether it woke up. */
  changes: Map<number, { at: number; woke: boolean }>;
  /** What was still to wait in the last frame, in ticks. */
  comesIn: number | null;
}

/** Both circles with their stones and lights, and where on the road someone will arrive. */
export class CircleView {
  readonly #scene: Scene;
  readonly #circles: readonly Circle[];
  readonly #light: GameObjects.Graphics;
  readonly #beams: GameObjects.Graphics;
  readonly #marks: GameObjects.Graphics;
  readonly #names: readonly [GameObjects.Text, GameObjects.Text];
  readonly #status: GameObjects.Text;
  /** The light that rises in the stone that wakes up next, and its seconds. */
  readonly #charge: GameObjects.Image;
  readonly #chargeText: GameObjects.Text;
  /** Around your circle, while a selected gatherer can join the dance. */
  readonly #destination: GameObjects.Rectangle;
  /** Somebody dances at the enemy's. Who and how many, you can't see. */
  readonly #dancer: GameObjects.Image;

  constructor(scene: Scene) {
    this.#scene = scene;
    const create = (player: PlayerId, at: Point, size: number): Circle => {
      const ground = villageSheet('ritual-ground');
      standOnFeet(
        scene.add
          .image(at.x, at.y, ground.key, ground.pictureOf('idle', 0))
          .setScale(ground.size * size)
          .setDepth(GROUND_DEPTH),
        ground.frame,
      );
      const stone = villageSheet('ritual-stone');
      const stones = STONE_SPOTS.map(({ x, y }) => {
        const picture = scene.add
          .image(at.x + x * size, at.y + y * size, stone.key, stone.pictureOf('idle', 0))
          .setScale(stone.size * size)
          .setDepth((at.y + y * size) / 100_000);
        standOnFeet(picture, stone.frame);
        return picture;
      });
      return { player, at, size, stones, awake: null, changes: new Map(), comesIn: null };
    };
    this.#circles = [create(0, CIRCLE, 1), create(1, ENEMY_CIRCLE, ENEMY_CIRCLE.size)];
    this.#light = scene.add.graphics().setDepth(LIGHT_DEPTH);
    this.#beams = scene.add.graphics().setDepth(BEAMS_DEPTH);
    this.#marks = scene.add.graphics().setDepth(MARK_DEPTH);
    const name = (color: string) =>
      scene.add
        .text(0, 0, '', outlinedTextStyle(26, color))
        .setOrigin(0.5)
        .setDepth(NAME_DEPTH)
        .setVisible(false);
    this.#names = [name(YOURS), name(THEIRS)];
    this.#status = scene.add
      .text(CIRCLE.x, CIRCLE.y + 70, '', outlinedTextStyle(24, COLORS.highlightText))
      .setOrigin(0.5)
      .setDepth(BEAMS_DEPTH);
    const stone = villageSheet('ritual-stone');
    this.#charge = scene.add.image(0, 0, stone.key, stone.pictureOf('awake', 0));
    this.#charge.setScale(stone.size);
    standOnFeet(this.#charge, stone.frame);
    this.#chargeText = scene.add
      .text(0, 0, '', outlinedTextStyle(24, COLORS.highlightText))
      .setOrigin(0.5)
      .setDepth(BEAMS_DEPTH);
    const { width, height } = areaOf('circle');
    this.#destination = scene.add
      .rectangle(CIRCLE.x, CIRCLE.y, width, height)
      .setRounded(12)
      .setStrokeStyle(4, COLORS.highlight)
      .setFillStyle(COLORS.highlight, 0.12)
      .setDepth(LIGHT_DEPTH);
    this.#dancer = scene.add.image(0, 0, gathererSheet('fire').key).setVisible(false);
  }

  /** Call every frame. `aimed` is what you are choosing dancers for. */
  update(
    view: PlayerView,
    rules: DeepReadonly<Rules>,
    aimed: SummonType | null,
    canJoin: boolean,
  ): void {
    const seconds = isCalm() ? 0 : this.#scene.time.now / 1000;
    this.#light.clear();
    this.#beams.clear();
    this.#marks.clear();
    this.#destination.setVisible(canJoin);
    const marked: Point[] = [];
    for (const circle of this.#circles) {
      const look = circleLook(view, circle.player);
      this.#showStones(circle, look, seconds);
      this.#showLight(circle, look, seconds);
      this.#tremble(circle, look.comesIn);
      const isAimed = circle.player === 0 && look.comesIn === null && aimed !== null;
      const summon = isAimed ? aimed : look.comesIn === null ? null : look.summon;
      const text = this.#names[circle.player].setVisible(false);
      const at = summon && arrivalPoint(circle.player, summon, view, rules);
      if (summon === null || at === null) continue;
      this.#showMark(at, summon, isAimed ? null : look.comesIn, rules.ritual.glowTicks, seconds);
      const isBeside = marked.some(({ x }) => Math.abs(x - at.x) < NAME.beside);
      marked.push(at);
      text
        .setText(isAimed ? SUMMON_NAMES[summon] : comingText(summon, look.comesIn ?? 0))
        .setPosition(
          Math.min(1160, Math.max(120, at.x)),
          at.y + NAME.down + (isBeside ? NAME.more : 0),
        )
        .setVisible(true);
    }
    this.#showCharge(view, rules);
    this.#status.setText(circleStatus(view));
    this.#showDancer(view.enemy.ritual.dancing, seconds);
  }

  #showStones(circle: Circle, look: CircleLook, seconds: number): void {
    const { stones } = circle;
    const { pictureOf } = villageSheet('ritual-stone');
    stones.forEach((picture, i) => {
      const awake = i < look.stones;
      const phase = (seconds / ROUND_SECONDS / 2 + i / stones.length) % 1;
      picture.setFrame(pictureOf(awake ? 'awake' : 'idle', awake ? phase : 0), false, false);
    });
    this.#showChanges(circle, look);
  }

  /** A flash on each stone that wakes up. What a summon uses up flies into the middle of the circle. */
  #showChanges(circle: Circle, { stones, summon }: CircleLook): void {
    const { at, size, awake, changes } = circle;
    const now = this.#scene.time.now / 1000;
    const before = awake ?? stones;
    for (let i = Math.min(before, stones); i < Math.max(before, stones); i++) {
      changes.set(i, { at: now, woke: stones > before });
    }
    circle.awake = stones;
    const g = this.#beams;
    for (const [i, { at: since, woke }] of changes) {
      const share = (now - since) / STONE_SHOW;
      const spot = STONE_SPOTS[i];
      if (share >= 1 || share < 0 || spot === undefined) {
        changes.delete(i);
        continue;
      }
      const [x, y] = [at.x + spot.x * size, at.y + (spot.y - STONE_LIGHT) * size];
      const [one] = colorsFor(summon);
      if (woke) {
        const wide = (30 + 80 * share) * size;
        g.fillStyle(0xffffff, 0.7 * (1 - share)).fillEllipse(x, y, 44 * size, 84 * size);
        g.lineStyle(7 * (1 - share) * size + 1, GOLD, 1 - share).strokeEllipse(x, y, wide, wide);
      } else if (isCalm()) {
        g.fillStyle(one, 0.6 * (1 - share)).fillEllipse(x, y, 44 * size, 84 * size);
      } else {
        // A short tail behind it, so that you can see where it came from.
        for (const late of [0.24, 0.16, 0.08, 0]) {
          const way = Math.max(0, share - late) ** 2;
          const px = x + (at.x - x) * way;
          const py = y + (at.y - y) * way - 90 * size * way * (1 - way);
          g.fillStyle(one, 0.5 - late).fillCircle(px, py, 17 * size * (1 - 2 * late));
          g.fillStyle(0xffffff, 0.95 - 2 * late).fillCircle(px, py, 8 * size * (1 - 2 * late));
        }
      }
    }
  }

  /** Light rises in the next stone. Once the circle is open, you also see how many seconds it takes. */
  #showCharge(view: PlayerView, rules: DeepReadonly<Rules>): void {
    const next = nextStone(view, rules);
    const spot = next && STONE_SPOTS[next.stone];
    const isShown = next !== null && spot !== null && spot !== undefined;
    this.#charge.setVisible(isShown);
    this.#chargeText.setVisible(isShown && view.clock >= circleOpensAt(rules));
    if (!isShown) return;
    const [x, y] = [CIRCLE.x + spot.x, CIRCLE.y + spot.y];
    // From its foot upwards.
    const { realWidth: width, realHeight: height } = this.#charge.frame;
    const top = height * this.#charge.originY - (STONE_TALL * next.share) / this.#charge.scaleY;
    this.#charge
      .setPosition(x, y)
      .setDepth((y + 0.5) / 100_000)
      .setCrop(0, top, width, height - top);
    this.#chargeText
      .setText(String(Math.ceil(next.ticks / TICK_RATE)))
      .setPosition(x, y + STONE_TEXT);
  }

  /** Grows while they dance, without a bar. Once someone is on the way, light stands on every stone. */
  #showLight({ at, size }: Circle, { light, summon, comesIn }: CircleLook, seconds: number): void {
    if (light === 0) return;
    const [one, other] = colorsFor(summon);
    const comes = comesIn !== null;
    const beat = 0.5 + 0.5 * Math.sin(seconds * (comes ? 9 : 4));
    const wide = 236 * size * light;
    this.#light
      .fillStyle(one, (0.26 + 0.12 * beat) * (0.5 + light))
      .fillEllipse(at.x, at.y, wide * 1.1, wide * 0.5)
      .fillStyle(other, (0.34 + 0.14 * beat) * (0.5 + light))
      .fillEllipse(at.x, at.y, wide * 0.66, wide * 0.3)
      .lineStyle((comes ? 7 : 4) * Math.max(0.5, size), other, 0.9)
      .strokeEllipse(at.x, at.y, wide * (0.94 + 0.05 * beat), wide * (0.43 + 0.02 * beat));
    // Sparks that circle with the dancers and rise higher and higher.
    const sparks = isCalm() ? 0 : 14;
    for (let i = 0; i < sparks; i++) {
      const turn = (i / sparks + seconds / 5) * Math.PI * 2;
      const up = (seconds * 0.6 + i * 0.37) % 1;
      const x = at.x + Math.cos(turn) * 78 * size * (1 - 0.3 * up);
      const y = at.y + Math.sin(turn) * 34 * size - up * (40 + 80 * light) * size;
      this.#beams
        .fillStyle(i % 2 === 0 ? one : other, (1 - up) * 0.95)
        .fillCircle(x, y, (3 + 3 * light) * Math.max(0.6, size) * (1 - 0.5 * up));
    }
    if (!comes) return;
    STONE_SPOTS.forEach((spot, i) => {
      const [x, y] = [at.x + spot.x * size, at.y + spot.y * size - 26 * size];
      const tall = (74 + 22 * Math.sin(seconds * 9 + i)) * size;
      const color = i % 2 === 0 ? one : other;
      this.#beams.fillStyle(color, 0.45).fillRect(x - 15 * size, y - tall, 30 * size, tall);
      this.#beams
        .fillStyle(color, 0.9)
        .fillRect(x - 7 * size, y - tall * 0.9, 14 * size, tall * 0.9);
      this.#beams
        .fillStyle(0xffffff, 0.8)
        .fillRect(x - 2 * size, y - tall * 0.8, 4 * size, tall * 0.8);
    });
  }

  /** Rings that close in on the place, faster and brighter until somebody stands there. */
  #showMark(
    { x, y }: Point,
    summon: SummonType,
    comesIn: number | null,
    glowTicks: number,
    seconds: number,
  ): void {
    const [one, other] = colorsFor(summon);
    const near = comesIn === null ? 0 : 1 - Math.min(1, comesIn / Math.max(1, glowTicks));
    const g = this.#marks;
    const feet = y + 14;
    g.fillStyle(one, 0.25 + 0.3 * near).fillEllipse(x, feet, 150, 60);
    g.fillStyle(other, 0.3 + 0.35 * near).fillEllipse(x, feet, 90 * (0.6 + 0.5 * near), 36);
    for (const i of [0, 1, 2]) {
      const close = isCalm() ? i / 3 : (seconds * (0.5 + 1.1 * near) + i / 3) % 1;
      const wide = 230 - 150 * close;
      g.lineStyle(3 + 4 * near, i % 2 === 0 ? one : other, 0.35 + 0.65 * close);
      g.strokeEllipse(x, feet, wide, wide * 0.4);
    }
  }

  #tremble(circle: Circle, comesIn: number | null): void {
    const before = circle.comesIn;
    circle.comesIn = comesIn;
    if (comesIn === null || before === null || isCalm()) return;
    if (before > TREMBLES && comesIn <= TREMBLES) {
      this.#scene.cameras.main.shake(TREMBLES * 50, 0.0026 * SHAKE, true);
    }
  }

  #showDancer(dances: boolean, seconds: number): void {
    this.#dancer.setVisible(dances);
    if (!dances) return;
    const { size } = ENEMY_CIRCLE;
    const sheet = gathererSheet('fire');
    const step = danceStep(0, seconds, isCalm());
    const y = ENEMY_CIRCLE.y + step.y * size;
    this.#dancer
      .setTexture(sheet.key, sheet.pictureOf(step.raises ? 'wave' : 'walk', seconds % 1))
      .setPosition(ENEMY_CIRCLE.x + step.x * size, y - step.up * size)
      .setScale(sheet.size * SIZES.gatherer * size * 1.25)
      .setFlipX(step.facingLeft)
      .setDepth(y / 100_000);
    standOnFeet(this.#dancer, sheet.frame);
  }
}

function colorsFor(summon: SummonType | null): readonly [number, number] {
  if (summon === null) return [GOLD, GOLD];
  const [one, other] = summonElements(summon);
  return [COLORS[one], COLORS[other]];
}
