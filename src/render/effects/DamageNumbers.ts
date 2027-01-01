import type { GameObjects, Scene } from 'phaser';
import type { BlowTone } from './blows';
import { isCalm } from './calm';
import {
  addBlows,
  ageNumbers,
  type DamageNumber,
  DIGIT_WIDTH,
  type Landed,
  MOST_NUMBERS,
  poseOf,
} from './numberPlan';

/** Above the units and their bars, and below the row with your powers. */
const DEPTH = 0.24;
const DIGITS = 'damage-digits';
/** Height of a drawn digit, twice as large as the largest number. */
const DRAWN = 116;
/** The ragged burst behind a strong blow, in texture pixels. */
const BURST = 300;
const CELL = { width: 112, height: 150 };
const INK = '#14161c';
const TONES: Record<BlowTone, number> = {
  plain: 0xf6eedc,
  gold: 0xffc933,
  fire: 0xff9a4d,
  water: 0x7fcdff,
  earth: 0xb4e35c,
  air: 0xd2fff4,
};

interface Shown {
  box: GameObjects.Container;
  burst: GameObjects.Image;
  digits: GameObjects.Image[];
}

/** Numbers that are knocked out of whoever you hit. `numberPlan.ts` says how they move. */
export class DamageNumbers {
  readonly #scene: Scene;
  /** Reused for every number. */
  readonly #shown: Shown[] = [];
  #numbers: DamageNumber[] = [];
  /** Testing mode can hide them. */
  visible = true;

  constructor(scene: Scene) {
    this.#scene = scene;
    drawDigits(scene);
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
    for (let i = 0; i < MOST_NUMBERS; i++) {
      const number = numbers[i];
      if (number === undefined) this.#shown[i]?.box.setVisible(false);
      else this.#show((this.#shown[i] ??= this.#create()), number);
    }
  }

  #create(): Shown {
    const burst = this.#scene.make.image({ key: DIGITS, frame: 'burst' }, false);
    return { box: this.#scene.add.container(0, 0, [burst]).setDepth(DEPTH), burst, digits: [] };
  }

  #show({ box, burst, digits }: Shown, number: DamageNumber): void {
    const { x, y, scale, angle, alpha, burst: spread } = poseOf(number, isCalm());
    const text = String(number.amount);
    const look = number.size === 'huge' ? 'rough' : 'plain';
    // Wider for longer numbers, and always turned another way.
    const size = 0.75 + 0.75 * Math.sqrt(spread);
    burst
      .setVisible(spread < 1)
      .setTint(TONES[number.tone])
      .setAlpha(1 - spread * spread)
      .setAngle(number.amount * 47)
      .setScale((size * (1 + text.length * 0.35)) / scale);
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
        .setTint(TONES[number.tone]);
    }
    box
      .setVisible(true)
      .setPosition(x, y)
      .setScale((number.height / DRAWN) * scale)
      .setAngle(angle)
      .setAlpha(alpha);
  }
}

/** White digits with a dark edge, so that a tint only changes their inside. */
function drawDigits({ textures }: Scene): void {
  if (textures.exists(DIGITS)) return;
  const texture = textures.createCanvas(DIGITS, CELL.width * 10, CELL.height * 2 + BURST);
  if (texture === null) return;
  const g = texture.getContext();
  g.font = `900 ${DRAWN}px system-ui, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  (['plain', 'rough'] as const).forEach((look, row) => {
    for (let i = 0; i < 10; i++) {
      const digit = String(i);
      const x = (i + 0.5) * CELL.width;
      const y = row * CELL.height + CELL.height / 2 + DRAWN * 0.36;
      g.strokeStyle = INK;
      g.lineJoin = 'round';
      g.lineWidth = look === 'rough' ? 20 : 18;
      g.strokeText(digit, x, y);
      if (look === 'rough') {
        // Short, wide strokes stick out of the edge like splinters.
        g.lineJoin = 'miter';
        g.lineWidth = 32;
        g.setLineDash([7, 12]);
        g.strokeText(digit, x, y);
        g.setLineDash([]);
      }
      const light = g.createLinearGradient(0, y - DRAWN * 0.72, 0, y);
      light.addColorStop(0, '#ffffff');
      light.addColorStop(0.55, '#ffffff');
      light.addColorStop(1, look === 'rough' ? '#d98a5a' : '#cfc8bd');
      g.fillStyle = light;
      g.fillText(digit, x, y);
      texture.add(`${look}${digit}`, 0, i * CELL.width, row * CELL.height, CELL.width, CELL.height);
    }
  });
  drawBurst(g, BURST / 2, CELL.height * 2 + BURST / 2);
  texture.add('burst', 0, 0, CELL.height * 2, BURST, BURST);
  texture.refresh();
}

/**
 * Splinters that fly out from behind a number. Thin, and dark at their edge, so that they don't
 * count as a flash.
 */
function drawBurst(g: CanvasRenderingContext2D, x: number, y: number): void {
  const spikes = 13;
  for (let i = 0; i < spikes; i++) {
    const angle = ((i + ((i * 7) % 5) * 0.09) / spikes) * Math.PI * 2;
    const far = BURST * (0.33 + ((i * 5) % 7) * 0.022);
    const near = BURST * 0.19;
    const wide = 0.055 + ((i * 3) % 4) * 0.012;
    g.beginPath();
    g.moveTo(x + Math.cos(angle - wide) * near, y + Math.sin(angle - wide) * near);
    g.lineTo(x + Math.cos(angle) * far, y + Math.sin(angle) * far);
    g.lineTo(x + Math.cos(angle + wide) * near, y + Math.sin(angle + wide) * near);
    g.closePath();
    g.strokeStyle = INK;
    g.lineWidth = 7;
    g.lineJoin = 'round';
    g.stroke();
    g.fillStyle = '#ffffff';
    g.fill();
  }
}
