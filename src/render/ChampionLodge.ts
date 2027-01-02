import type { GameObjects, Scene } from 'phaser';
import type { ChampionForm, DeepReadonly, ElementType, PlayerView, Rules } from '../sim';
import { FINE } from './drawings/fine/set';
import { isCalm } from './effects/calm';
import { drawnStyle } from './fileArt';
import { type Banner, lodgePlan } from './formPlan';
import { addGroundLight } from './groundLight';
import { addIcon, addLandArt, setIcon } from './landArt';
import type { Point } from './map';
import { COLORS, outlinedTextStyle } from './style';

/** From the foot of the lodge to the poles, which stand right of the altar. */
const POLES = { x: 88, y: 4, apart: 42, tall: 96 };
const CLOTH = { width: 34, height: 62, strips: 10 };
/** The sign above the lodge. The same as above a gatherer who waves: there is something new. */
const SIGN = { up: 104, radius: 20, depth: 0.011 };
/** Around the banners and the lodge. */
const LIGHT = { x: 110, width: 150, height: 40 };
/** Like everyone who stands on the land. */
const depthAt = (y: number): number => y / 100_000;
/** The eyes of its skull, from the foot of the lodge, in Beast Cloaks 2. */
const EYES = [
  { x: 1, y: -33, width: 15, height: 9 },
  { x: 15, y: -33, width: 11, height: 8 },
] as const;
/** How long the lodge roars when its eyes open, and when you could buy something for the first time. */
const ROAR_MS = 1_500;
/** What a dark banner and its pole are made of. */
const DARK = { cloth: 0x343844, edge: 0x5b6070, pole: 0x6d4a30 };
const PALE: Record<ElementType, number> = {
  fire: 0xffc08a,
  water: 0xbfeaff,
  earth: 0xd6f09a,
  air: 0xffffff,
};
const TINTS: Record<ChampionForm, number> = { tideShaman: 0xb9dcff, magmaGolem: 0xffc2a0 };

/**
 * The house of your champion. Beside it hangs a banner for each form, which fills while you save.
 * Once you can buy something there, a plus stands above it.
 */
export class ChampionLodge {
  readonly #scene: Scene;
  readonly #foot: Point;
  readonly #art: GameObjects.Sprite;
  readonly #light: GameObjects.Ellipse | GameObjects.Image;
  readonly #cloths: GameObjects.Graphics;
  readonly #front: GameObjects.Graphics;
  readonly #sign: GameObjects.Container;
  readonly #icons: GameObjects.Image[] = [];
  #awake: boolean | null = null;
  /** The last step at which it roared because you could buy it. */
  #called = -1;
  #roarsSince = -Infinity;
  /** When each banner was filled, in milliseconds. */
  readonly #full = new Map<ChampionForm, number>();

  constructor(scene: Scene, foot: Point) {
    this.#scene = scene;
    this.#foot = foot;
    this.#light = addGroundLight(scene, foot.x + LIGHT.x, foot.y, LIGHT.width, LIGHT.height);
    this.#art = addLandArt(scene, 'championLodge').setPosition(foot.x, foot.y);
    this.#cloths = scene.add.graphics().setDepth(depthAt(foot.y));
    this.#front = scene.add.graphics().setDepth(depthAt(foot.y) + 0.000_01);
    const plate = scene.add
      .circle(0, 0, SIGN.radius, COLORS.ready)
      .setStrokeStyle(4, COLORS.highlight);
    const plus = scene.add.text(0, -1, '+', outlinedTextStyle(34)).setOrigin(0.5);
    this.#sign = scene.add.container(foot.x, foot.y - SIGN.up, [plate, plus]).setDepth(SIGN.depth);
  }

  /** Where a tap opens the lodge too, besides the house itself. */
  static readonly banners = { x: 108, y: -44, width: 88, height: 116 } as const;

  update(view: PlayerView, rules: DeepReadonly<Rules>): void {
    const plan = lodgePlan(view, rules);
    const { now } = this.#scene.time;
    const seconds = isCalm() ? 0 : now / 1000;
    const beat = isCalm() ? 0.5 : 0.5 + 0.5 * Math.sin(now / 260);
    if (this.#awake === false && plan.awake) this.#roarsSince = now;
    this.#awake = plan.awake;
    if (plan.canBuy && this.#called < plan.step) {
      this.#called = plan.step;
      this.#roarsSince = now;
    }
    this.#art.setTint(plan.shape === null ? 0xffffff : TINTS[plan.shape]);
    this.#sign.setVisible(plan.canBuy).setY(this.#foot.y - SIGN.up - beat * 6);
    this.#light.setVisible(plan.canBuy).setAlpha(0.35 + 0.35 * beat);

    this.#cloths.clear();
    this.#front.clear();
    plan.banners.forEach((banner, i) => {
      const foot = { x: this.#foot.x + POLES.x + i * POLES.apart, y: this.#foot.y + POLES.y };
      this.#drawBanner(banner, plan.awake, foot, seconds + i * 0.7, now, i);
    });
    for (const icon of this.#icons.slice(plan.banners.length)) icon.setVisible(false);
    if (!plan.awake) this.#drawLids();
    if (plan.shape !== null) this.#drawShape(plan.shape, seconds);
    this.#drawRoar(now);
  }

  #drawBanner(
    { form, element, share }: Banner,
    awake: boolean,
    foot: Point,
    seconds: number,
    now: number,
    index: number,
  ): void {
    const full = awake && share === 1;
    if (!full) this.#full.delete(form);
    else if (!this.#full.has(form)) this.#full.set(form, now);
    // It jumps once when it is filled.
    const age = (now - (this.#full.get(form) ?? -Infinity)) / 450;
    const hop = isCalm() || age >= 1 ? 0 : Math.sin(age * Math.PI) * 9;
    const g = this.#cloths;
    const color = COLORS[element];
    const [x, top] = [foot.x, foot.y - POLES.tall - hop];
    const { width, height, strips } = CLOTH;
    if (full) {
      const glow = 0.5 + 0.5 * Math.sin(seconds * 4);
      g.fillStyle(color, 0.16 + 0.1 * glow).fillEllipse(x, top + 36, 74, 104);
      g.fillStyle(color, 0.22 + 0.1 * glow).fillEllipse(x, top + 36, 56, 84);
    }
    g.fillStyle(DARK.pole, 1)
      .fillRect(x - 3, top - 6, 6, POLES.tall + 6 + hop)
      .fillRect(x - width / 2 - 5, top - 2, width + 10, 6);
    g.fillStyle(0xfdf3dc, 1).fillTriangle(x - 6, top - 5, x + 6, top - 5, x, top - 20);
    // A full one waves much more than the others.
    const waves = full ? 6 : 1.6;
    const aside = (k: number) => Math.sin(seconds * (full ? 5 : 2) - k * 3.4) * waves * k;
    const edge = (k: number): [number, number, number] => {
      const y = top + 3 + height * k;
      return [x - width / 2 + aside(k), x + width / 2 + aside(k), y];
    };
    for (let i = 0; i < strips; i++) {
      const [l1, r1, y1] = edge(i / strips);
      const [l2, r2, y2] = edge((i + 1) / strips);
      // It fills from its tip, so that the last bit is close to the sign.
      const filled = 1 - (i + 0.5) / strips <= share && share > 0;
      const shade = filled ? color : DARK.cloth;
      g.fillStyle(shade, 1)
        .fillTriangle(l1, y1, r1, y1, r2, y2 + 0.6)
        .fillTriangle(l1, y1, r2, y2 + 0.6, l2, y2 + 0.6);
    }
    const [l, r, y] = edge(1);
    const tip = share > 0 ? color : DARK.cloth;
    g.fillStyle(tip, 1)
      .fillTriangle(l, y, l + width / 2, y, l + width / 4, y + 11)
      .fillTriangle(l + width / 2, y, r, y, r - width / 4, y + 11);
    const rim = full ? PALE[element] : DARK.edge;
    g.lineStyle(full ? 4 : 3, rim, 1);
    for (let i = 0; i < strips; i++) {
      const [l1, r1, y1] = edge(i / strips);
      const [l2, r2, y2] = edge((i + 1) / strips);
      g.lineBetween(l1, y1, l2, y2).lineBetween(r1, y1, r2, y2);
    }
    if (share > 0 && share < 1) {
      // Where the colour has come to.
      const [l1, r1, y1] = edge(1 - share);
      g.lineStyle(3, PALE[element], 0.95).lineBetween(l1 + 2, y1, r1 - 2, y1);
    }
    const icon = (this.#icons[index] ??= addIcon(this.#scene, element).setDepth(
      depthAt(this.#foot.y) + 0.000_005,
    ));
    setIcon(icon, element);
    icon
      .setVisible(true)
      .setPosition(x + aside(0.45), top + 3 + height * 0.45)
      .setAlpha(awake ? 1 : 0.45);
  }

  /** It sleeps until the first relic can be bought. */
  #drawLids(): void {
    if (drawnStyle() !== FINE) return;
    const { x, y } = this.#foot;
    for (const eye of EYES) {
      const [ex, ey] = [x + eye.x, y + eye.y];
      this.#front.fillStyle(0xe6d3b2, 1).fillEllipse(ex, ey, eye.width, eye.height);
      this.#front
        .lineStyle(3, 0x4a3324, 1)
        .lineBetween(ex - eye.width / 2 + 1, ey + 1, ex + eye.width / 2 - 1, ey + 2);
    }
  }

  /** What its form brings to the house: fire on the roof, or a wave that plays around it. */
  #drawShape(shape: ChampionForm, seconds: number): void {
    const { x, y } = this.#foot;
    const g = this.#front;
    if (shape === 'magmaGolem') {
      for (const [dx, up, size, k] of [
        [-30, 46, 1, 0],
        [34, 48, 0.85, 1.7],
        [-44, 20, 0.6, 3.1],
      ] as const) {
        const tall = (26 + 6 * Math.sin(seconds * 9 + k)) * size;
        const lean = Math.sin(seconds * 6 + k) * 4;
        for (const [share, color] of [
          [1, 0xe4482a],
          [0.7, 0xff9a2a],
          [0.4, 0xfff0b0],
        ] as const) {
          const wide = 10 * size * share;
          g.fillStyle(color, 1).fillTriangle(
            x + dx - wide,
            y - up,
            x + dx + wide,
            y - up,
            x + dx + lean * share,
            y - up - tall * share,
          );
          g.fillEllipse(x + dx, y - up, wide * 2, wide * 1.3);
        }
      }
      return;
    }
    for (let i = 0; i < 12; i++) {
      const k = i / 11;
      const swell = Math.sin(seconds * 3 + i * 0.9) * 4;
      const size = 15 - Math.abs(k - 0.5) * 8;
      const px = x - 50 + 84 * k;
      g.fillStyle(0x2f86dc, 1).fillEllipse(px, y + 2, size * 1.6, size * 1.2 + swell);
      g.fillStyle(0x6fc0f5, 1).fillEllipse(px, y - 1 - swell / 2, size * 1.1, size * 0.7);
      g.fillStyle(0xf1fcff, 1).fillCircle(px + 3, y - 5 - swell, 3);
    }
  }

  #drawRoar(now: number): void {
    const t = (now - this.#roarsSince) / ROAR_MS;
    if (t < 0 || t >= 1) return;
    const { x, y } = this.#foot;
    const g = this.#front;
    for (const delay of isCalm() ? [0] : [0, 0.16, 0.32]) {
      const wave = (t - delay) / (1 - delay);
      if (wave <= 0) continue;
      const wide = 60 + 230 * Math.sqrt(wave);
      g.lineStyle(12 * (1 - wave) + 1, COLORS.highlight, 1 - wave);
      g.strokeEllipse(x, y - 32, wide, wide * 0.6);
    }
    const flare = Math.max(0, 1 - t * 1.6);
    for (const eye of EYES) {
      g.fillStyle(0x8fe0ff, 0.5 * flare).fillEllipse(x + eye.x, y + eye.y, 34, 22);
      g.fillStyle(0xffffff, flare).fillEllipse(x + eye.x, y + eye.y, eye.width, eye.height);
    }
  }
}
