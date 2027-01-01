import type { GameObjects, Scene } from 'phaser';
import type { Folder } from './artSets';
import { bakeStill, RANKS } from './bake';
import { isCalm } from './effects/calm';
import { standOnFeet } from './fileArt';
import type { Point } from './map';
import { FLAGS, FLOWERS, GOATS, hopper, HOPPERS, LEAP } from './villagePlan';
import { villageSheet } from './villageSheet';

const FOLDERS = [
  'village-flags',
  'leaf-ear',
  'moss-goat',
  'butterfly',
  'bird',
  'river-fish',
] as const satisfies readonly Folder[];
type Kind = (typeof FOLDERS)[number];

/** Each kind has several colours, which darken the picture. */
const FURS = [0xffffff, 0xd8c8c8, 0xe6d2b4, 0xc8b8b0];
const WINGS = [0xffffff, 0xd8ccff];
/** Seconds for one round. */
const ROUND = { flags: 2, blink: 4, meal: 12, wing: 0.4, flap: 0.57 };
/** Three birds cross the sky now and then, in seconds. */
const FLIGHT = { every: 26, first: 9, lasts: 9 };
const FLOCK: readonly Point[] = [
  { x: 0, y: 0 },
  { x: -26, y: 13 },
  { x: -32, y: -12 },
];
const FISH = { every: 11, lasts: 1.8 };
/** Above everyone in the village, and below everything on the road. */
const SKY = 0.009;

export function createLifeArt(scene: Scene): void {
  for (const folder of FOLDERS) {
    const { key, frame, scale, movements } = villageSheet(folder);
    bakeStill(scene, key, frame, scale, movements(), RANKS.later);
  }
}

/**
 * Creatures and flags that only make the village look lived in. They never react to anything, and
 * hide nothing. The calm version has no birds or fish, and everyone else stands still.
 */
export class VillageLife {
  readonly #scene: Scene;
  readonly #flags: GameObjects.Image[];
  readonly #hoppers: GameObjects.Image[];
  readonly #goats: GameObjects.Image[];
  readonly #butterflies: GameObjects.Image[];
  readonly #birds: GameObjects.Image[];
  readonly #fish: GameObjects.Image;

  constructor(scene: Scene) {
    this.#scene = scene;
    const add = (kind: Kind, tint = 0xffffff) => {
      const { key, size, pictureOf } = villageSheet(kind);
      return scene.add.image(0, 0, key, pictureOf('idle', 0)).setScale(size).setTint(tint);
    };
    this.#flags = FLAGS.map(() => add('village-flags'));
    this.#hoppers = HOPPERS.map((_, i) => add('leaf-ear', FURS[i % FURS.length]));
    this.#goats = GOATS.map(() => add('moss-goat'));
    this.#butterflies = FLOWERS.map((_, i) => add('butterfly', WINGS[i % WINGS.length]));
    this.#birds = FLOCK.map(() => add('bird'));
    this.#fish = add('river-fish');
  }

  update(): void {
    const calm = isCalm();
    const seconds = calm ? 0 : this.#scene.time.now / 1000;
    this.#flags.forEach((flag, i) => {
      const place = FLAGS[i];
      if (place) show(flag, 'village-flags', 'idle', seconds / ROUND.flags, place, place.isLeft);
    });
    this.#hoppers.forEach((picture, i) => {
      const { at, hop, isLeft } = hopper(HOPPERS[i] ?? [], calm ? 0 : seconds + i * 8.5);
      const phase = hop ?? (calm ? 0 : seconds / ROUND.blink + i * 0.3);
      show(picture, 'leaf-ear', hop === null ? 'idle' : 'hop', phase, at, isLeft);
    });
    this.#goats.forEach((picture, i) => {
      const place = GOATS[i];
      // In the calm version, they all have their heads down.
      const phase = calm ? 0.25 : seconds / ROUND.meal + i * 0.33;
      if (place) show(picture, 'moss-goat', 'idle', phase, place, place.isLeft);
    });
    this.#butterflies.forEach((picture, i) => {
      const { x, y } = FLOWERS[i] ?? LEAP;
      const time = seconds * 0.6 + i * 2;
      const at = { x: x + Math.sin(time) * 22, y: y + Math.sin(time * 1.7) * 9 };
      show(picture, 'butterfly', 'idle', calm ? 0 : seconds / ROUND.wing + i * 0.3, at);
    });
    const flown = ((seconds + FLIGHT.every - FLIGHT.first) % FLIGHT.every) / FLIGHT.lasts;
    this.#birds.forEach((picture, i) => {
      const { x, y } = FLOCK[i] ?? LEAP;
      const at = {
        x: -40 + flown * 900 + x,
        y: 470 - flown * 260 + Math.sin(flown * 6 + x) * 9 + y,
      };
      show(picture, 'bird', 'idle', seconds / ROUND.flap + i * 0.37, at);
      picture.setDepth(SKY).setVisible(!calm && flown < 1);
    });
    const jumped = (seconds % FISH.every) / FISH.lasts;
    show(this.#fish, 'river-fish', 'idle', Math.min(0.999, jumped), LEAP);
    this.#fish.setVisible(!calm && jumped < 1);
  }
}

/** Places a picture by its feet, like everyone who stands on the land. */
function show(
  picture: GameObjects.Image,
  kind: Kind,
  movement: string,
  phase: number,
  { x, y }: Point,
  isLeft = false,
): void {
  const { frame, pictureOf } = villageSheet(kind);
  picture
    .setFrame(pictureOf(movement, phase === 1 ? 0.999 : phase % 1), false, false)
    .setPosition(x, y)
    .setFlipX(isLeft)
    .setDepth(y / 100_000);
  standOnFeet(picture, frame);
}
