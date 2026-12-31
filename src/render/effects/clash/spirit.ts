import type { PlayerId } from '../../../sim';
import { lerp, type Point } from '../../drawings/draw';
import { TRIBES } from '../../drawings/drawFigure';
import type { Brush } from './Brush';

// The light of an awakened champion, in the units of its head. Yours is smooth, the enemy's jagged.

const BEAMS: readonly (readonly Point[])[] = [
  [
    [10, -56],
    [44, -80],
    [70, -104],
    [62, -142],
    [88, -186],
  ],
  [
    [62, -98],
    [96, -108],
    [122, -150],
  ],
  [
    [64, -132],
    [92, -142],
    [106, -176],
  ],
  [
    [30, -70],
    [70, -70],
    [98, -92],
  ],
];

/** A second, larger crown of antlers, made of light. */
export function drawCrown(brush: Brush, player: PlayerId, power: number, time: number): void {
  if (power <= 0) return;
  const [hot, warm, deep] = TRIBES[player];
  const grown = 0.45 + 0.55 * power;
  for (const side of [-1, 1]) {
    BEAMS.forEach((beam, b) => {
      const path = beam.map(([x, y], i): Point => {
        const sway =
          player === 0
            ? Math.sin(time * 4 + i * 1.3 + b) * 3
            : (i % 2 ? 7 : -7) + Math.sin(time * 9 + i + b) * 1.5;
        return [
          2.4 + side * (x * grown + (i > 0 ? sway : 0)) * 1.1,
          -57.6 + (y + 56) * grown * 1.1,
        ];
      });
      const thick = b === 0 ? 1.1 : 0.77;
      for (const [width, color, alpha] of [
        [24, deep, 0.35],
        [13, warm, 0.6],
        [4.5, hot, 0.95],
      ] as const) {
        const widths = path.map((_, i) => width * thick * (1 - (0.6 * i) / (path.length - 1)));
        if (player === 0) brush.ribbon(path, widths, color, alpha * power);
        else brush.band(path, widths, color, alpha * power);
      }
    });
  }
}

const TONGUES = 10;
/** A mane of spirit fire that streams back from the head. */
export function drawBlaze(
  brush: Brush,
  player: PlayerId,
  power: number,
  time: number,
  wind: number,
): void {
  if (power <= 0) return;
  const [hot, warm, deep] = TRIBES[player];
  for (const [layer, [size, color]] of [
    [1, deep] as const,
    [0.74, warm] as const,
    [0.42, hot] as const,
  ].entries()) {
    const alpha = 0.95 * Math.min(1, power * 1.5);
    for (let i = 0; i < TONGUES; i++) {
      const a = 2 + i * 0.27;
      const flicker = 1 + 0.16 * Math.sin(time * (7 + (i % 3)) + i * 2.1 + layer);
      const long = (92 + ((i * 47) % 46)) * size * power * flicker * (1 + wind * 0.35);
      const [dx, dy] = [Math.cos(a), Math.sin(a)];
      // Everything bends back and up, like fire in the wind.
      const at = (k: number, off: number): Point => [
        -6 + dx * (18 + long * k) - k * k * 26 - dy * off,
        -32 + dy * (18 + long * k) - k * k * 40 + dx * off,
      ];
      const w = 27 * (0.55 + 0.45 * size);
      if (player === 0) {
        const s = (k: number) => Math.sin(time * 8 + i * 1.9 - k * 4) * 9 * k;
        const path = [at(0, 0), at(0.36, s(0.4)), at(0.7, s(0.7)), at(1, s(1))];
        brush.ribbon(path, [w, w * 0.95, w * 0.5, 0.5], color, alpha);
      } else {
        const s = Math.sin(time * 10 + i * 1.9) * 4;
        // Two teeth, one behind the other.
        brush.shape(
          [
            at(0, -w * 0.5),
            at(0, w * 0.5),
            at(0.34, w * 0.62 + s),
            at(0.42, w * 0.18),
            at(0.54, -w * 0.46),
            at(0.24, -w * 0.3),
          ],
          color,
          alpha,
        );
        brush.shape(
          [
            at(0.38, -w * 0.34),
            at(0.4, w * 0.2),
            at(0.72, w * 0.42 - s),
            at(1, s),
            at(0.62, -w * 0.18),
          ],
          color,
          alpha,
        );
      }
    }
  }
}

/** The eye that burns in the socket, and the fire that streams from it. */
export function drawEye(
  brush: Brush,
  player: PlayerId,
  { power, flare, lid }: { power: number; flare: number; lid: number },
  time: number,
): void {
  if (lid <= 0) return;
  const [hot, warm, deep] = TRIBES[player];
  const [x, y] = [21, -39];
  const size = 9 + power * 1.5;
  const shine = 0.3 + flare * 0.7;
  const [w, h] = [size * (1 + shine * 0.18), size * (0.62 + shine * 0.3) * lid];
  const [c, s] = [Math.cos(0.3), Math.sin(0.3)];
  const turned = (px: number, py: number): Point => [x + px * c - py * s, y + px * s + py * c];
  for (const [k, color] of [
    [1.18, deep],
    [0.8, warm],
    [0.42, hot],
  ] as const) {
    brush.shape(
      [
        turned(-w * k, -h * 0.6 * k),
        turned(w * k, h * 0.15 * k),
        turned(w * 0.45 * k, h * k),
        turned(-w * 0.8 * k, h * 0.7 * k),
      ],
      color,
    );
  }
  if (lid > 0.3) brush.disc(49, -42, 2.6, 2.6, warm);
  if (shine > 0.5) {
    brush.ribbon(
      [
        [x - size * 0.8, y - 3],
        [x - 18 * shine, y - 8],
        [x - 38 * shine, y - 20],
      ],
      [size * 0.7, size * 0.45, 0.5],
      warm,
    );
  }
  if (power <= 0) return;
  const sway = Math.sin(time * 9) * 3;
  for (const [long, wide, color] of [
    [1, 9, deep],
    [0.72, 5.5, warm],
    [0.4, 2.6, hot],
  ] as const) {
    brush.ribbon(
      [
        [17, -42],
        [2, -54 + sway * 0.4],
        [-20 * long - 8, -62 * (0.7 + long * 0.35) + sway],
        [-44 * long - 8, -72 * (0.6 + long * 0.5) - sway],
      ],
      [wide * power, wide * power, wide * 0.55 * power, 0.5],
      color,
    );
  }
}

/** Light from the throat of a roaring beast. `y` is the bottom of its mouth. */
export function drawBreath(brush: Brush, player: PlayerId, roar: number, time: number): void {
  if (roar <= 0.15) return;
  const [hot, warm, deep] = TRIBES[player];
  const [x, y] = [24, 8 + roar * 14];
  for (const [size, color, late] of [
    [1, deep, 0],
    [0.7, warm, 2],
    [0.4, hot, 4],
  ] as const) {
    const [w, h] = [34 * roar * size, 40 * roar * size];
    for (const [off, tall, seed] of [
      [-0.3, 0.7, 1],
      [0, 1, 2],
      [0.32, 0.8, 3],
    ] as const) {
      const flicker = 1 + 0.12 * Math.sin(time * (9 + seed) + late + seed);
      const tip = lerp(x, x + 12, tall);
      brush.ribbon(
        [
          [x + off * w, y],
          [x + off * w * 1.2, y - h * 0.4],
          [tip + off * w, y - h * tall * flicker],
        ],
        [w * 0.5, w * 0.46, 0.5],
        color,
      );
    }
  }
}
