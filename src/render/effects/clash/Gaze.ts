import { GameObjects, type Scene } from 'phaser';
import type { PlayerId } from '../../../sim';
import { clamp, type Point } from '../../drawings/draw';
import { TRIBES } from '../../drawings/drawFigure';
import { Brush, colorOf } from './Brush';
import type { Pose } from './champion';
import { addPart } from './clashArt';
import { clashDrawings } from '../../fileArt';
import { drawBlaze, drawEye } from './spirit';
import { AT, ease, mirror, part, soft, WIDTH } from './story';

const NIGHT = '#0b0713';
const PLAYERS = [0, 1] as const;
/** The middle of each strip, half its height, and how much its edges slant. */
const STRIP = { y: [218, 502], half: 122, slant: 16 } as const;
/** Between the strips. Nothing of one may reach into the other. */
const BETWEEN = 360;
/** How large the head is, and which part of it is in the middle of the strip. */
const HEAD = { scale: 8.06, eyes: -40 };

interface Strip {
  back: GameObjects.Graphics;
  head: GameObjects.Container;
  light: Light;
}
/** The fire behind a head and its eye. `border` is where the other strip begins, in the space of the head. */
interface Light {
  fire: GameObjects.GameObject;
  eyes: GameObjects.GameObject;
  update: (pose: Pose, time: number, border: number) => void;
}

function flatLight(scene: Scene, player: PlayerId): Light {
  const [fire, eyes] = [
    new Brush(scene.make.graphics({}, false)),
    new Brush(scene.make.graphics({}, false)),
  ];
  return {
    fire: fire.graphics,
    eyes: eyes.graphics,
    update: (pose, time, border) => {
      fire.limits = player === 0 ? [-Infinity, border] : [border, Infinity];
      eyes.limits = fire.limits;
      fire.clear();
      drawBlaze(fire, player, pose.power, time, 0);
      eyes.clear();
      drawEye(eyes, player, pose, time);
    },
  };
}

/** These pictures end at the edge of the strip by themselves. */
function paintedLight(scene: Scene, player: PlayerId): Light {
  const fires = [0, 1, 2, 3].map((n) => addPart(scene, player, `close-fire${n}`));
  const eye = addPart(scene, player, 'close-eye');
  return {
    fire: scene.make.container({}, false).add(fires),
    eyes: eye,
    update: ({ power, flare, lid }, time) => {
      // Each picture fades into the next one.
      const now = (time * 9) % fires.length;
      fires.forEach((fire, n) => {
        const off = Math.abs(((n - now + 6) % 4) - 2);
        fire.setAlpha(clamp(power * 1.5) * clamp(1.5 - off));
      });
      eye.setAlpha(clamp(lid * 1.5) * (0.72 + flare * 0.28));
    },
  };
}

/** The first second: darkness, and two strips that show only their eyes. */
export class Gaze {
  readonly container: GameObjects.Container;
  readonly #dark: GameObjects.Rectangle;
  readonly #strips: readonly [Strip, Strip];
  /** Covers everything outside the strips, and draws their edges. */
  readonly #frame: Brush;

  constructor(scene: Scene) {
    const strip = (player: 0 | 1): Strip => {
      const back = scene.make.graphics({}, false);
      const [, , deep] = TRIBES[player];
      const [mid, edge] = [colorOf(player === 0 ? '#0f2347' : '#430f1c'), colorOf(NIGHT)];
      const top = STRIP.y[player] - STRIP.half - STRIP.slant;
      const height = (STRIP.half + STRIP.slant) * 2;
      const split = mirror(player, WIDTH * 0.55);
      const colors = player === 0 ? [colorOf(deep), mid, edge] : [edge, mid, colorOf(deep)];
      const [a, b, c] = colors as [number, number, number];
      back.fillGradientStyle(a, b, a, b).fillRect(0, top, split, height);
      back.fillGradientStyle(b, c, b, c).fillRect(split, top, WIDTH - split, height);
      const light = (clashDrawings().isPainted ? paintedLight : flatLight)(scene, player);
      const head = scene.make
        .container({}, false)
        .add([
          light.fire,
          addPart(scene, player, 'close'),
          light.eyes,
          addPart(scene, player, 'close-brow'),
        ]);
      return { back, head, light };
    };
    this.#dark = new GameObjects.Rectangle(scene, WIDTH / 2, 360, WIDTH, 720, colorOf(NIGHT));
    this.#strips = [strip(0), strip(1)];
    this.#frame = new Brush(scene.make.graphics({}, false));
    this.container = scene.make
      .container({}, false)
      .add([
        this.#dark,
        ...this.#strips.flatMap(({ back, head }) => [back, head]),
        this.#frame.graphics,
      ]);
  }

  update(t: number, poses: readonly [Pose, Pose]): void {
    const dark = part(t, 0, 0.14);
    this.#dark.setAlpha(dark);
    this.#frame.clear();
    const half = STRIP.half * (1 - soft(part(t, 0.84, 0.94)));
    const coming = ease(part(t, 0.12, 0.36));
    const edges = PLAYERS.map((player) => edgesOf(player, half));
    // Above, between and below the strips.
    const [first, second] = edges as [Edges, Edges];
    this.#frame.shape([[0, 0], [WIDTH, 0], ...first.top.toReversed()], NIGHT, dark);
    this.#frame.shape([...first.bottom, ...second.top.toReversed()], NIGHT, dark);
    this.#frame.shape([...second.bottom, [WIDTH, 720], [0, 720]], NIGHT, dark);

    for (const player of PLAYERS) {
      const { back, head, light } = this.#strips[player];
      const showing = coming > 0 && half > 1;
      back.setVisible(showing);
      head.setVisible(showing);
      if (!showing) continue;
      const side = player === 0 ? 1 : -1;
      const off = -side * (1 - coming) * (WIDTH + 80);
      back.setX(off);
      const y = STRIP.y[player];
      head
        .setPosition(mirror(player, 510 + t * 70) + off, y - HEAD.eyes * HEAD.scale)
        .setScale(side * HEAD.scale, HEAD.scale);

      const pose = poses[player];
      // The fire of one may not reach the other.
      light.update(pose, t, HEAD.eyes + (BETWEEN - y) / HEAD.scale);

      const { top, bottom } = edges[player] as Edges;
      const move = ([x, py]: Point): Point => [x + off, py];
      const width = 7 * clamp(half / 40);
      for (const line of [top, bottom])
        this.#frame.band(line.map(move), [width], TRIBES[player][1]);
    }
    this.container.setVisible(t < AT.gazeEnds);
  }
}

interface Edges {
  top: Point[];
  bottom: Point[];
}
function edgesOf(player: 0 | 1, half: number): Edges {
  const [y, slant] = [STRIP.y[player], player === 0 ? STRIP.slant : -STRIP.slant];
  const line = (at: number): Point[] => [
    [0, at - slant],
    [WIDTH, at + slant],
  ];
  return { top: line(y - half), bottom: line(y + half) };
}
