import { type GameObjects, Math as PhaserMath, type Scene } from 'phaser';
import type { ElementType } from '../../sim';
import { isCalm } from './calm';
import type { Point } from '../map';
import { COLORS } from '../style';
import {
  addBlows,
  ageNumbers,
  burstOf,
  colorPart,
  type Burst,
  type DamageNumber,
  DIGIT_WIDTH,
  type Landed,
  MOST_NUMBERS,
  poseOf,
} from './numberPlan';

/** Above the units and their bars, and below the row with your powers. */
const DEPTH = 0.24;
const DIGITS = 'damage-digits';
/** Height of a drawn digit. */
const DRAWN = 116;
const CELL = { width: 112, height: 150 };
const INK = '#14161c';
/** By the element that did most of the damage. Gold is everything without one. */
const TONES: Record<ElementType | 'gold', number> = {
  gold: 0xffcf3a,
  fire: 0xff7f38,
  water: 0x5cbcff,
  earth: 0xa6e04c,
  air: 0xd8fff6,
};
/** The tips of a burst, and how far it goes in between, as a share. */
const SPIKES = { count: 11, between: 0.56, edge: 7 };

interface Shown {
  box: GameObjects.Container;
  digits: GameObjects.Image[];
}

/** Numbers that are knocked out of whoever you hit. `numberPlan.ts` says how they move. */
export class DamageNumbers {
  readonly #scene: Scene;
  /** Behind all numbers. */
  readonly #bursts: GameObjects.Graphics;
  /** Reused for every number. */
  readonly #shown: Shown[] = [];
  #numbers: DamageNumber[] = [];
  /** Testing mode can hide them. */
  visible = true;

  constructor(scene: Scene) {
    this.#scene = scene;
    drawDigits(scene);
    this.#bursts = scene.add.graphics({ lineJoin: 'round' }).setDepth(DEPTH - 0.0001);
  }

  add(blows: readonly Landed[]): void {
    if (blows.length > 0) this.#numbers = addBlows(this.#numbers, blows, Math.random);
  }

  /** Call before this frame's blows are added, so that they start at their largest. */
  age(elapsed: number): void {
    this.#numbers = ageNumbers(this.#numbers, elapsed);
  }

  draw(): void {
    const numbers = this.visible ? this.#numbers : [];
    this.#bursts.clear();
    for (let i = 0; i < MOST_NUMBERS; i++) {
      const number = numbers[i];
      if (number === undefined) this.#shown[i]?.box.setVisible(false);
      else this.#show((this.#shown[i] ??= this.#create()), number);
    }
  }

  #create(): Shown {
    return { box: this.#scene.add.container(0, 0).setDepth(DEPTH), digits: [] };
  }

  #show({ box, digits }: Shown, number: DamageNumber): void {
    const { x, y, scale, angle, alpha } = poseOf(number, isCalm());
    const color = TONES[colorPart(number)];
    const burst = burstOf(number, isCalm());
    if (burst !== null) this.#burst({ x, y }, burst, number.side, color);
    const text = String(number.amount);
    const look = number.size === 'huge' ? 'heavy' : 'plain';
    for (let i = 0; i < Math.max(text.length, digits.length); i++) {
      let digit = digits[i];
      if (digit === undefined) {
        digit = this.#scene.make.image({ key: DIGITS }, false);
        digits.push(digit);
        box.add(digit);
      }
      const character = text[i];
      digit.setVisible(character !== undefined);
      if (character === undefined) continue;
      digit
        .setFrame(`${look}${character}`)
        .setX((i - (text.length - 1) / 2) * DRAWN * DIGIT_WIDTH)
        .setTint(color);
    }
    box
      .setVisible(true)
      .setPosition(x, y)
      .setScale((number.height / DRAWN) * scale)
      .setAngle(angle)
      .setAlpha(alpha);
  }

  /** A jagged star. `turn` lets those to the left and right look different. */
  #burst({ x, y }: Point, { reach, alpha }: Burst, turn: number, color: number): void {
    const points = Array.from({ length: SPIKES.count * 2 }, (_, i) => {
      const angle = turn * 0.3 + (i * Math.PI) / SPIKES.count;
      // Every other tip is shorter.
      const far = i % 2 === 1 ? SPIKES.between : i % 4 === 0 ? 1 : 0.82;
      return new PhaserMath.Vector2(
        x + Math.cos(angle) * reach * far * 1.25,
        y + Math.sin(angle) * reach * far * 0.8,
      );
    });
    this.#bursts
      .lineStyle(SPIKES.edge, COLORS.shade, alpha)
      .strokePoints(points, true, true)
      .fillStyle(color, 0.75 * alpha)
      .fillPoints(points, true);
  }
}

/** White digits with a dark edge, so that a tint only changes their inside. */
function drawDigits({ textures }: Scene): void {
  if (textures.exists(DIGITS)) return;
  const texture = textures.createCanvas(DIGITS, CELL.width * 10, CELL.height * 2);
  if (texture === null) return;
  const g = texture.getContext();
  g.font = `900 ${DRAWN}px system-ui, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  (['plain', 'heavy'] as const).forEach((look, row) => {
    for (let i = 0; i < 10; i++) {
      const digit = String(i);
      const x = (i + 0.5) * CELL.width;
      const y = row * CELL.height + CELL.height / 2 + DRAWN * 0.36;
      g.strokeStyle = INK;
      g.lineJoin = 'round';
      g.lineWidth = look === 'heavy' ? 24 : 18;
      g.strokeText(digit, x, y);
      const light = g.createLinearGradient(0, y - DRAWN * 0.72, 0, y);
      light.addColorStop(0, '#ffffff');
      light.addColorStop(0.55, '#ffffff');
      light.addColorStop(1, look === 'heavy' ? '#d98a5a' : '#cfc8bd');
      g.fillStyle = light;
      g.fillText(digit, x, y);
      texture.add(`${look}${digit}`, 0, i * CELL.width, row * CELL.height, CELL.width, CELL.height);
    }
  });
  texture.refresh();
}
