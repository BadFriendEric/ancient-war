import type { PowerId } from '../../../sim';
import type { Point } from '../../drawings/draw';
import { BONE, FOUR, PALETTES } from '../../drawings/drawFigure';
import { scatter } from '../../drawings/clash';
import type { Brush } from './Brush';
import type { Stamps } from './Stamps';
import { ease, GROUND, part } from './story';

const TAU = Math.PI * 2;
/** Hot, warm and deep, close to the colour of its card. */
const LIGHT: Record<PowerId, readonly [string, string, string]> = {
  twinBirth: ['#fff8d6', '#f6cf5a', '#c98a1c'],
  unbowed: ['#fffdf2', '#e9d6ab', '#a07f52'],
  trueNature: ['#ffe9d8', '#ff7a55', '#d02f2a'],
  eruption: ['#fff0b0', '#ffb02c', '#ff5410'],
  sacredSprings: ['#e8feff', '#62d4ff', '#1f7ff0'],
  stampede: ['#fff0d8', '#e8ac74', '#9c5a30'],
  skysWrath: ['#ffffff', '#c8f0e4', '#6fb8b0'],
  earlyWisdom: ['#f4ffc8', '#b4e84e', '#5f9c2c'],
  sixthSoul: ['#effff0', '#7fe08c', '#2f9c50'],
  reforge: ['#fff0b0', '#ffb02c', '#ff5410'],
};

interface Show {
  brush: Brush;
  /** The middle of the champion. */
  x: number;
  /** 1 if it faces right, and -1 if it faces left. */
  side: 1 | -1;
  /** From 0 to 1, how much of it has appeared. */
  k: number;
  time: number;
  light: readonly [string, string, string];
}

/** A crown of blades: one great blow. */
function blades({ brush, x, k, time, light: [hot, warm, deep] }: Show): void {
  for (const [size, color] of [
    [1, deep],
    [0.74, warm],
    [0.42, hot],
  ] as const) {
    for (let i = 0; i < 11; i++) {
      const a = -Math.PI / 2 + (i - 5) * 0.34;
      const long = (235 + (i % 2) * 80 + Math.sin(time * 9 + i) * 10) * size * ease(k);
      const [dx, dy, w] = [Math.cos(a), Math.sin(a), 19 * size];
      brush.shape(
        [
          [x - dy * w, 235 + dx * w],
          [x + dx * long, 235 + dy * long],
          [x + dy * w, 235 - dx * w],
        ],
        color,
      );
    }
  }
}

/** An army behind it raises its spears and banners. */
function army({ brush, x, k, time, light: [hot, warm, deep] }: Show): void {
  for (let i = 0; i < 12; i++) {
    const px = x + (i - 5.5) * 38;
    const tip = px + (i - 5.5) * 2;
    const up = 182 + (i % 3) * 30 + Math.sin(time * 5 + i) * 5;
    const top = GROUND - up * ease(k * 1.4 - (i % 4) * 0.09);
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

/** Plates of bone close around it. */
function shell({ brush, x, k, time, light: [hot, warm, deep] }: Show): void {
  const far = 1.7 - 0.7 * ease(k);
  brush.arc(x, 245, [212 * far, 212 * far], [-Math.PI * 1.1, Math.PI * 0.1], 10, hot, 0.9);
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (i - 4) * 0.4;
    const [dx, dy] = [Math.cos(a), Math.sin(a)];
    const r = (212 + Math.sin(time * 4 + i) * 5) * far;
    const at = (out: number, across: number): Point => [
      x + dx * (r + out) - dy * across,
      245 + dy * (r + out) + dx * across,
    ];
    const plate = (size: number): Point[] => [
      at(-44 * size, -24 * size),
      at(20 * size, -40 * size),
      at(62 * size, 0),
      at(20 * size, 40 * size),
      at(-44 * size, 24 * size),
    ];
    brush.shape(plate(1), deep);
    brush.shape(plate(0.84), i % 2 ? warm : BONE);
    brush.band([at(-24, 0), at(38, 0)], [9, 2], deep);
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

const SHOWS: Record<PowerId, (show: Show) => void> = {
  twinBirth: army,
  unbowed: shell,
  trueNature: pyre,
  eruption: blades,
  sacredSprings: spring,
  stampede: herd,
  skysWrath: blades,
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
  power: PowerId,
  x: number,
  side: 1 | -1,
  k: number,
  time: number,
): void {
  if (k <= 0) return;
  const light = LIGHT[power];
  glows.glow(x, 230, 280, 280, light[1], 0.75 * part(k, 0, 0.6));
  SHOWS[power]({ brush, x, side, k, time, light });
}
