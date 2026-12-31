// Where gatherers work. About 220 wide, drawn around the middle of the ground.
import type { ElementType } from '../../sim';
import { blob, disc, LAND_LOOK, mix, Pen, type Point, poly, tube } from './draw';
import { BONE, PALETTES, ROCK, WOOD } from './drawFigure';

type Draw = (pen: Pen, time: number) => void;
const wave = (time: number, k: number) => Math.sin(time * Math.PI + k);

/** Vents with embers. */
const fire: Draw = (pen, time) => {
  const { glow } = PALETTES.fire;
  pen.fill(disc(0, 0, 112, 32), '#3a2630');
  const vent = (x: number, y: number, size: number, k: number) => {
    pen.flame([x, y - 42 * size], 58 * size, 84 * size, time + k, glow, 5);
    pen.at([x, y], 0, () => {
      pen.fill(poly([[-52, 8], [-38, -26], [-24, -48], [-4, -36], [20, -50], [36, -24], [52, 8]]), '#6b5560');
      pen.fill(poly([[-22, -46], [-4, -36], [18, -48], [12, -28], [-14, -26]]), glow[1], { glow: true });
      pen.stroke([[-32, -14], [-18, -20], [-10, -4]], glow[1], 5);
      pen.stroke([[22, -22], [28, -10], [40, -4]], glow[2], 5);
    }, size);
  };
  vent(-56, -8, 0.8, 0.3);
  vent(58, -4, 0.85, 0.6);
  vent(0, 6, 1.25, 0);
  for (let i = 0; i < 4; i++) {
    const rise = (time / 2 + i / 4) % 1;
    pen.fill(disc(-54 + i * 38 + wave(time, i) * 6, -70 - rise * 90, 5 * (1 - rise)), glow[1], { glow: true });
  }
};

/** A spring that runs over stone steps. */
const water: Draw = (pen, time) => {
  const { main, deep, glow } = PALETTES.water;
  pen.fill(blob([[-112, 0], [-70, -28], [0, -34], [74, -28], [112, 2], [66, 30], [-60, 30]], 6), '#5f6b62');
  pen.fill(poly([[-52, -14], [-44, -92], [-18, -124], [22, -118], [48, -86], [54, -14]]), ROCK);
  pen.fill(poly([[-44, -92], [-18, -124], [22, -118], [6, -98]]), PALETTES.earth.main);
  // The fall, then the pool.
  pen.fill(poly([[-14, -100], [16, -100], [22, -2], [-22, -2]]), glow[2], { glow: true });
  pen.fill(poly([[-6, -100], [8, -100], [10, -2], [-10, -2]]), glow[1], { glow: true });
  for (let i = 0; i < 3; i++) {
    const fall = (time * 1.5 + i / 3) % 1;
    pen.stroke([[-7 + i * 7, -94 + fall * 70], [-7 + i * 7, -78 + fall * 70]], glow[0], 4);
  }
  pen.fill(disc(0, 4, 88, 22), deep);
  pen.fill(disc(0, 2, 78, 17), main);
  for (let i = 0; i < 2; i++) {
    const grow = (time / 2 + i / 2) % 1;
    const size = 14 + grow * 58;
    const ring = Array.from({ length: 21 }, (_, k): Point => [Math.cos((k / 20) * Math.PI * 2) * size, 2 + Math.sin((k / 20) * Math.PI * 2) * size * 0.2]);
    pen.stroke(ring, glow[1], 4 * (1 - grow) + 0.5);
  }
  for (const [x, y, r] of [[-84, 12, 15], [-62, 22, 11], [70, 20, 15], [92, 8, 11]] as const) pen.fill(blob([[x - r, y + 5], [x - r * 0.5, y - r * 0.8], [x + r * 0.6, y - r * 0.7], [x + r, y + 5]]), '#a7a69a');
};

/** Standing stones, with roots of green light. */
const earth: Draw = (pen, time) => {
  const { main, soft, glow } = PALETTES.earth;
  pen.fill(disc(0, 0, 112, 32), '#4f5a3a');
  const stone = (x: number, y: number, height: number, lean: number, k: number) => {
    pen.at([x, y], lean, () => {
      pen.fill(poly([[-27, 8], [-29, -height * 0.6], [-14, -height], [12, -height * 1.05], [28, -height * 0.7], [26, 8]]), ROCK);
      pen.fill(blob([[-28, -height * 0.7], [-14, -height * 1.04], [13, -height * 1.09], [28, -height * 0.74], [10, -height * 0.82], [-8, -height * 0.7]]), main);
      const bright = mix(glow[2], glow[1], 0.5 + 0.5 * wave(time, k));
      pen.stroke([[-10, -height * 0.52], [2, -height * 0.62], [12, -height * 0.5], [2, -height * 0.38], [-8, -height * 0.28], [6, -height * 0.18]], bright, 7);
    });
  };
  stone(-66, -4, 82, -0.1, 0);
  stone(62, -2, 94, 0.12, 2);
  stone(0, 6, 132, 0.02, 4);
  for (const [x, y] of [[-94, 14], [-34, 20], [36, 20], [92, 14]] as const) {
    pen.fill(blob([[x - 15, y + 4], [x - 9, y - 16], [x, y - 7], [x + 7, y - 20], [x + 15, y + 4]]), main);
    pen.fill(disc(x + 5, y - 12, 4), soft, { glow: true });
  }
};

/** Kites and chimes of bone on a windy ridge. */
const air: Draw = (pen, time) => {
  const { main, soft, deep } = PALETTES.air;
  pen.fill(blob([[-112, 8], [-84, -20], [-30, -36], [30, -40], [86, -22], [112, 8], [40, 26], [-50, 26]], 6), '#8c9a86');
  const pole = (x: number, y: number, height: number, color: string, k: number) => {
    pen.fill(tube([[x, y], [x + 2, y - height / 2], [x, y - height]], [10, 9, 7]), WOOD);
    const s = (n: number) => wave(time, k + n) * 6;
    pen.fill(tube([[x, y - height + 10], [x + 32, y - height + 8 + s(0)], [x + 66, y - height + 18 + s(1.2)], [x + 98, y - height + 10 + s(2.4)]], [24, 26, 18, 3]), color);
    pen.fill(disc(x, y - height, 8), BONE, { bright: true });
  };
  pole(-66, -8, 112, main, 0);
  pole(12, -14, 148, soft, 1.5);
  pole(-18, 8, 84, PALETTES.fire.soft, 3);
  // The wind itself.
  for (let i = 0; i < 2; i++) {
    const go = (time / 2 + i / 2) % 1;
    const [x, y] = [-96 + go * 120, -52 - i * 58];
    pen.fill(tube([[x, y], [x + 30, y - 6], [x + 62, y + 2], [x + 70, y - 14], [x + 56, y - 16]], [1, 5, 6, 4, 1].map((w) => w * Math.sin(go * Math.PI))), '#f6fffa', { glow: true });
  }
  for (const [x, y] of [[-88, 8], [64, 4], [90, -2]] as const) pen.stroke([[x, y], [x + 6 + wave(time, x) * 3, y - 22]], deep, 5);
};

const SITES: Record<ElementType, Draw> = { fire, water, earth, air };

export function drawSite(g: CanvasRenderingContext2D, element: ElementType, time: number): void {
  SITES[element](new Pen(g, LAND_LOOK), time);
}
