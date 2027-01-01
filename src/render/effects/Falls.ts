import type { GameObjects, Scene } from 'phaser';
import { TintModes } from 'phaser';
import type { CombatantType } from '../../sim';
import type { Point } from '../map';
import { isCalm } from './calm';
import type { Effects } from './Effects';

/** More than this many at once are simpler: without pieces, sparks and cracks. */
const MOST_DETAILED = 6;
const random = (low: number, high: number) => low + Math.random() * (high - low);

/** Someone who has just fallen, as they were last drawn. */
export interface Body {
  /** At its last place and size. The fall may change it in any way, and destroys it. */
  picture: GameObjects.Image;
  feet: Point;
  /** 1 or -1: where it is thrown. */
  away: number;
  level: number;
}

interface Tools {
  scene: Scene;
  effects: Effects;
  calm: boolean;
  /** Whether there is room for all details. */
  detailed: boolean;
}

interface Fall {
  ms: number;
  draw: (age: number) => void;
  end?: () => void;
}

const clamp = (t: number) => Math.min(1, Math.max(0, t));

/** How each unit falls, whoever defeated it. An infusion changes nothing. */
const WAYS: Partial<Record<CombatantType, (body: Body, tools: Tools) => Fall>> = {
  melee: burnOut,
  armored: crumble,
};

export class Falls {
  readonly #scene: Scene;
  readonly #effects: Effects;
  #falls: { body: Body; fall: Fall; age: number }[] = [];

  constructor(scene: Scene, effects: Effects) {
    this.#scene = scene;
    this.#effects = effects;
  }

  /** Returns `false` for units that have no way to fall yet. */
  add(type: CombatantType, body: () => Body): boolean {
    const way = WAYS[type];
    if (way === undefined) return false;
    const detailed = this.#falls.length < MOST_DETAILED;
    const tools = { scene: this.#scene, effects: this.#effects, calm: isCalm(), detailed };
    const fallen = body();
    const fall = way(fallen, tools);
    fall.draw(0);
    this.#falls.push({ body: fallen, fall, age: 0 });
    return true;
  }

  /** `elapsed` is play time in milliseconds. */
  update(elapsed: number): void {
    this.#falls = this.#falls.filter((one) => {
      one.age += elapsed;
      if (one.age < one.fall.ms) {
        one.fall.draw(one.age);
        return true;
      }
      one.fall.end?.();
      one.body.picture.destroy();
      return false;
    });
  }
}

/** Ember Dancer: spins one last time, flares up, and is gone. Glowing ash drifts down. */
function burnOut({ picture, feet, away, level }: Body, { effects, calm, detailed }: Tools): Fall {
  const { scaleX, scaleY } = picture;
  const spin = 330;
  const ms = 540;
  const size = 0.85 + level * 0.15;
  const ash = (count: number) => {
    for (let i = 0; i < count; i++) {
      effects.pieces.add({
        picture: 'ash',
        x: feet.x + random(-34, 34) * size,
        y: feet.y - random(45, 120) * size,
        vx: random(-16, 16),
        vy: random(8, 34),
        gravity: 14,
        life: random(900, 1_700),
        delay: random(0, 200),
        from: random(0.9, 1.5),
        to: 0.5,
        angle: random(0, 360),
        spin: random(-130, 130),
        fadesAfter: 0.55,
      });
    }
  };
  let flared = false;
  let ringed = false;
  return {
    ms,
    draw: (age) => {
      const turn = clamp(age / spin);
      const gone = clamp((age - spin) / (ms - spin));
      if (!ringed && detailed) {
        ringed = true;
        effects.ring({ x: feet.x, y: feet.y - 30 }, 'fire', 0.95 * size, 0.3, 40, 340);
      }
      if (!flared && age >= spin) {
        flared = true;
        effects.bloom('fire', { x: picture.x, y: feet.y + 2 }, 1.45 * size, 0, true);
        if (detailed) {
          effects.bloom('fire', { x: picture.x - 20 * size, y: feet.y }, 0.8 * size, 50);
          effects.bloom('fire', { x: picture.x + 20 * size, y: feet.y }, 0.8 * size, 80);
        }
        ash(calm ? 4 : detailed ? 14 : 4);
      }
      if (calm) {
        picture.setAlpha(1 - gone).setTint(mixed(0xffffff, 0xffa040, turn));
        return;
      }
      // Faster and faster, twice around.
      const round = Math.cos(turn * turn * Math.PI * 4);
      const lift = turn * turn * 24 + gone * 26;
      picture
        .setPosition(feet.x + away * 14 * turn, feet.y - lift)
        .setScale(scaleX * round * (1 - 0.8 * gone), scaleY * (1 + 0.1 * turn + 0.5 * gone))
        .setAlpha(1 - gone * gone);
      if (age < spin) picture.setTint(mixed(0xffffff, 0xff9a3c, turn));
      else picture.setTintMode(TintModes.FILL).setTint(mixed(0xffd76a, 0xff6a1f, gone));
    },
  };
}

/**
 * Stone Bearer: cracks run through it. It stands still for a moment, then crumbles into a heap of
 * stones, which are the pieces of its last picture.
 */
function crumble({ picture, feet, level }: Body, { scene, effects, calm, detailed }: Tools): Fall {
  const still = 230;
  const fallen = 620;
  const ms = detailed && !calm ? 1_250 : 620;
  const size = [1, 1.12, 1.35][level - 1] ?? 1;
  const box = { left: feet.x - 48 * size, width: 96 * size, height: 104 * size };
  const cracks = detailed ? scene.add.graphics().setDepth(picture.depth + 0.000005) : null;
  const lines = crackLines(feet, size);
  let stones: Stone[] = [];
  return {
    ms,
    draw: (age) => {
      const cracked = clamp(age / (still * 0.7));
      picture.setTint(mixed(0xffffff, 0x9d9a90, cracked));
      if (age < still) {
        if (cracks) drawCracks(cracks, lines, cracked);
        return;
      }
      if (calm || !detailed) {
        // Sinks into the ground instead of falling apart.
        const t = clamp((age - still) / (ms - still));
        picture.setAlpha(1 - t).setScale(picture.scaleX, picture.scaleY * (1 - 0.02 * t));
        cracks?.setAlpha(1 - t);
        return;
      }
      if (picture.visible) {
        picture.setVisible(false);
        cracks?.setVisible(false);
        stones = cutUp(scene, picture, feet, box);
        effects.cloud(feet, 'dust', 6);
        // Bare stones between the pieces, so that the heap stands out from the road.
        for (let i = 0; i < 7; i++) {
          const across = (i - 3) / 3;
          effects.pieces.add({
            picture: 'earth-shard',
            x: feet.x + across * 36 * size,
            y: feet.y + 3 - (1 - across * across) * 15 + random(-3, 3),
            life: ms - still - 200,
            delay: 200 + random(0, 130),
            ground: true,
            from: random(0.9, 1.5),
            to: 1.3,
            angle: random(0, 360),
            fadesAfter: 0.75,
          });
        }
        effects.burst(
          { x: feet.x, y: feet.y - 34 * size },
          [{ element: 'earth', share: 1 }],
          9,
          0.8,
        );
      }
      const t = (age - still) / (fallen - still);
      const fading = clamp((age - ms + 260) / 260);
      for (const stone of stones) dropStone(stone, t, fading);
    },
    end: () => {
      cracks?.destroy();
      for (const { image } of stones) image.destroy();
    },
  };
}

interface Stone {
  image: GameObjects.Image;
  from: Point;
  to: Point;
  turn: number;
  /** When it breaks loose, as a share of the fall. */
  waits: number;
}

/** Cuts a picture into uneven pieces that stay where they are. */
function cutUp(
  scene: Scene,
  picture: GameObjects.Image,
  feet: Point,
  box: { left: number; width: number; height: number },
): Stone[] {
  const columns = 4;
  const rows = 5;
  const { frame, scaleX, scaleY } = picture;
  const [wide, tall] = [Math.abs(scaleX), Math.abs(scaleY)];
  // Where the whole picture starts on screen.
  const left = picture.x - picture.displayOriginX * wide;
  const top = picture.y - picture.displayOriginY * tall;
  const edge = (i: number, of: number, seed: number) =>
    i === 0 || i === of ? i / of : (i + (((seed * 37) % 10) / 10 - 0.45) * 0.6) / of;
  const stones: Stone[] = [];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const x0 = box.left + edge(column, columns, column * 3 + row) * box.width;
      const x1 = box.left + edge(column + 1, columns, (column + 1) * 3 + row) * box.width;
      const y0 = feet.y + 8 - box.height * (1 - edge(row, rows, row * 7));
      const y1 = feet.y + 8 - box.height * (1 - edge(row + 1, rows, (row + 1) * 7));
      // A flipped picture shows the other end of its frame here.
      const crop = {
        x: picture.flipX ? frame.realWidth - (x1 - left) / wide : (x0 - left) / wide,
        y: (y0 - top) / tall,
        width: (x1 - x0) / wide,
        height: (y1 - y0) / tall,
      };
      const middle = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
      const image = scene.add
        .image(middle.x, middle.y, frame.texture.key, frame.name)
        .setCrop(crop.x, crop.y, crop.width, crop.height)
        .setOrigin(
          (crop.x + crop.width / 2) / frame.realWidth,
          (crop.y + crop.height / 2) / frame.realHeight,
        )
        .setScale(picture.flipX ? -wide : wide, tall)
        .setTint(picture.tintTopLeft)
        .setDepth(picture.depth + row * 0.000001);
      const across = (middle.x - feet.x) / (box.width / 2);
      // A heap is highest in its middle, and what was on top of the body ends up on top of it.
      const heap = (1 - across * across) * 20 * (1 - row / rows);
      stones.push({
        image,
        from: middle,
        to: {
          x: feet.x + across * box.width * 0.55 + random(-9, 9),
          y: feet.y + 2 - heap + random(-3, 5),
        },
        turn: random(-140, 140),
        waits: (row / rows) * 0.08 + random(0, 0.22) + (1 - row / rows) * 0.18,
      });
    }
  }
  return stones;
}

function dropStone({ image, from, to, turn, waits }: Stone, t: number, fading: number): void {
  const fall = clamp((t - waits) / (1 - waits - 0.15));
  // Hits the ground hard, and jumps once.
  const jump = Math.sin(clamp((t - 0.85) / 0.35) * Math.PI) * 4;
  image
    .setPosition(from.x + (to.x - from.x) * fall, from.y + (to.y - from.y) * fall * fall - jump)
    .setAngle(turn * fall)
    .setAlpha(1 - fading);
}

/** Cracks that branch out from the chest, as shares of the body's size. */
function crackLines({ x, y }: Point, size: number): Point[][] {
  const at = (points: readonly (readonly [number, number])[]) =>
    points.map(([dx, dy]) => ({ x: x + dx * size, y: y - dy * size }));
  return [
    at([
      [2, 46],
      [-6, 58],
      [1, 68],
      [-9, 82],
      [-4, 94],
    ]),
    at([
      [2, 46],
      [12, 54],
      [14, 66],
      [25, 74],
    ]),
    at([
      [2, 46],
      [-10, 40],
      [-15, 28],
      [-26, 22],
    ]),
    at([
      [2, 46],
      [8, 34],
      [3, 22],
      [11, 6],
    ]),
    at([
      [14, 66],
      [8, 78],
      [15, 90],
    ]),
  ];
}

function drawCracks(g: GameObjects.Graphics, lines: readonly Point[][], share: number): void {
  g.clear();
  for (const [width, color] of [
    [6, 0x1d1a16],
    [2.5, 0xe9ffb0],
  ] as const) {
    g.lineStyle(width, color, 1);
    for (const points of lines) {
      const shown = share * (points.length - 1);
      g.beginPath();
      points.forEach((point, i) => {
        const before = points[i - 1];
        if (before === undefined) g.moveTo(point.x, point.y);
        else if (i - 1 < shown) {
          const part = Math.min(1, shown - i + 1);
          g.lineTo(before.x + (point.x - before.x) * part, before.y + (point.y - before.y) * part);
        }
      });
      g.strokePath();
    }
  }
}

function mixed(from: number, to: number, t: number): number {
  const part = (shift: number) => {
    const [a, b] = [(from >> shift) & 0xff, (to >> shift) & 0xff];
    return Math.round(a + (b - a) * t) << shift;
  };
  return part(16) | part(8) | part(0);
}
