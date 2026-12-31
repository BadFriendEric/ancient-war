// Where gatherers work: a sleeping giant of each element. About 230 wide, drawn around the middle of
// the ground. Gatherers stand in front, so faces are high up. Everything repeats every two seconds.
import type { ElementType } from '../../sim';
import { blob, type Color, disc, LAND_LOOK, mix, Pen, type Point, poly, tube } from './draw';
import { type Glow, HOLLOW, PALETTES, WOOD } from './drawFigure';

type Draw = (pen: Pen, time: number) => void;
const TAU = Math.PI * 2;
/** Back and forth once in two seconds. */
const wave = (time: number, k: number) => Math.sin(time * Math.PI + k);
/** From 0 to 1, over and over, once in two seconds. */
const cycle = (time: number, k: number) => (time / 2 + k) % 1;
const STONE = '#8a8794';
const DARK_STONE = '#6a6676';

/** Half closed, because it sleeps. `side` is -1 for the left one. */
function eye(pen: Pen, [x, y]: Point, side: number, size: number, [hot, warm]: Glow, open: number): void {
  const at = (dx: number, dy: number): Point => [x + side * dx * size, y + dy * size];
  pen.fill(poly([at(-15, 7), at(-8, -7), at(17, -13), at(13, 8), at(0, 13)]), HOLLOW, { glow: true });
  pen.fill(poly([at(-9, 5), at(-4, -2 - open * 2), at(12, -7 - open * 3), at(9, 5), at(0, 8)]), warm, { glow: true });
  pen.fill(poly([at(-3, 4), at(6, -2 - open * 2), at(6, 4)]), hot, { glow: true });
}

/** A rock with a flat, lighter top. */
function pillar(pen: Pen, x: number, y: number, width: number, height: number, color: Color): void {
  const w = width / 2;
  pen.fill(poly([[x - w, y], [x - w * 0.94, y - height], [x + w * 0.9, y - height - 5], [x + w, y]]), color);
  pen.fill(poly([[x - w * 0.94, y - height], [x - w * 0.3, y - height - 10], [x + w * 0.9, y - height - 5], [x + w * 0.2, y - height + 5]]), mix(color, '#ffffff', 0.22), { glow: true });
}

/** A burning mountain. Lava runs from its jaws. */
const fire: Draw = (pen, time) => {
  const glow = PALETTES.fire.glow;
  const [hot, warm, deep] = glow;
  const heat = 0.5 + 0.5 * wave(time, 0);
  pen.fill(disc(0, 4, 118, 34), '#38242e');
  for (const points of [[[-104, 4], [-74, 12], [-52, 8]], [[104, 2], [80, 14], [58, 10]], [[-70, 26], [-46, 20]], [[74, 25], [50, 21]]] as const) pen.stroke(points, mix(deep, warm, heat), 5);
  for (const [x, y, w, h] of [[-92, 2, 24, 44], [-72, -4, 26, 74], [94, 0, 24, 52], [74, -6, 26, 88]] as const) pillar(pen, x, y, w, h, '#5a4656');
  // The mountain, with a brow like a beast.
  pen.flame([0, -106], 62, 70, time, glow, wave(time, 1) * 5);
  pen.fill(poly([[-78, 12], [-66, -44], [-46, -74], [-34, -116], [-14, -106], [4, -112], [24, -104], [36, -118], [46, -76], [68, -42], [80, 12]]), '#735562');
  pen.fill(poly([[-34, -116], [-14, -106], [4, -112], [24, -104], [36, -118], [28, -92], [0, -98], [-26, -92]]), warm, { glow: true });
  for (const side of [-1, 1]) {
    pen.fill(tube([[side * 48, -66], [side * 78, -88], [side * 84, -126]], [24, 17, 2]), '#4a3644');
    eye(pen, [side * 25, -60], side, 1.15, glow, heat);
    pen.fill(poly([[side * 4, -62], [side * 22, -78], [side * 52, -80], [side * 48, -70], [side * 24, -66]]), '#57404e');
  }
  // Its jaws, and the lava that runs out of them.
  pen.fill(poly([[-40, 10], [-36, -28], [-16, -40], [16, -40], [36, -28], [42, 10]]), HOLLOW, { glow: true });
  pen.fill(blob([[-26, 0], [-20, -24], [0, -30], [20, -24], [26, 0], [56, 20], [0, 34], [-56, 20]], 7), deep, { glow: true });
  pen.fill(blob([[-16, 2], [-12, -18], [12, -18], [16, 2], [36, 18], [0, 27], [-36, 18]], 7), warm, { glow: true });
  for (let i = 0; i < 3; i++) {
    const run = cycle(time, i / 3);
    pen.fill(disc((i - 1) * 16 * run, -14 + run * 34, 9 * Math.sin(run * Math.PI), 4.5 * Math.sin(run * Math.PI)), hot, { glow: true });
  }
  for (const [x, long] of [[-26, 20], [-9, 14], [9, 14], [26, 20]] as const) pen.fill(poly([[x - 7, -38], [x + 7, -38], [x, -38 + long]]), '#57404e');
  for (let i = 0; i < 5; i++) {
    const rise = cycle(time, i / 5);
    pen.fill(disc(-44 + i * 22 + wave(time, i * 2) * 6, -96 - rise * 82, 5 * (1 - rise)), warm, { glow: true });
  }
};

/** A beast of stone with fins. The spring pours from its open mouth. */
const water: Draw = (pen, time) => {
  const { main, deep, glow } = PALETTES.water;
  const [hot, warm, bright] = glow;
  pen.fill(blob([[-120, 4], [-84, -24], [0, -32], [88, -24], [122, 4], [74, 36], [-70, 36]], 6), DARK_STONE);
  // Fins of crystal, that glow in turn.
  for (const [x, top, base, k] of [[-62, -118, 24, 2], [62, -118, 24, 2], [-34, -158, 26, 1], [34, -158, 26, 1], [0, -182, 28, 0]] as const) {
    const lit = 0.5 + 0.5 * wave(time, -k);
    pen.fill(poly([[x - base / 2, -76], [x * 1.28 - 3, top], [x + base / 2, -76]]), mix(bright, warm, 0.15 + lit * 0.4));
    pen.fill(poly([[x + 2, -78], [x * 1.28 - 1, top + 12], [x + base / 2 - 3, -78]]), mix(warm, hot, lit * 0.6), { glow: true });
  }
  pen.fill(poly([[-82, 6], [-88, -46], [-70, -92], [-28, -114], [28, -114], [70, -92], [88, -46], [82, 6]]), STONE);
  pen.fill(poly([[-28, -114], [28, -114], [15, -76], [0, -66], [-15, -76]]), mix(STONE, '#ffffff', 0.25));
  for (const side of [-1, 1]) {
    eye(pen, [side * 43, -72], side, 1.1, glow, 0.5 + 0.5 * wave(time, 0));
    pen.fill(poly([[side * 20, -76], [side * 38, -94], [side * 72, -92], [side * 66, -82], [side * 40, -82]]), DARK_STONE);
    // Gills, and moss.
    for (const k of [0, 1]) pen.stroke([[side * (74 - k * 10), -48], [side * (78 - k * 10), -34], [side * (74 - k * 10), -20]], DARK_STONE, 5);
    pen.fill(blob([[side * 88, -44], [side * 70, -92], [side * 52, -102], [side * 66, -74]], 6), PALETTES.earth.main);
  }
  pen.fill(blob([[-46, 4], [-42, -44], [0, -58], [42, -44], [46, 4]], 7), HOLLOW, { glow: true });
  pen.fill(poly([[-27, -46], [27, -46], [34, 6], [-34, 6]]), bright, { glow: true });
  pen.fill(poly([[-17, -47], [17, -47], [22, 6], [-22, 6]]), warm, { glow: true });
  for (let i = 0; i < 6; i++) {
    const fall = cycle(time * 2, i / 6);
    const x = -20 + ((i * 17) % 41);
    pen.stroke([[x, -44 + fall * 34], [x * 1.05, -32 + fall * 36]], hot, 4.5 * Math.sin(fall * Math.PI));
  }
  for (const [x, long] of [[-34, 22], [-15, 14], [15, 14], [34, 22]] as const) pen.fill(poly([[x - 8, -53], [x + 8, -53], [x, -53 + long]]), '#d9dce0');
  // The pool, with rings and foam where the water lands.
  pen.fill(disc(0, 10, 96, 24), deep);
  pen.fill(disc(0, 8, 86, 19), main, { bright: true });
  for (let i = 0; i < 2; i++) {
    const grow = cycle(time, i / 2);
    const size = 24 + grow * 56;
    const ring = Array.from({ length: 25 }, (_, k): Point => [Math.cos((k / 24) * TAU) * size, 8 + Math.sin((k / 24) * TAU) * size * 0.21]);
    pen.stroke(ring, warm, 5 * (1 - grow) + 0.5);
  }
  for (let i = 0; i < 6; i++) {
    const hop = cycle(time * 2, i / 6);
    pen.fill(disc((i - 2.5) * 13 * (0.7 + hop * 0.5), 4 - Math.sin(hop * Math.PI) * 17, 5.5 * (1 - hop * 0.6)), hot, { glow: true });
  }
  for (const [x, y, r] of [[-96, 14, 16], [-74, 27, 12], [82, 24, 15], [104, 11, 12]] as const) pen.fill(blob([[x - r, y + 6], [x - r * 0.5, y - r * 0.8], [x + r * 0.6, y - r * 0.7], [x + r, y + 6]]), '#b1aeb8');
};

/** A head of mossy stone, crowned with crystals. */
const earth: Draw = (pen, time) => {
  const { main, soft, glow } = PALETTES.earth;
  const [hot, warm, deep] = glow;
  pen.fill(disc(0, 4, 118, 34), '#4c5a38');
  const crystal = (x: number, y: number, width: number, height: number, lean: number, k: number) => {
    const lit = 0.5 + 0.5 * wave(time, k);
    const w = width / 2;
    pen.at([x, y], lean, () => {
      pen.fill(poly([[-w * 0.8, 0], [-w, -height * 0.72], [0, -height], [w, -height * 0.66], [w * 0.8, 0]]), deep, { glow: true });
      pen.fill(poly([[-w * 0.8, 0], [-w, -height * 0.72], [0, -height], [-w * 0.1, -height * 0.6], [-w * 0.1, 0]]), mix(deep, warm, 0.4 + lit * 0.5), { glow: true });
      pen.fill(poly([[-w, -height * 0.72], [0, -height], [w * 0.35, -height * 0.76], [-w * 0.1, -height * 0.6]]), mix(warm, hot, 0.2 + lit * 0.7), { glow: true });
    });
  };
  crystal(-52, -76, 28, 66, -0.6, 2.4);
  crystal(52, -76, 28, 70, 0.6, 3.6);
  crystal(-26, -92, 32, 76, -0.26, 1.2);
  crystal(28, -92, 30, 72, 0.3, 4.8);
  crystal(0, -92, 38, 92, 0.02, 0);
  // The head, with hair of moss.
  pen.fill(poly([[-76, 12], [-88, -38], [-76, -82], [-34, -106], [34, -106], [76, -82], [90, -38], [78, 12]]), STONE);
  pen.fill(blob([[-88, -44], [-80, -86], [-36, -114], [36, -114], [80, -86], [90, -44], [72, -72], [56, -62], [40, -86], [14, -76], [-6, -92], [-28, -76], [-46, -88], [-62, -60], [-74, -70]], 8), main);
  for (const side of [-1, 1]) {
    eye(pen, [side * 34, -44], side, 1.25, glow, 0.5 + 0.5 * wave(time, 0));
    pen.fill(poly([[side * 10, -48], [side * 26, -66], [side * 64, -66], [side * 60, -54], [side * 30, -54]]), DARK_STONE);
    // Marks of light on its cheeks.
    pen.stroke([[side * 74, -36], [side * 60, -24], [side * 72, -12], [side * 58, 0]], mix(deep, warm, 0.5 + 0.5 * wave(time, 2)), 6);
  }
  pen.fill(poly([[-13, -48], [13, -48], [19, -14], [0, -7], [-19, -14]]), mix(STONE, '#ffffff', 0.22));
  pen.fill(poly([[-38, 6], [-30, -6], [30, -6], [38, 6], [26, 12], [-26, 12]]), HOLLOW, { glow: true });
  for (const x of [-20, 20]) pen.fill(poly([[x - 9, 12], [x + 9, 12], [x, -10]]), '#d9d8cc');
  crystal(-98, 12, 22, 44, -0.24, 1);
  crystal(-80, 20, 18, 30, 0.2, 2);
  crystal(100, 10, 22, 48, 0.22, 3);
  for (const [x, y] of [[-52, 26], [56, 26], [82, 20]] as const) {
    pen.fill(blob([[x - 17, y + 4], [x - 10, y - 16], [x, y - 7], [x + 8, y - 20], [x + 17, y + 4]]), main);
    pen.fill(disc(x + 6, y - 12, 4), soft, { glow: true });
  }
};

/** A spirit of the wind, caught between two horns of stone. Its streamers show where it blows. */
const air: Draw = (pen, time) => {
  const { main, soft } = PALETTES.air;
  const [hot, warm, bright] = PALETTES.air.glow;
  pen.fill(blob([[-120, 8], [-88, -18], [-30, -30], [34, -32], [90, -18], [120, 8], [44, 34], [-54, 34]], 6), '#7f8c84');
  for (const side of [-1, 1]) {
    pen.fill(tube([[side * 56, 10], [side * 102, -52], [side * 98, -124], [side * 52, -178]], [40, 34, 22, 2]), STONE);
    for (const [x, y, turn] of [[88, -34, 0.6], [100, -72, 0.1], [92, -112, -0.35]] as const) {
      pen.at([side * x, y], side * turn, () => {
        pen.stroke([[-13, 0], [13, 0]], bright, 7);
      });
    }
    // A streamer on each horn.
    const s = (n: number) => wave(time, n + side) * 7;
    const [x, y] = [side * 97, -126];
    const color = side < 0 ? PALETTES.fire.soft : main;
    pen.fill(tube([[x, y], [x + 14, y + 16 + s(0)], [x + 26, y + 38 + s(1.3)], [x + 22, y + 66 + s(2.6)]], side > 0 ? [15, 17, 13, 2] : [15, 17, 13, 2]), color);
  }
  // Bands of wind, narrow below and wide above. Each one turns.
  const bands = 7;
  pen.fill(disc(0, -4, 40, 10), mix('#7f8c84', '#22323a', 0.45), { glow: true });
  for (let i = 0; i < bands; i++) {
    const up = i / (bands - 1);
    const y = -8 - up * 132;
    const width = 16 + up * 44 + wave(time, i * 0.9) * 3;
    const x = wave(time, i * 0.8) * (3 + up * 5);
    const start = time * TAU * 0.5 * (i % 2 === 0 ? 2 : 1) + i;
    const band = (from: number, long: number, color: Color, size: number) => {
      pen.stroke(Array.from({ length: 13 }, (_, k): Point => {
        const a = from + (k / 12) * long;
        return [x + Math.cos(a) * width, y + Math.sin(a) * width * 0.26];
      }), color, size);
    };
    band(0, TAU, mix(bright, soft, 0.3), 15 + up * 3);
    band(start, TAU * 0.62, warm, 9 + up * 2);
    band(start + 0.4, TAU * 0.3, hot, 5);
  }
  // Its face, in the widest part.
  for (const side of [-1, 1]) eye(pen, [side * 21 + wave(time, 4.4) * 7, -100], side, 1.2, ['#ffffff', '#ffd98a', '#ffffff'], 0.5 + 0.5 * wave(time, 0));
  // Stones and leaves that it carries around.
  for (let i = 0; i < 5; i++) {
    const a = time * Math.PI + (i / 5) * TAU;
    const [x, y] = [Math.cos(a) * (54 + (i % 3) * 9), -34 - i * 27 + Math.sin(a) * 13];
    if (Math.sin(a) < -0.55) continue;
    const r = 6 + (i % 3) * 2.5;
    pen.at([x, y], a, () => {
      if (i % 2 === 0) pen.fill(poly([[-r, r * 0.4], [-r * 0.5, -r * 0.9], [r * 0.7, -r * 0.7], [r, r * 0.5], [0, r]]), '#b1aeb8');
      else pen.fill(blob([[-r * 1.3, 0], [0, -r * 0.7], [r * 1.3, 0], [0, r * 0.7]]), PALETTES.earth.soft);
    });
  }
  for (const [x, y] of [[-92, 20], [78, 22], [102, 12]] as const) pen.stroke([[x, y], [x + 7 + wave(time, x) * 4, y - 22]], WOOD, 5);
};

const SITES: Record<ElementType, Draw> = { fire, water, earth, air };

export function drawSite(g: CanvasRenderingContext2D, element: ElementType, time: number): void {
  SITES[element](new Pen(g, LAND_LOOK), time);
}
