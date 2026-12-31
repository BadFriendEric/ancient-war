import {
  type DeepReadonly,
  type ElementType,
  losesTo,
  type Power,
  powerId,
  type PowerId,
} from '../../../sim';
import type { Point } from '../../drawings/draw';
import { FOUR, PALETTES } from '../../drawings/drawFigure';
import { boltPoints } from '../../drawings/evolving';
import { AIR_BOLT, WILD } from '../../drawings/pieces';
import { scatter } from '../../drawings/clash';
import type { Brush } from './Brush';
import type { Stamps } from './Stamps';
import { ease, GROUND, part } from './story';

const TAU = Math.PI * 2;
interface Show {
  brush: Brush;
  /** The middle of the champion. */
  x: number;
  /** 1 if it faces right, and -1 if it faces left. */
  side: 1 | -1;
  /** From 0 to 1, how much of it has appeared. */
  k: number;
  time: number;
  /** Hot, warm and deep: the colours of its element, or violet for a wild card. */
  light: readonly [string, string, string];
  element: ElementType;
}

/** The gold of every Devotion. */
const GOLDEN = ['#fffbe6', '#f6cf5a', '#a06a1c'] as const;
/** The three layers of anything that glows, from its edge to its core. */
const layers = ([hot, warm, deep]: readonly [string, string, string]) =>
  [
    [1, deep],
    [0.62, warm],
    [0.28, hot],
  ] as const;

/** The ground bursts in three places, one after another, again and again. */
function eruptions({ brush, x, k, time, light }: Show): void {
  [-190, 190, 0].forEach((off, i) => {
    const n = (time * 0.75 + 1 - i * 0.28) % 1;
    const high = Math.min(1, n * 5) * (1 - n * n) * k;
    for (const [size, color] of layers(light)) {
      for (const side of [-1, 0, 1]) {
        const tall = (side === 0 ? 350 : 220) * (0.5 + size * 0.5) * high;
        const px = x + off + side * 34 * size;
        const sway = Math.sin(time * 9 + i + side) * 10;
        brush.ribbon(
          [
            [px, GROUND + 4],
            [px + side * 12, GROUND - tall * 0.45],
            [px + side * 30 + sway, GROUND - tall],
          ],
          [58 * size, 62 * size, 1],
          color,
        );
      }
    }
    // Stones are thrown out, and fall.
    for (let stone = 0; stone < 7; stone++) {
      const dx = (scatter(stone + i * 9) - 0.5) * 360;
      const y = GROUND - (380 + scatter(stone * 3) * 180) * n + 420 * n * n;
      const r = (6 + scatter(stone * 5) * 7) * k * (1 - n);
      brush.shape(
        [
          [x + off + dx * n - r, y],
          [x + off + dx * n, y - r],
          [x + off + dx * n + r, y + r * 0.4],
          [x + off + dx * n - r * 0.2, y + r],
        ],
        stone % 2 ? light[2] : '#4a2a26',
      );
    }
  });
}

/**
 * Lightning falls around it, blue and white. Slow, so that even both champions together have fewer
 * than three new bolts in a second.
 */
function lightnings({ brush, x, k, time, light }: Show): void {
  // The cloud it comes from.
  for (let i = 0; i < 9; i++) {
    const r = 46 + scatter(i * 3) * 26;
    const y = 74 + (i % 2) * 14 + Math.sin(time * 2 + i) * 4;
    brush.disc(x + (i - 4) * 58, y, r * k, r * 0.62 * k, i % 2 ? '#2a3a4e' : '#3a4e62', 0.95 * k);
  }
  [-210, -120, 128, 214].forEach((off, i) => {
    const beat = time * 0.35 + i * 0.25;
    const n = beat % 1;
    const alpha = k * (n < 0.62 ? 1 : 1 - (n - 0.62) / 0.38);
    const points = boltPoints([x + off * 0.7, 96], [x + off, GROUND], i * 5 + Math.floor(beat));
    for (const [size, color] of layers(AIR_BOLT)) brush.band(points, [24 * size], color, alpha);
    brush.disc(x + off, GROUND, 54 * k, 11 * k, light[1], alpha * 0.7);
  });
}

/** The wind of its own nature whirls around it. */
function whirl({ brush, x, k, time, light }: Show): void {
  for (let i = 0; i < 6; i++) {
    const y = GROUND - 14 - i * 56 * k;
    const r = (110 + i * 34) * k;
    const turn = time * 4 + i * 0.9;
    for (const [size, color] of layers(light)) {
      for (const half of [0, Math.PI]) {
        brush.arc(x, y, [r, r * 0.24], [turn + half, turn + half + 2.2], 20 * size, color);
      }
    }
  }
}

/** Great stones grow out of the ground on both sides of it, and small ones float. */
function stones({ brush, x, k, time, light: [hot, warm, deep] }: Show): void {
  for (let i = 0; i < 8; i++) {
    const side = i % 2 ? 1 : -1;
    const row = Math.floor(i / 2);
    const px = x + side * (82 + row * 46);
    const tall = (290 - row * 52 + scatter(i) * 30) * ease(k * 1.3 - row * 0.1);
    const w = 25 - row * 2;
    const top: Point = [px + side * 18, GROUND - tall];
    brush.shape(
      [
        [px - w, GROUND + 4],
        [px - w * 0.8, GROUND - tall * 0.8],
        top,
        [px + w, GROUND - tall * 0.7],
        [px + w, GROUND + 4],
      ],
      '#4a4f42',
    );
    brush.shape(
      [[px - w * 0.8, GROUND - tall * 0.8], top, [px + w * 0.1, GROUND - tall * 0.62]],
      '#8d8c78',
    );
    // Light in its cracks.
    const crack: Point[] = [
      [px - w * 0.3, GROUND - tall * 0.62],
      [px + w * 0.25, GROUND - tall * 0.44],
      [px - w * 0.2, GROUND - tall * 0.3],
      [px + w * 0.1, GROUND - tall * 0.08],
    ];
    brush.band(crack, [9, 8, 7, 2], deep);
    brush.band(crack, [4, 3, 3, 1], hot);
  }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + time * 0.7;
    const [cx, cy, r] = [x + Math.cos(a) * 235, 205 + Math.sin(a) * 80, 13 * k];
    brush.shape(
      [
        [cx - r, cy],
        [cx - r * 0.3, cy - r],
        [cx + r, cy - r * 0.4],
        [cx + r * 0.5, cy + r],
      ],
      i % 2 ? warm : deep,
    );
  }
}

/** An army behind it raises its spears, two at a time out of one light. */
function army({ brush, x, k, time, light: [hot, warm, deep] }: Show): void {
  for (let i = 0; i < 12; i++) {
    const pair = Math.floor(i / 2) - 2.5;
    const apart = (i % 2 ? 1 : -1) * 17 * ease(k * 2 - 0.6);
    const px = x + pair * 78 + apart * 0.5;
    const tip = x + pair * 82 + apart;
    const up = 182 + (Math.floor(i / 2) % 3) * 30 + Math.sin(time * 5 + i) * 5;
    const top = GROUND - up * ease(k * 1.4 - (Math.floor(i / 2) % 4) * 0.09);
    brush.band(
      [
        [px, GROUND],
        [tip, top],
      ],
      [6, 5],
      deep,
    );
    brush.shape(
      [
        [tip - 8, top + 4],
        [tip, top - 26],
        [tip + 8, top + 4],
      ],
      hot,
    );
    if (i % 3 !== 1) continue;
    const wave = Math.sin(time * 7 + i) * 4;
    brush.shape(
      [
        [px + 5, top + 48],
        [px + 4, top + 12],
        [px + 40, top + 18 + wave],
        [px + 30, top + 32],
        [px + 42, top + 46],
      ],
      warm,
    );
  }
}

/** All four elements flow in, and leaves whirl around. */
function harvest({ brush, x, k, time, light: [, warm, deep] }: Show, rings: number): void {
  FOUR.forEach((name, i) => {
    for (let lane = 0; lane < rings; lane++) {
      const a = time * 2.6 + (i / 4) * TAU + lane * 0.5;
      const r = (205 + (rings - 2) * 40 - lane * 45) * (1.25 - 0.35 * ease(k));
      const points = Array.from({ length: 6 }, (_, n): Point => {
        const b = a - n * 0.24;
        return [x + Math.cos(b) * r, 250 + Math.sin(b) * r * 0.62];
      });
      brush.ribbon(points, [18, 15, 11, 8, 4, 1], PALETTES[name].glow[lane % 2 ? 0 : 1]);
    }
  });
  for (let i = 0; i < rings * 8; i++) {
    const n = (time * 0.7 + i / (rings * 8)) % 1;
    const a = i * 2.4 + n * 3;
    const [cx, cy] = [x + Math.cos(a) * (190 - n * 120), GROUND - n * 330];
    const [c, s] = [Math.cos(a) * 9, Math.sin(a) * 9];
    brush.shape(
      [
        [cx - c, cy - s],
        [cx + s * 0.55, cy - c * 0.55],
        [cx + c * 1.1, cy + s * 1.1],
        [cx - s * 0.55, cy + c * 0.55],
      ],
      i % 2 ? warm : deep,
    );
  }
}

/** Its call rolls over the land in waves, and lifts everyone up. */
function call({ brush, x, k, time, light: [hot, warm, deep] }: Show): void {
  for (let i = 0; i < 4; i++) {
    const n = (time * 0.8 + i / 4) % 1;
    const r = (80 + 250 * n) * ease(k);
    const alpha = Math.sin(n * Math.PI);
    brush.arc(x, 235, [r, r], [-Math.PI * 0.94, -Math.PI * 0.06], 24 * (1 - n * 0.5), deep, alpha);
    brush.arc(x, 235, [r, r], [-Math.PI * 0.9, -Math.PI * 0.1], 11 * (1 - n * 0.5), warm, alpha);
  }
  for (let i = 0; i < 10; i++) {
    const n = (time * 0.6 + scatter(i * 3)) % 1;
    const [cx, cy] = [x + (i - 4.5) * 48, GROUND - 20 - n * 230];
    const size = 17 * Math.sin(n * Math.PI) * k;
    // Arrows that point up.
    for (const [off, color] of [
      [0, warm],
      [size * 0.9, hot],
    ] as const) {
      brush.band(
        [
          [cx - size, cy + size * 0.7 + off],
          [cx, cy - size * 0.3 + off],
          [cx + size, cy + size * 0.7 + off],
        ],
        [size * 0.5],
        color,
      );
    }
  }
}

/** Its own strength burns around it like a pyre. */
function pyre({ brush, x, k, time, light: [hot, warm, deep] }: Show): void {
  for (const [size, color] of [
    [1, deep],
    [0.72, warm],
    [0.42, hot],
  ] as const) {
    for (let i = 0; i < 9; i++) {
      const off = (i - 4) / 4;
      const tall = (330 - Math.abs(off) * 150 + ((i * 61) % 50)) * size * ease(k);
      const sway = Math.sin(time * 8 + i * 1.7) * 14;
      const px = x + off * 185 * (0.7 + size * 0.3);
      brush.ribbon(
        [
          [px, GROUND + 4],
          [px + off * 26, GROUND - tall * 0.4],
          [px + sway - off * 12, GROUND - tall * 0.72],
          [px - off * 44 + sway * 1.6, GROUND - tall * (1 + 0.05 * Math.sin(time * 11 + i))],
        ],
        [64 * size, 74 * size, 36 * size, 1],
        color,
      );
    }
  }
}

/** Horns and dust of a whole herd charge past it. */
function herd({ brush, x, side, k, time, light: [hot, warm, deep] }: Show): void {
  for (let i = 0; i < 12; i++) {
    const n = (time * 0.9 + scatter(i * 5)) % 1;
    const size = 0.7 + scatter(i) * 0.75;
    const px = x + side * (n * 520 - 280);
    const py = GROUND - 26 - (i % 4) * 46 - Math.abs(Math.sin(time * 9 + i)) * 20;
    const alpha = Math.sin(n * Math.PI) * k;
    // Speed, then a head that is all horns.
    brush.band(
      [
        [px - side * 150 * size, py + 14],
        [px, py],
      ],
      [1, 46 * size],
      i % 2 ? deep : warm,
      alpha * 0.8,
    );
    for (const [reach, color] of [
      [1, warm],
      [0.6, hot],
    ] as const) {
      const at = (dx: number, dy: number): Point => [px + side * dx * size, py + dy * size];
      brush.ribbon(
        [at(-8, 4), at(26, 12), at(56, -8), at(56 + 6 * reach, -44 * reach)],
        [30 * reach, 22 * reach, 13 * reach, 1],
        color,
        alpha,
      );
    }
  }
}

/** A golden ring closes around it, and what used to beat it breaks against that. */
function shield({ brush, x, k, time, element }: Show): void {
  const foe = layers(PALETTES[losesTo(element)].glow);
  const r = 212 * (1.5 - 0.5 * ease(k));
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const lift = (i - 2.5) * 0.3;
      const n = (time * 1.3 + i * 0.37) % 1;
      const at = (out: number, turn: number): Point => [
        x + side * Math.cos(lift + turn) * out,
        240 + Math.sin(lift + turn) * out,
      ];
      const bend = (lift >= 0 ? 1 : -1) * 0.2;
      for (const [size, color] of foe) {
        const path = [
          at(r + 170 - n * 40, 0),
          at(r + 70, 0),
          at(r + 14, bend * 0.4),
          at(r + 44, bend),
        ];
        brush.ribbon(path, [2, 26 * size, 20 * size, 1], color, k);
      }
    }
  }
  for (const [size, color] of layers(GOLDEN)) {
    brush.arc(x, 240, [r, r], [-Math.PI * 1.2, Math.PI * 0.2], 24 * size, color, k);
  }
  // Light runs along it.
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI * 1.15 + ((time * 0.35 + i / 5) % 1) * Math.PI * 1.3;
    brush.disc(x + Math.cos(a) * r, 240 + Math.sin(a) * r, 9 * k, 9 * k, GOLDEN[0]);
  }
}

/** Water rises from the ground and closes every wound. */
function spring({ brush, x, k, time, light: [hot, warm, deep] }: Show): void {
  for (let i = 0; i < 7; i++) {
    const off = i - 3;
    const tall = (300 - Math.abs(off) * 48) * ease(k * 1.3 - Math.abs(off) * 0.08);
    const wave = (n: number) => Math.sin(time * 5 + i * 1.4 - n * 3) * 15 * n;
    const path = [0, 0.35, 0.7, 1].map((n): Point => [
      x + off * (34 + n * 24) + wave(n),
      GROUND + 4 - tall * n,
    ]);
    // It curls over at the top.
    path.push([x + off * 58 + Math.sign(off || 1) * 40, GROUND - tall * 0.9]);
    for (const [size, color] of [
      [1, deep],
      [0.6, warm],
      [0.22, hot],
    ] as const) {
      brush.ribbon(path, [40 * size, 34 * size, 30 * size, 22 * size, 2], color);
    }
  }
  for (let i = 0; i < 12; i++) {
    const n = (time * 0.7 + scatter(i * 7)) % 1;
    const r = 8 * Math.sin(n * Math.PI) * k;
    brush.disc(x + (scatter(i * 3) - 0.5) * 430, GROUND - n * 330, r, r * 1.35, i % 2 ? hot : warm);
  }
}

/** True Nature: its element, as large as it can be. */
const NATURES: Record<ElementType, (show: Show) => void> = {
  fire: pyre,
  water: spring,
  earth: stones,
  air: whirl,
};

const SHOWS: Record<PowerId, (show: Show) => void> = {
  twinBirth: army,
  unbowed: shield,
  trueNature: (show) => {
    NATURES[show.element](show);
  },
  eruption: eruptions,
  sacredSprings: spring,
  stampede: herd,
  skysWrath: lightnings,
  earlyWisdom: (show) => {
    harvest(show, 2);
  },
  sixthSoul: call,
  reforge: (show) => {
    harvest(show, 3);
  },
};

/** What a choice looks like, behind the champion who made it. Every power has its own shape. */
export function drawPower(
  brush: Brush,
  glows: Stamps,
  power: DeepReadonly<Power>,
  x: number,
  side: 1 | -1,
  k: number,
  time: number,
): void {
  if (k <= 0) return;
  const element = power.kind === 'wildCard' ? null : power.element;
  const light = element === null ? WILD : PALETTES[element].glow;
  glows.glow(x, 230, 280, 280, light[1], 0.75 * part(k, 0, 0.6));
  SHOWS[powerId(power)]({ brush, x, side, k, time, light, element: element ?? 'fire' });
}
