import { type GameObjects, type Scene, TintModes } from 'phaser';
import { ELEMENTS, type ElementType } from '../sim';
import { addPiece, type Piece, piecesIn } from './bake';
import { drawBudHalo, drawBudSpark, drawPetal, type FruitElement } from './drawings/fine/buds';
import { isCalm } from './effects/calm';
import { standOnFeet } from './fileArt';
import { type Point, TREE } from './map';
import { COLORS } from './style';
import { prepareBough, TREE_SCALE } from './treePicture';
import {
  type Bud,
  budFolder,
  budPlace,
  climb,
  fruitPlace,
  type Grown,
  PLANTING,
  seedPlace,
  STORM_PLACE,
  STORM_WAYS,
} from './treePlan';
import { bake } from './sheets';
import { villageSheet } from './villageSheet';

const LIGHTS = 'bud-lights';
/** Scales of a bud: open in the crown, glowing because you can choose it, and while it opens. */
const SIZE = { blossom: 0.44, offered: 1.25, opening: 1.3, fruit: 0.86 };
/** In front of the tree, above the units while you choose, and in front of everyone in the village. */
const DEPTH = { blossom: 0.006_02, offer: 0.5, show: 0.0095, ring: 0.0094 };
/** A great bud that closes for good. */
const CLOSED = { bud: 0x77747f, petal: 0x8d8a96 };
/** The key of the storm blossom among the buds that were planted. */
const STORM = 'storm';
/** Half of a comfortable tap target. */
const REACH = 44;
const TAU = Math.PI * 2;
/** Around the roots while the tree grows, and around a ripe fruit. */
const RING = { wide: 66, high: 21, down: 22, fruit: 38 };
const GROWS = { back: 0x5d5a68, main: 0xc3a8f0, light: 0xf0e4ff };

export interface Fruit {
  element: FruitElement;
  /** How ripe it is, from 0 to 1. */
  ripe: number;
  /** The share of time left before a ripe one is used by itself. */
  left: number;
}

/** Everything that changes on your tree. */
export interface TreeState {
  /** All open buds, in the order in which they were planted. */
  open: readonly Bud[];
  /** Whether a storm seed was planted. */
  storm: boolean;
  /** The one or two that the player can choose now. */
  offered: readonly Bud[];
  /** How far the tree is from taking the next seed, from 0 to 1. Null if it can take one now. */
  growing: number | null;
  fruit: readonly Fruit[];
}

type Light = 'halo' | 'spark' | 'petal';
const pieceOf = (element: ElementType, light: Light): Piece => {
  const reach = { halo: 71, spark: 16, petal: 15 }[light];
  const paint = { halo: drawBudHalo, spark: drawBudSpark, petal: drawPetal }[light];
  return {
    name: `${element}-${light}`,
    extent: { left: reach, up: reach, right: reach, down: reach },
    scale: light === 'halo' ? 1 : 2,
    paint: (g) => {
      paint(g, element);
    },
  };
};

/** Air has none. */
export const FRUIT_FOLDERS = ['fire-fruit', 'water-fruit', 'earth-fruit'] as const;

const EVERY_LIGHT: readonly Light[] = ['halo', 'spark', 'petal'];
export const budLightSheet = piecesIn(
  LIGHTS,
  ELEMENTS.flatMap((element) => EVERY_LIGHT.map((light) => pieceOf(element, light))),
);

export function createBudLights(scene: Scene): void {
  bake(scene, budLightSheet);
}

const screen = ([x, y]: readonly [number, number]): Point => ({
  x: TREE.x + x * TREE_SCALE,
  y: TREE.y + y * TREE_SCALE,
});
const part = (time: number, from: number, to: number) =>
  Math.min(1, Math.max(0, (time - from) / (to - from)));
const ease = (share: number) => share * share * (3 - 2 * share);

/**
 * The buds, blossoms and fruit of your tree. Tell it what there is in every frame: whoever is new
 * among the open buds gets planted, with the light of the seed climbing up to it. Only you see them,
 * because the enemy may not know what you chose.
 */
export class TreeBuds {
  readonly #scene: Scene;
  readonly #buds = new Map<string, GameObjects.Image>();
  readonly #fruit = new Map<FruitElement, GameObjects.Image>();
  readonly #lights: GameObjects.Image[] = [];
  #lit = 0;
  /** Play time since each new bud was planted, in seconds. */
  readonly #planted = new Map<string, number>();
  readonly #known = new Set<string>();
  /** Fruit that was just used, with the seconds since then. */
  readonly #used = new Map<FruitElement, number>();
  #hanging = new Set<FruitElement>();
  readonly #ring: GameObjects.Graphics;
  readonly #rings: GameObjects.Graphics;
  #state: TreeState | null = null;
  #seconds = 0;

  constructor(scene: Scene) {
    this.#scene = scene;
    this.#ring = scene.add.graphics().setDepth(DEPTH.ring);
    this.#rings = scene.add.graphics().setDepth(DEPTH.show);
  }

  /** How far each bough has grown on the screen. A new bud only counts once its light arrives. */
  get grown(): Grown {
    const grown = { fire: 0, water: 0, earth: 0, air: 0 };
    for (const bud of this.#state?.open ?? []) {
      const since = this.#planted.get(budFolder(bud));
      if (since === undefined || since >= PLANTING.climbs) grown[bud.element] += 1;
    }
    return grown;
  }

  /** The bud that wakes now, and how much of the way its light has come. Null once it opens. */
  get waking(): { element: ElementType; share: number } | null {
    for (const bud of this.#state?.open ?? []) {
      const since = this.#planted.get(budFolder(bud));
      if (since !== undefined && since < PLANTING.climbs)
        return { element: bud.element, share: Math.max(0, since / PLANTING.climbs) };
    }
    return null;
  }

  /** The offered bud that a tap is meant for. */
  tapped(tap: Point): Bud | null {
    return (
      this.#state?.offered.find((bud) => {
        const { x, y } = screen(budPlace(bud));
        return Math.hypot(tap.x - x, tap.y - y) <= REACH;
      }) ?? null
    );
  }

  /** The ripe fruit that a tap is meant for. */
  tappedFruit(tap: Point): FruitElement | null {
    const fruit = this.#state?.fruit.find(({ element, ripe }) => {
      const { x, y } = screen(fruitPlace(element));
      return ripe >= 1 && Math.hypot(tap.x - x, tap.y - y) <= REACH;
    });
    return fruit?.element ?? null;
  }

  /** Call every frame. `elapsed` is the play time since the last one, in milliseconds. */
  update(state: TreeState, elapsed: number): void {
    const isFirst = this.#state === null;
    this.#state = state;
    this.#seconds += elapsed / 1000;
    this.#lit = 0;
    const calm = isCalm();

    const open = new Set<string>(state.open.map(budFolder));
    if (state.storm) open.add(STORM);
    for (const name of [...this.#known]) {
      if (open.has(name)) continue;
      this.#known.delete(name);
      this.#planted.delete(name);
    }
    for (const name of open) {
      if (this.#known.has(name)) continue;
      this.#known.add(name);
      if (!isFirst) this.#planted.set(name, -elapsed / 1000);
    }

    const shown = new Set<string>();
    for (const bud of state.open) {
      const name = budFolder(bud);
      shown.add(name);
      const time = this.#goOn(name, elapsed);
      if (time === null) this.#showBlossom(bud);
      else {
        this.#showPlanting(bud, time, calm);
        if (!bud.great || time < PLANTING.climbs) continue;
        const rival: Bud = { ...bud, twig: bud.twig === 'army' ? 'village' : 'army' };
        shown.add(budFolder(rival));
        this.#showClosing(rival, part(time, PLANTING.climbs, PLANTING.ends), calm);
      }
    }
    if (state.storm) this.#showStorm(this.#goOn(STORM, elapsed), calm);
    for (const bud of state.offered) {
      if (open.has(budFolder(bud))) continue;
      shown.add(budFolder(bud));
      this.#showOffer(bud, calm);
      // Its bough will look like this soon.
      prepareBough(this.#scene, bud.element, this.grown[bud.element] + 1);
    }
    for (const [name, image] of this.#buds) if (!shown.has(name)) image.setVisible(false);

    this.#showGrowing(state.growing);
    this.#showFruit(state.fruit, elapsed / 1000, calm);
    for (const light of this.#lights.slice(this.#lit)) light.setVisible(false);
  }

  /** The play time since something was planted, in seconds. Null once that is over. */
  #goOn(name: string, elapsed: number): number | null {
    const since = this.#planted.get(name);
    if (since === undefined) return null;
    const time = since + elapsed / 1000;
    if (time >= PLANTING.ends) this.#planted.delete(name);
    else this.#planted.set(name, time);
    return time;
  }

  #budImage(bud: Bud): GameObjects.Image {
    const name = budFolder(bud);
    const sheet = villageSheet(name);
    const { key, frame, pictureOf } = sheet;
    let image = this.#buds.get(name);
    if (image === undefined) {
      bake(this.#scene, sheet);
      image = this.#scene.add.image(0, 0, key, pictureOf('idle', 0));
      standOnFeet(image, frame);
      this.#buds.set(name, image);
    }
    return image.setVisible(true).setAlpha(1).clearTint();
  }

  /** `open` runs from 0 to 1. Null shows a closed one with the sign of what it is for. */
  #placeBud(bud: Bud, at: Point, open: number | null, size: number, depth: number): void {
    const { size: own, pictureOf } = villageSheet(budFolder(bud));
    this.#budImage(bud)
      .setFrame(
        open === null ? pictureOf('idle', 0) : pictureOf('opening', Math.min(0.999, open)),
        false,
        false,
      )
      .setPosition(at.x, at.y)
      .setScale(size * own)
      .setDepth(depth);
  }

  #showBlossom(bud: Bud): void {
    this.#placeBud(bud, screen(budPlace(bud)), 1, SIZE.blossom, DEPTH.blossom);
  }

  #showOffer(bud: Bud, calm: boolean): void {
    const at = screen(budPlace(bud));
    const breath = calm ? 1 : 1 + 0.05 * Math.sin(this.#seconds * Math.PI);
    this.#light(bud.element, 'halo', at, { size: 1.25 * breath, depth: DEPTH.offer });
    this.#placeBud(bud, at, null, SIZE.offered * breath, DEPTH.offer);
    if (!calm) this.#showSparks(bud.element, at, 46);
  }

  /** The seed sinks, its light climbs up, the bud opens, and shrinks into a blossom. */
  #showPlanting(bud: Bud, time: number, calm: boolean): void {
    const { element } = bud;
    const { sinks, climbs, opens, ends } = PLANTING;
    const at = screen(budPlace(bud));
    const depth = DEPTH.show;
    const opening = ease(part(time, climbs, opens));
    const small = ease(part(time, opens + 0.5, ends));
    const seed = screen(seedPlace(element));

    const glow = part(time, 0, sinks) * (1 - part(time, climbs - 0.3, climbs + 0.4));
    this.#light(element, 'halo', seed, { size: 0.7, alpha: glow, depth, flat: 0.5 });
    if (time < sinks) {
      const sunk = ease(time / sinks);
      const fall = { x: seed.x, y: seed.y - 44 * (1 - sunk) };
      this.#light(element, 'spark', fall, { size: 1.5 * (1 - 0.5 * sunk), depth });
    }
    const up = part(time, sinks, climbs);
    if (up > 0 && up < 1) this.#showClimb(bud, up, depth);

    const lit =
      time < climbs ? 0.5 * part(time, 0, sinks) : Math.sin(part(time, climbs, ends) * Math.PI);
    this.#light(element, 'halo', at, { size: 0.9 + 0.5 * opening, alpha: lit, depth });
    const appears = ease(part(time, 0, sinks));
    const size =
      (0.7 * appears + (SIZE.opening - 0.7) * opening) * (1 - small) + SIZE.blossom * small;
    this.#placeBud(bud, at, opening, size, depth);

    const flies = part(time, climbs + 0.3, ends - 0.6);
    if (calm || flies <= 0 || flies >= 1) return;
    const out = 1 - (1 - flies) ** 2.4;
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * TAU + luck(i);
      const far = 26 + 52 * out * (0.7 + luck(i + 9) * 0.6);
      const petal = {
        x: at.x + Math.cos(angle) * far,
        y: at.y + Math.sin(angle) * far * 0.9 + flies * flies * 30,
      };
      const turn = angle + flies * 3;
      const petalSize = 1.2 * (1 - flies * 0.5);
      this.#light(element, 'petal', petal, { size: petalSize, alpha: 1 - flies ** 3, turn, depth });
    }
  }

  /** The other great bud of a bough closes for good: it turns grey, and its petals fall. */
  #showClosing(bud: Bud, time: number, calm: boolean): void {
    const at = screen(budPlace(bud));
    const depth = DEPTH.show;
    const fades = part(time, 0.45, 0.85);
    const droops = calm ? 0 : ease(part(time, 0.15, 0.85));
    this.#placeBud(bud, { x: at.x, y: at.y + droops * 10 }, null, 1.15 - 0.45 * droops, depth);
    this.#budImage(bud)
      .setTint(CLOSED.bud)
      .setAlpha(Math.min(1, time * 8) * (1 - fades));
    for (let i = 0; i < 10; i++) {
      const falls = part(time, 0.12 + i * 0.045, 0.62 + i * 0.042);
      if (falls <= 0 || falls >= 1) continue;
      const down = calm ? 20 : 12 + 96 * falls * falls;
      const petal = {
        x: at.x + (luck(i) - 0.5) * 54 + (calm ? 0 : Math.sin(falls * 7 + i) * 12),
        y: at.y + down - 12 * luck(i + 4),
      };
      this.#light(bud.element, 'petal', petal, {
        size: 1.35,
        alpha: 1 - falls ** 3,
        turn: luck(i + 2) * TAU + falls * 4,
        depth,
        tint: CLOSED.petal,
      });
    }
  }

  /** Light climbs up both boughs, and a blossom with petals of both elements grows between them. */
  #showStorm(time: number | null, calm: boolean): void {
    const at = screen(STORM_PLACE);
    const grows = time === null ? 1 : ease(part(time, PLANTING.climbs, PLANTING.opens));
    const small = time === null ? 1 : ease(part(time, PLANTING.opens + 0.5, PLANTING.ends));
    const depth = time === null ? DEPTH.blossom : DEPTH.show;
    if (time !== null) {
      const up = part(time, PLANTING.sinks, PLANTING.climbs);
      if (up > 0 && up < 1) for (const way of STORM_WAYS) this.#showClimb(way, up, depth, at);
      const lit = Math.sin(part(time, PLANTING.climbs, PLANTING.ends) * Math.PI);
      for (const { element } of STORM_WAYS)
        this.#light(element, 'halo', at, { size: 0.9 + 0.7 * grows, alpha: lit, depth });
    }
    if (grows === 0) return;
    const size = (2.1 - 1.2 * small) * grows;
    const turn = calm ? 0 : this.#seconds * 0.35;
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * TAU + turn;
      const petal = { x: at.x + Math.cos(angle) * 8 * size, y: at.y + Math.sin(angle) * 8 * size };
      const element = i % 2 === 0 ? 'fire' : 'air';
      this.#light(element, 'petal', petal, { size, turn: angle, depth });
    }
    this.#light('air', 'spark', at, { size: 0.9 * size, depth });
  }

  /** A light with a tail. */
  #showClimb(bud: Bud, share: number, depth: number, goal: Point | null = null): void {
    const way = climb(bud).map(screen);
    if (goal !== null) way.splice(-1, 1, goal);
    for (let i = 9; i >= 0; i--) {
      const at = alongWay(way, share - i * 0.022);
      if (at === null) continue;
      this.#light(bud.element, 'spark', at, { size: 1.3 - i * 0.11, alpha: 1 - i * 0.09, depth });
    }
  }

  #showSparks(element: ElementType, { x, y }: Point, reach: number): void {
    for (let i = 0; i < 5; i++) {
      const up = (this.#seconds / 2.4 + i / 5) % 1;
      const angle = luck(i) * TAU + up;
      const at = {
        x: x + Math.cos(angle) * reach,
        y: y + Math.sin(angle) * reach * 0.6 - up * 24,
      };
      const alpha = Math.sin(up * Math.PI);
      this.#light(element, 'spark', at, { size: 0.5, alpha, depth: DEPTH.offer });
    }
  }

  /** A violet ring around the roots fills until the tree can take the next seed. */
  #showGrowing(share: number | null): void {
    const ring = this.#ring.clear();
    if (share === null) return;
    const arc = (to: number, width: number, color: number, alpha = 1) => {
      ring.lineStyle(width, color, alpha).beginPath();
      const steps = Math.max(1, Math.ceil(to * 32));
      for (let i = 0; i <= steps; i++) {
        const angle = Math.PI * (1 - (to * i) / steps);
        const [x, y] = [Math.cos(angle) * RING.wide, Math.sin(angle) * RING.high];
        ring.lineTo(TREE.x + x, TREE.y + RING.down + y);
      }
      ring.strokePath();
    };
    arc(1, 11, COLORS.shade, 0.85);
    arc(1, 5.5, GROWS.back);
    arc(Math.min(1, Math.max(0.01, share)), 6, GROWS.main);
    arc(Math.min(1, Math.max(0.01, share)), 2, GROWS.light);
  }

  #showFruit(fruit: readonly Fruit[], seconds: number, calm: boolean): void {
    this.#rings.clear();
    const hanging = new Set(fruit.filter(({ ripe }) => ripe >= 1).map(({ element }) => element));
    // A ripe one that is gone, or that starts again, was used.
    for (const element of this.#hanging) if (!hanging.has(element)) this.#used.set(element, 0);
    this.#hanging = hanging;
    for (const image of this.#fruit.values()) image.setVisible(false);
    for (const { element, ripe, left } of fruit) {
      const at = screen(fruitPlace(element));
      const isRipe = ripe >= 1;
      if (isRipe) this.#light(element, 'halo', at, { size: 0.95, depth: DEPTH.blossom });
      const { size, pictureOf } = villageSheet(`${element}-fruit`);
      const phase = isRipe ? (calm ? 0 : (this.#seconds / 2) % 1) : Math.min(0.999, ripe);
      this.#fruitImage(element)
        .setFrame(pictureOf(isRipe ? 'ripe' : 'idle', phase), false, false)
        .setScale(size * SIZE.fruit)
        .setPosition(at.x, at.y)
        .setVisible(true);
      if (!isRipe) continue;
      if (!calm) this.#showSparks(element, at, 42);
      const arc = (share: number, width: number, color: number, alpha: number) => {
        const from = -Math.PI / 2;
        this.#rings
          .lineStyle(width, color, alpha)
          .beginPath()
          .arc(at.x, at.y, RING.fruit, from, from + share * TAU)
          .strokePath();
      };
      arc(1, 7, COLORS.shade, 0.75);
      arc(Math.min(1, left), 3.6, COLORS.highlight, 1);
    }
    for (const [element, since] of this.#used) {
      const time = since + seconds;
      if (time >= 1.2) {
        this.#used.delete(element);
        continue;
      }
      this.#used.set(element, time);
      const alpha = Math.sin(part(time, 0, 1.2) * Math.PI);
      const at = screen(fruitPlace(element));
      this.#light(element, 'halo', at, { size: 1.1 + time * 0.5, alpha, depth: DEPTH.show });
      if (calm) continue;
      for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * TAU;
        const far = 20 + 70 * ease(time / 1.2);
        const petal = { x: at.x + Math.cos(angle) * far, y: at.y + Math.sin(angle) * far };
        this.#light(element, 'petal', petal, { size: 1.2, alpha, turn: angle, depth: DEPTH.show });
      }
    }
  }

  #fruitImage(element: FruitElement): GameObjects.Image {
    let image = this.#fruit.get(element);
    if (image === undefined) {
      const sheet = villageSheet(`${element}-fruit`);
      const { key, frame, pictureOf } = sheet;
      bake(this.#scene, sheet);
      image = this.#scene.add.image(0, 0, key, pictureOf('idle', 0)).setDepth(DEPTH.blossom);
      standOnFeet(image, frame);
      this.#fruit.set(element, image);
    }
    return image;
  }

  /** Shows one light in this frame. The pictures are reused. */
  #light(
    element: ElementType,
    light: Light,
    { x, y }: Point,
    look: {
      size: number;
      depth: number;
      alpha?: number;
      turn?: number;
      flat?: number;
      /** One colour instead of its own. */
      tint?: number;
    },
  ): void {
    const { size, depth, alpha = 1, turn = 0, flat = 1, tint } = look;
    const piece = pieceOf(element, light);
    const made = this.#lights[this.#lit];
    const image = made ?? this.#scene.add.existing(addPiece(this.#scene, LIGHTS, piece));
    if (made === undefined) this.#lights.push(image);
    this.#lit += 1;
    image
      .setFrame(piece.name)
      .setOrigin(0.5)
      .setVisible(alpha > 0)
      .setPosition(x, y)
      .setScale(size / piece.scale, (size / piece.scale) * flat)
      .setAlpha(alpha)
      .setRotation(turn)
      .setTint(tint ?? 0xffffff)
      .setTintMode(tint === undefined ? TintModes.MULTIPLY : TintModes.FILL)
      // Just below whatever shines.
      .setDepth(depth - 0.000_001);
  }
}

/** The point after a share of a bent line. Null before it starts. */
function alongWay(way: readonly Point[], share: number): Point | null {
  if (share <= 0) return null;
  const at = Math.min(1, share) * (way.length - 1);
  const i = Math.min(way.length - 2, Math.floor(at));
  const [from, to] = [way[i], way[i + 1]];
  if (from === undefined || to === undefined) return null;
  return { x: from.x + (to.x - from.x) * (at - i), y: from.y + (to.y - from.y) * (at - i) };
}

/** The same "random" number from 0 to 1 every time. */
const luck = (i: number): number => Math.abs(Math.sin(i * 127.1 + 3.7) * 43758.5453) % 1;
