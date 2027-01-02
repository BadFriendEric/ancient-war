import { type GameObjects, Input, type Scene } from 'phaser';
import { type DeepReadonly, echoed, type ElementType, type PlayerView, type Rules } from '../sim';
import { PALETTES } from './drawings/drawFigure';
import { isCalm } from './effects/calm';
import { Brush, colorOf } from './effects/clash/Brush';
import { drawMark, reachOf } from './effects/spotMark';
import { type Point, ROAD_WIDTH, roadPosition, roadSection } from './map';
import { aimAt, aimLabel, KEEP_REACH } from './spotAim';
import { COLORS, outlinedTextStyle, textStyle } from './style';

/** Above the land, and below pop-ups and the choices. */
const ZONE_DEPTH = 0.5;
/** Below the marks of spots, which are below the units. */
const ROAD_DEPTH = 0.00006;
/** Above the finger. */
const LABEL_ABOVE = 118;
/** Below the plots, until the first tap. */
const BANNER = { x: 640, y: 514, width: 420, height: 88 };
/** Lights along both sides of the road, in pixels. They run towards the enemy. */
const DASH = { long: 34, gap: 22, speed: 70, off: ROAD_WIDTH / 2 + 4 };
const FADE_MS = 300;

/** Even steps along both sides of the road. */
const STEP = 8;
const LINE = roadSection(0, 4000, 96_000);
const SIDES = [-DASH.off, DASH.off].map((off) => evenly(LINE, off));

/**
 * Lets you place the spots of a Command: hold a finger near the road to see what a spot would
 * reach, slide to change that, and let go to place it. Sliding away from the road cancels it. With a
 * mouse, you see the reach before you press.
 */
export class SpotPlacer {
  readonly #road: Brush;
  readonly #banner: GameObjects.Container;
  readonly #bannerBack: GameObjects.Rectangle;
  readonly #title: GameObjects.Text;
  readonly #zone: GameObjects.Zone;
  readonly #label: GameObjects.Text;
  readonly #scene: Scene;
  /** The pointer that is held down, and where it aims. */
  #held: { id: number; at: number | null } | null = null;
  /** Where the mouse points, without being pressed. */
  #hover: number | null = null;
  #active = false;
  /** How brightly the road is lit, from 0 to 1, and in which element. */
  #lit = 0;
  #element: ElementType = 'fire';

  constructor(scene: Scene, place: (at: number) => void) {
    this.#scene = scene;
    this.#road = new Brush(scene.add.graphics({ lineJoin: 'round' }).setDepth(ROAD_DEPTH));
    const { x, y, width, height } = BANNER;
    this.#bannerBack = scene.add.rectangle(0, 0, width, height, 0x120c1a, 0.91).setRounded(20);
    this.#title = scene.add.text(0, -17, '', { ...textStyle(28), fontStyle: 'bold' });
    this.#banner = scene.add
      .container(x, y, [
        this.#bannerBack,
        this.#title.setOrigin(0.5),
        scene.add.text(0, 20, 'Hold and slide to aim', textStyle(24, '#cfc6d8')).setOrigin(0.5),
      ])
      .setDepth(0.6);
    this.#label = scene.add
      .text(0, 0, '', outlinedTextStyle(28, COLORS.highlightText))
      .setOrigin(0.5)
      .setDepth(0.6)
      .setVisible(false);
    // The size of the screen, but it only reacts near the road.
    this.#zone = scene.add.zone(640, 360, 1280, 720).setDepth(ZONE_DEPTH);
    this.#zone.setInteractive({
      hitArea: {},
      hitAreaCallback: (_area: unknown, x: number, y: number) =>
        this.#active && aimAt({ x, y }) !== null,
      useHandCursor: true,
    });
    const point = ({ worldX, worldY }: Input.Pointer): Point => ({ x: worldX, y: worldY });
    this.#zone.on(Input.Events.GAMEOBJECT_POINTER_DOWN, (pointer: Input.Pointer) => {
      this.#held ??= { id: pointer.id, at: aimAt(point(pointer)) };
    });
    scene.input.on(Input.Events.POINTER_MOVE, (pointer: Input.Pointer) => {
      if (this.#held?.id === pointer.id) this.#held.at = aimAt(point(pointer), KEEP_REACH);
      else if (!pointer.wasTouch && !pointer.isDown) this.#hover = aimAt(point(pointer));
    });
    scene.input.on(Input.Events.POINTER_UP, (pointer: Input.Pointer) => {
      if (this.#held?.id !== pointer.id) return;
      const at = aimAt(point(pointer), KEEP_REACH);
      this.#held = null;
      if (this.#active && at !== null) place(at);
    });
    scene.input.on(Input.Events.POINTER_UP_OUTSIDE, (pointer: Input.Pointer) => {
      if (this.#held?.id === pointer.id) this.#held = null;
    });
  }

  update(view: PlayerView, rules: DeepReadonly<Rules>, playing: boolean): void {
    const { placing } = view.own;
    this.#active = playing && placing !== null && view.choice === null;
    if (placing !== null) this.#element = placing.element;
    this.#lightRoad();
    const untouched = placing !== null && placing.spotsLeft >= echoed(view.own, rules).spots;
    this.#banner.setVisible(this.#active && untouched).setAlpha(this.#lit);
    if (!this.#active || placing === null) {
      this.#held = null;
      this.#hover = null;
      this.#label.setVisible(false);
      return;
    }
    const { spotsLeft, element } = placing;
    this.#title.setText(`Tap ${spotsLeft} ${spotsLeft === 1 ? 'spot' : 'spots'} on the road`);
    this.#bannerBack.setStrokeStyle(3, colorOf(PALETTES[element].glow[1]));

    const at = this.#held === null ? this.#hover : this.#held.at;
    this.#label.setVisible(at !== null);
    if (at === null) return;
    const spot = roadPosition(0, at);
    drawMark(this.#road, spot, reachOf(rules), element, 0, 1, 1);
    this.#label
      .setText(aimLabel(view, at, rules))
      .setPosition(Math.min(1200, Math.max(80, spot.x)), spot.y - LABEL_ABOVE);
  }

  /** The whole road shines in the element, because you can tap anywhere on it. */
  #lightRoad(): void {
    const { delta } = this.#scene.game.loop;
    const change = delta / FADE_MS;
    this.#lit = Math.min(1, Math.max(0, this.#lit + (this.#active ? change : -change)));
    this.#road.clear();
    if (this.#lit === 0) return;
    const [, warm, deep] = PALETTES[this.#element].glow;
    const { graphics } = this.#road;
    graphics.lineStyle(ROAD_WIDTH, colorOf(deep), 0.25 * this.#lit).beginPath();
    LINE.forEach(({ x, y }, i) => (i === 0 ? graphics.moveTo(x, y) : graphics.lineTo(x, y)));
    graphics.strokePath();
    const period = DASH.long + DASH.gap;
    const moved = isCalm() ? 0 : ((this.#scene.time.now / 1000) * DASH.speed) % period;
    for (const side of SIDES) {
      const total = (side.length - 1) * STEP;
      for (let from = moved - period; from < total; from += period) {
        const points = [0, 0.5, 1]
          .map((share) => Math.min(total, Math.max(0, from + share * DASH.long)))
          .map((along) => side[Math.round(along / STEP)])
          .flatMap((point) => (point === undefined ? [] : [[point.x, point.y] as const]));
        this.#road.band(points, [9], deep, this.#lit);
        this.#road.band(points, [4], warm, this.#lit);
      }
    }
  }
}

/** Points every few pixels along a line, moved down by `off`. */
function evenly(line: readonly Point[], off: number): Point[] {
  const points: Point[] = [];
  let travelled = 0;
  line.forEach((to, i) => {
    const from = line[i - 1];
    if (from === undefined) return;
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    while (points.length * STEP <= travelled + length) {
      const share = (points.length * STEP - travelled) / length;
      points.push({
        x: from.x + (to.x - from.x) * share,
        y: from.y + (to.y - from.y) * share + off,
      });
    }
    travelled += length;
  });
  return points;
}
