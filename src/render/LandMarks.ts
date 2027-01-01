import type { GameObjects, Scene } from 'phaser';
import { ELEMENTS, type ElementType, LANE_LENGTH, neighboursOf } from '../sim';
import type { Folder } from './artSets';
import { bake, type Extent, type Frame, frameAround, frameKey, type Movement } from './bake';
import { drawNeighbour, drawNeighbourLink, drawReachEnd, drawReachMark } from './drawings/marks';
import { isCalm } from './effects/calm';
import { fileSheet } from './fileArt';
import { PLACE_AREA, placePosition, ROAD_WIDTH, roadPosition } from './map';
import { layReaches, type Reach } from './reachLayout';

const SHARPNESS = 2;
/** From the middle of the road to the marks at its edge. Theirs lie further out, so both show. */
const EDGE = [ROAD_WIDTH / 2 + 4, ROAD_WIDTH / 2 + 13] as const;
/** Not quite regular, like stones that someone laid down. */
const SIZES = [1.12, 0.86, 1, 0.9];
/** Between two links of the row to a neighbour, in pixels, and how long they take for it. */
const LINK = { gap: 17, seconds: 0.6 };

interface Kind {
  folders: readonly Folder[];
  extent: Extent;
  paint: (g: CanvasRenderingContext2D, element: ElementType | null) => void;
}

const around = (x: number, y: number): Extent => ({ left: x, up: y, right: x, down: y });
const KINDS = {
  edge0: {
    folders: ['reach-mark'],
    extent: around(9, 8),
    paint: (g, element) => {
      drawReachMark(g, 0, element);
    },
  },
  edge1: {
    folders: ['reach-mark-enemy', 'reach-mark'],
    extent: around(9, 11),
    paint: (g, element) => {
      drawReachMark(g, 1, element);
    },
  },
  end0: {
    folders: ['reach-end'],
    extent: around(11, 54),
    paint: (g, element) => {
      drawReachEnd(g, 0, element);
    },
  },
  end1: {
    folders: ['reach-end-enemy', 'reach-end'],
    extent: around(11, 54),
    paint: (g, element) => {
      drawReachEnd(g, 1, element);
    },
  },
  neighbour: { folders: ['neighbour-mark'], extent: around(74, 74), paint: drawNeighbour },
  link: { folders: ['neighbour-link'], extent: around(12, 15), paint: drawNeighbourLink },
} as const satisfies Record<string, Kind>;
type KindName = keyof typeof KINDS;

interface Sheet {
  key: string;
  frame: Frame;
  scale: number;
  movements: () => readonly Movement[];
  /** What a picture is scaled by in the game. */
  size: number;
  pictureOf: (movement: string, phase: number) => string;
}

/** Like other pictures in an art set, `idle` is the usual one: gold, for no element. */
function sheetOf(name: KindName): Sheet {
  const { folders, extent, paint }: Kind = KINDS[name];
  return (
    fileSheet(folders) ?? {
      key: `mark-${name}`,
      frame: frameAround(extent, SHARPNESS),
      scale: SHARPNESS,
      movements: () =>
        [null, ...ELEMENTS].map((element) => ({
          name: element ?? 'idle',
          count: 1,
          paint: (g) => {
            paint(g, element);
          },
        })),
      size: 1 / SHARPNESS,
      pictureOf: (movement) => frameKey(movement, 0),
    }
  );
}

/**
 * Shows on the land how far defences reach, and which neighbours a building helps. Every frame,
 * call `begin`, then `reach` and `neighbours` for all there is, and then `end`.
 */
export class LandMarks {
  readonly #scene: Scene;
  readonly #depth: number;
  readonly #sheets: Record<KindName, Sheet>;
  readonly #pictures: GameObjects.Image[] = [];
  #used = 0;
  #reaches: Reach[] = [];

  constructor(scene: Scene, depth: number) {
    this.#scene = scene;
    this.#depth = depth;
    const sheet = (name: KindName): Sheet => {
      const made = sheetOf(name);
      bake(scene, made.key, made.frame, made.scale, made.movements());
      return made;
    };
    this.#sheets = {
      edge0: sheet('edge0'),
      edge1: sheet('edge1'),
      end0: sheet('end0'),
      end1: sheet('end1'),
      neighbour: sheet('neighbour'),
      link: sheet('link'),
    };
  }

  begin(): void {
    this.#used = 0;
    this.#reaches = [];
  }

  reach(one: Reach): void {
    this.#reaches.push(one);
  }

  /** The plots beside this one, with a row of links that leads there. */
  neighbours(slot: number, element: ElementType | null): void {
    const from = placePosition(slot);
    const run = isCalm() ? 0 : (this.#scene.time.now / 1000 / LINK.seconds) % 1;
    for (const other of neighboursOf(slot)) {
      const to = placePosition(other);
      this.#show('neighbour', to.x, to.y, 0, element, 1);
      const side = Math.sign(to.x - from.x);
      const start = from.x + (side * PLACE_AREA.width) / 2;
      const long = Math.abs(to.x - from.x) - PLACE_AREA.width;
      const count = Math.max(1, Math.floor(long / LINK.gap));
      for (let i = 0; i < count; i++) {
        const share = (i + run) / count;
        const y = from.y + (to.y - from.y) * share;
        // Each comes out of the building and fades at the neighbour.
        const alpha = isCalm() ? 1 : Math.min(1, 4 * share, 4 * (1 - share));
        const at = isCalm() ? (i + 0.5) / count : share;
        this.#show('link', start + side * long * at, y, side > 0 ? 0 : Math.PI, element, alpha);
      }
    }
  }

  end(): void {
    for (const { kind, player, at, element, strength } of layReaches(this.#reaches)) {
      const ahead = roadPosition(player, Math.min(LANE_LENGTH, at + 400));
      const behind = roadPosition(player, Math.max(0, at - 400));
      // From left to right for both players.
      const [a, b] = player === 0 ? [behind, ahead] : [ahead, behind];
      const turn = Math.atan2(b.y - a.y, b.x - a.x);
      if (kind === 'end') {
        const { x, y } = roadPosition(player, at);
        this.#show(`end${player}`, x, y, turn, element, strength);
        continue;
      }
      for (const side of [-1, 1]) {
        const { x, y } = roadPosition(player, at, side * EDGE[player]);
        // The road is below the upper edge, and above the lower one.
        const facing = side < 0 ? turn : turn + Math.PI;
        // A stone is lit from above on both sides, but fangs turn towards the road.
        const size = SIZES[Math.round(at / 1000) % SIZES.length];
        this.#show(`edge${player}`, x, y, player === 0 ? turn : facing, element, strength, size);
      }
    }
    for (const picture of this.#pictures.slice(this.#used)) picture.setVisible(false);
  }

  #show(
    name: KindName,
    x: number,
    y: number,
    turn: number,
    element: ElementType | null,
    alpha: number,
    size = 1,
  ): void {
    const sheet = this.#sheets[name];
    const { width, height, x: footX, y: footY } = sheet.frame;
    const picture = (this.#pictures[this.#used] ??= this.#scene.add.image(0, 0, sheet.key));
    this.#used += 1;
    picture
      .setTexture(sheet.key, sheet.pictureOf(element ?? 'idle', 0))
      .setOrigin(footX / width, footY / height)
      .setPosition(x, y)
      .setRotation(turn)
      .setScale(sheet.size * size)
      .setAlpha(alpha)
      .setDepth(this.#depth)
      .setVisible(true);
  }
}
