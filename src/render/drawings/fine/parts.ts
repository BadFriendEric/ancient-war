// What several drawings of version 2 share: stones, whirlwinds, waves, and the skulls that tell the units apart.
import { type Brush, blob, BONE, both, type Cloth, CLOTHS, type Color, css, curve, cycle, DARK, disc, type Glow, luck, mix, OLD_BONE, type Point, poly, TAU, tube, wave } from './brush';

const { fire: FIRE, water: WATER, earth: EARTH, air: AIR } = CLOTHS;
const STONE = { light: '#c3c0ae', main: '#97968a', mid: '#76766f', dark: '#54565a', deep: '#3b3d47' };
export { STONE };

interface Rocky {
  /** From 0 to 1: how much of it is in the dark. */
  dark?: number;
  crack?: Glow | null;
  moss?: boolean;
  /** Paler or warmer stone. */
  tint?: Color;
}

const stoneColors = (dark: number, tint?: Color) => {
  const one = (color: string) => { const c = mix(color, '#2a2838', dark); return tint === undefined ? c : mix(c, tint, 0.4); };
  return { light: one(STONE.light), main: one(STONE.main), mid: one(STONE.mid), dark: one(STONE.dark) };
};

/** A standing stone with sides that catch the light, standing on x, y. */
export function monolith(brush: Brush, [x, y]: Point, w: number, h: number, lean: number, { dark = 0, crack = null, moss = true, tint }: Rocky = {}): void {
  const [tx, ty]: Point = [x + lean, y - h];
  const c = stoneColors(dark, tint);
  brush.fill(poly([[x - w * 0.5, y], [x - w * 0.46 + lean * 0.4, y - h * 0.6], [tx - w * 0.28, ty + h * 0.08], [tx + w * 0.12, ty], [tx + w * 0.42, ty + h * 0.16], [x + w * 0.52 + lean * 0.3, y - h * 0.4], [x + w * 0.5, y]]), c.main, {
    to: c.dark, axis: [tx, ty, x, y], size: Math.min(1, w / 50),
    inside: () => {
      // The side away from the light, and layers.
      brush.light(poly([[x - w * 0.5, y], [x - w * 0.46 + lean * 0.4, y - h * 0.6], [tx - w * 0.28, ty + h * 0.06], [tx - w * 0.06, ty + h * 0.2], [x - w * 0.12 + lean * 0.4, y - h * 0.5], [x - w * 0.2, y]]), c.light, c.mid, [tx, ty, x, y]);
      brush.faint(0.5, () => {
        for (const k of [0.28, 0.52, 0.76]) brush.stroke([[x - w * 0.6 + lean * k, y - h * k], [x - w * 0.1 + lean * k, y - h * (k - 0.03)], [x + w * 0.6 + lean * k, y - h * (k + 0.03)]], c.dark, Math.max(1.5, w * 0.05));
      });
      if (!moss) return;
      brush.light(blob([[tx - w * 0.6, ty + h * 0.2], [tx - w * 0.4, ty - 6], [tx + w * 0.2, ty - 10], [tx + w * 0.7, ty + h * 0.06], [tx + w * 0.4, ty + h * 0.24], [tx + w * 0.22, ty + h * 0.17], [tx + w * 0.08, ty + h * 0.33], [tx - w * 0.1, ty + h * 0.18], [tx - w * 0.26, ty + h * 0.3]], 7), EARTH.light, EARTH.mid, [tx, ty - 4, tx, ty + h * 0.3]);
    },
  });
  if (crack !== null) {
    const p: Point[] = [[x + lean * 0.7, y - h * 0.62], [x + lean * 0.5 - w * 0.14, y - h * 0.48], [x + lean * 0.4 + w * 0.08, y - h * 0.34], [x, y - h * 0.18]];
    brush.crack(p, w * 0.14, crack);
    brush.crack([p[1] as Point, [x + lean * 0.4 - w * 0.34, y - h * 0.36]], w * 0.09, crack);
  }
}

/** A rounder stone whose middle is x, y. */
export function boulder(brush: Brush, [x, y]: Point, r: number, { dark = 0, crack = null, moss = true, tint }: Rocky = {}): void {
  const c = stoneColors(dark, tint);
  const at = (dx: number, dy: number): Point => [x + dx * r, y + dy * r];
  brush.fill(poly([at(-1, 0.45), at(-0.94, -0.45), at(-0.3, -0.98), at(0.45, -0.86), at(0.98, -0.2), at(0.86, 0.56), at(0.1, 0.84), at(-0.6, 0.76)]), c.main, {
    to: c.dark, axis: [...at(-0.3, -1), ...at(0.3, 0.9)], size: Math.min(1, r / 26),
    inside: () => {
      brush.light(poly([at(-1, 0), at(-0.94, -0.45), at(-0.3, -1), at(0.45, -0.9), at(0.14, -0.36), at(-0.5, -0.12)]), c.light);
      brush.faint(0.6, () => { brush.stroke([at(0.14, -0.36), at(0.3, 0.2), at(0.12, 0.9)], c.dark, Math.max(1.2, r * 0.07)); });
      if (moss) brush.light(blob([at(-1.1, -0.2), at(-0.6, -1.1), at(0.5, -1.05), at(1.05, -0.3), at(0.7, -0.24), at(0.5, -0.5), at(0.26, -0.1), at(0, -0.5), at(-0.3, -0.04), at(-0.56, -0.44), at(-0.8, 0)], 7), EARTH.light, EARTH.mid, [...at(0, -1), ...at(0, 0)]);
    },
  });
  if (crack !== null) brush.crack([at(-0.5, 0.35), at(-0.08, 0.1), at(0.24, 0.46), at(0.7, 0.2)], r * 0.2, crack);
}

/** Three blades that turn. The first `fires` of them are made of fire. */
export function blades(brush: Brush, at: Point, r: number, turn: number, fires: number): void {
  brush.halo(...at, r * 1.7, 0.3, fires > 0 ? '#ffb35c' : AIR.halo);
  for (let i = 0; i < 3; i++) brush.at(at, turn + (i / 3) * TAU, () => {
    const s = (k: number, inner = 0) => blob([[inner, -r * 0.2], [r * 0.62 * k, -r * 0.66 * k], [r * 1.12 * k, -r * 0.36], [r * 1.26 * k, r * 0.2], [r * 1.04 * k, r * 0.56 * k], [r * 0.66 * k, r * 0.3], [inner, r * 0.24]], 7);
    const hot = i < fires;
    brush.light(s(1.12), hot ? '#a5380f' : '#3f7f8a');
    brush.light(s(1), hot ? FIRE.glow[2] : '#86dccd');
    brush.light(s(0.84, 3), hot ? FIRE.glow[1] : '#d6fff5');
    brush.stroke([[r * 0.42, -r * 0.34], [r * 0.82, -r * 0.4], [r * 1.02, -r * 0.1]], hot ? FIRE.glow[0] : '#ffffff', r * 0.09);
  });
  brush.fill(disc(...at, r * 0.24), BONE, { size: 0.3 });
  brush.light(disc(...at, r * 0.1), '#8a5638');
}

/** A whirlwind that stands on 0,0 and grows to `height`. Repeats every second. */
export function funnel(brush: Brush, height: number, foot: number, top: number, time: number, rings: number, width: number): void {
  // A body of air that you can see through.
  const side = (s: number) => [0, 0.25, 0.5, 0.75, 1].map((k): Point => [s * (foot + (top - foot) * k ** 1.3), -4 - k * height]);
  const { g } = brush;
  const air = g.createLinearGradient(0, 0, 0, -height);
  for (const [k, alpha] of [[0, 0.6], [0.6, 0.45], [1, 0]] as const) air.addColorStop(k, css('#bfeee6', alpha));
  g.fillStyle = air;
  g.fill(poly([...side(-1), ...side(1).reverse()]));
  for (const front of [false, true]) {
    for (let i = 0; i < rings; i++) {
      const k = i / (rings - 1);
      const y = -6 - k * height;
      const r = foot + (top - foot) * k ** 1.3;
      const x = Math.sin(time * TAU + i * 0.9) * 3;
      const from = time * TAU + i * 1.3;
      const arc = Array.from({ length: 13 }, (_, j): Point => { const a = from + (j / 12) * 4.6; return [x + Math.cos(a) * r, y + Math.sin(a) * r * 0.3]; });
      // Behind first, then what comes around the front.
      if (!front) brush.gust(arc, width * (0.55 + k * 0.45));
      else {
        const near = arc.filter((p) => p[1] > y - r * 0.05);
        if (near.length > 3) brush.gust(near, width * (0.8 + k * 0.6));
      }
    }
  }
  // Leaves and dust that it carries.
  for (let i = 0; i < 5; i++) {
    const a = (time + i / 5) * TAU;
    const k = 0.2 + i * 0.17;
    const r = (foot + (top - foot) * k ** 1.3) * 1.12;
    if (Math.sin(a) < -0.3) continue;
    brush.at([Math.cos(a) * r, -6 - k * height + Math.sin(a) * r * 0.3], a * 2, () => {
      brush.light(blob([[-7, 0], [0, -4], [8, 0], [0, 4]]), i % 2 ? EARTH.light : FIRE.light);
    }, 0.7 + k * 0.5);
  }
}

/** A great wave that curls to the right, standing on 0,0. Repeats every second. */
export function greatWave(brush: Brush, s: number, time: number, curl = 0): void {
  const w = (k: number) => Math.sin(time * TAU + k) * 4;
  const at = (points: readonly Point[]) => points.map(([x, y]): Point => [x * s, y * s]);
  const tip = 62 + curl * 60 + w(0);
  const down = curl * 30;
  brush.fill(blob(at([[-158, 10], [-140, -66], [-110, -148 + w(1)], [-44, -212 + w(2)], [34, -212], [tip, -168 + down], [tip - 8, -146 + down], [18, -172], [-34, -148], [-58, -92], [-34, -40], [18, -16], [84, 0], [74, 12]]), 7), '#2f9df0', {
    to: '#0f4fa8', axis: [0, -200 * s, -60 * s, 10 * s], shade: 0.3,
    inside: () => {
      // Bands of water that climb up its back and over the top.
      const band = (k: number, color: Color, width: number, alpha: number) => {
        brush.stroke(curve(at([[-150 + k * 70, 14], [-132 + k * 66, -70], [-98 + k * 52, -146 + k * 26 + w(1)], [-40 + k * 22, -204 + k * 34 + w(2)], [24, -208 + k * 26], [tip - 12, -170 + down + k * 6]])), color, width * s, alpha);
      };
      band(0.2, '#62d4ff', 13, 0.75);
      band(0.5, '#1f7ff0', 11, 0.9);
      band(0.8, '#62d4ff', 7, 0.8);
      band(0.34, '#e8feff', 4, 0.9);
      band(0.98, '#e8feff', 3.4, 0.7);
    },
  });
  const crest: [number, number, number][] = [[-108, -152, 8], [-92, -172, 12], [-70, -194, 15], [-44, -208, 17], [-14, -216, 16], [14, -216, 18], [38, -206, 16], [56, -188, 14], [tip + 2, -166 + down, 12], [tip - 4, -146 + down, 7]];
  brush.foam(crest.map(([x, y, r], i) => [x * s, (y + w(i)) * s, r * s]));
  for (let i = 0; i < 6; i++) {
    const fly = cycle(time, i / 6);
    brush.light(disc((tip - 20 + i * 9 + fly * 34) * s, (-214 + i * 7 - Math.sin(fly * Math.PI) * 30 + fly * 46) * s, 5 * (1 - fly) * s), '#ffffff');
  }
}

/** A wheel of fire around x, y. `turn` moves it, and an eighth of a turn looks the same. */
export function fireWheel(brush: Brush, [cx, cy]: Point, r: number, turn: number, time: number): void {
  brush.halo(cx, cy, r * 1.75, 0.45, '#ff8a2a');
  for (const [size, color] of [[1, FIRE.glow[2]], [0.66, FIRE.glow[1]]] as const) {
    for (let i = 0; i < 8; i++) {
      const a = turn + (i / 8) * TAU;
      const at = (radius: number, o: number): Point => [cx + Math.cos(a + o) * radius, cy + Math.sin(a + o) * radius];
      const far = r * (1 + 0.46 * size * (1 + 0.14 * Math.sin(time * TAU + i * 2)));
      brush.light(blob([at(r * 0.88, -0.42), at(r * (1 + 0.1 * size), -0.2), at(r * (1 + 0.17 * size), 0.12), at(far, 0.2 + 0.36 * size), at(r * 1.03, 0.42), at(r * 0.86, 0.4)], 7), color);
    }
  }
  const ring = (radius: number, wide: number, color: Color) => {
    brush.light(tube(Array.from({ length: 33 }, (_, i): Point => [cx + Math.cos((i / 32) * TAU) * radius, cy + Math.sin((i / 32) * TAU) * radius]), new Array<number>(33).fill(wide)), color);
  };
  ring(r, r * 0.27, FIRE.glow[2]);
  ring(r, r * 0.16, FIRE.glow[1]);
  ring(r * 0.985, r * 0.06, FIRE.glow[0]);
}

// ---------- Skulls. Each is worn on the head, so they share the space of a head: the face is around 7, -18 ----------

export interface Skull {
  /** How far the jaws are open, up to 8. */
  gape?: number;
  /** A light in the empty eye. */
  lit?: string | null;
  /** Painted marks. */
  marks?: Glow | null;
}

const lifted = (gape: number) => (list: readonly Point[]) => list.map(([x, y]): Point => [x, y - (gape * Math.max(0, x)) / 60]);
const bony = { to: OLD_BONE, axis: [10, -70, 0, -28], shade: 0.3 } as const;

function socket(brush: Brush, points: readonly Point[], [x, y]: Point, lit: string | null | undefined, r = 5): void {
  brush.light(blob(points, 7), DARK);
  if (lit == null) return;
  brush.halo(x, y, r * 3, 0.6, lit);
  brush.light(disc(x, y, r), lit);
  brush.light(disc(x - r * 0.2, y - r * 0.2, r * 0.45), '#ffffff');
}

/** The Ember Dancer's: fangs in a long jaw. */
export function fangedSkull(brush: Brush, { gape = 0, lit = null, marks = null }: Skull = {}): void {
  const at = lifted(gape);
  for (const [x, y, w, long] of [[24, -34, 4, 10], [34, -33, 4.4, 14], [45, -33, 3.8, 10], [54, -33, 3.6, 9], [66, -34, 5, 23]] as const) brush.fang(x, y - (gape * x) / 60, w, long);
  brush.fill(blob(at([[-18, -42], [-15, -60], [2, -73], [24, -72], [38, -62], [52, -56], [68, -53], [78, -46], [77, -36], [66, -31], [46, -32], [30, -29], [18, -33], [2, -35]]), 7), BONE, {
    ...bony,
    inside: () => {
      brush.light(blob(at([[-10, -38], [14, -43], [38, -40], [60, -39], [44, -32], [10, -30]]), 7), OLD_BONE);
      for (const p of [[[-2, -70], [0, -62], [-6, -56], [-2, -50]], [[40, -60], [44, -54], [41, -50]], [[0, -62], [5, -59]]] as Point[][]) brush.stroke(at(p), '#a87c52', 1.7, 0.8);
      if (marks) for (const p of [[[50, -55], [56, -48], [62, -53], [68, -46]], [[2, -71], [8, -63], [14, -71]]] as Point[][]) brush.crack(at(p), 4, marks);
    },
  });
  socket(brush, at([[9, -54], [18, -62], [31, -57], [34, -49], [24, -43], [12, -45]]), [23, -51 - gape * 0.38], lit);
  brush.fill(poly(at([[4, -58], [18, -67], [36, -58], [35, -53], [19, -60]])), BONE, { shade: 0.2, size: 0.5 });
  brush.light(poly(at([[68, -49], [75, -45], [70, -41]])), DARK);
}

/** The Wind Slinger's: a long beak that points at what is far away. */
export function beakedSkull(brush: Brush, { gape = 0, lit = null, marks = null }: Skull = {}): void {
  const at = lifted(gape);
  // The lower half of the beak.
  brush.fill(blob([[16, -34], [48, -34 + gape * 0.6], [90, -24 + gape * 1.2], [48, -28 + gape * 0.9], [18, -28]], 8), OLD_BONE, { size: 0.35 });
  brush.fill(blob(at([[-18, -44], [-15, -61], [2, -74], [24, -73], [40, -63], [62, -57], [90, -45], [109, -28], [114, -14], [101, -23], [78, -31], [52, -34], [30, -31], [14, -35], [0, -37]]), 8), BONE, {
    ...bony,
    inside: () => {
      // The beak is horn, darker towards its tip.
      brush.light(poly(at([[44, -80], [52, -52], [46, -20], [130, -10], [130, -60]])), '#ffc069', '#d5562a', [48, -50, 112, -20]);
      brush.stroke(at([[46, -64], [52, -52], [47, -30]]), '#a87c52', 2.2, 0.9);
      brush.stroke(at([[60, -53], [84, -44], [104, -28]]), '#fff0c0', 3, 0.7);
      for (const p of [[[-4, -72], [-1, -63], [-8, -57], [-3, -50]], [[-1, -63], [5, -60]]] as Point[][]) brush.stroke(at(p), '#a87c52', 1.7, 0.8);
      if (marks) for (const x of [58, 70, 82]) brush.crack(at([[x, -60 + (x - 58) * 0.4], [x + 5, -46 + (x - 58) * 0.3]]), 4, marks);
    },
  });
  brush.light(blob(at([[56, -50], [66, -47], [60, -44]]), 6), DARK);
  socket(brush, at([[8, -54], [18, -64], [32, -61], [37, -51], [27, -43], [13, -45]]), [23, -53 - gape * 0.38], lit);
  brush.fill(poly(at([[2, -60], [18, -70], [40, -60], [39, -55], [19, -63]])), BONE, { shade: 0.2, size: 0.5 });
}

/** The Tide Spear's: one long horn, as sharp as the spear. */
export function hornedSkull(brush: Brush, { gape = 0, lit = null, marks = null }: Skull = {}): void {
  const at = lifted(gape);
  const horn: Point[] = [[14, -66], [48, -82], [118, -118]];
  brush.fill(poly([[9, -64], [30, -56], [118, -118]]), BONE, {
    to: '#c9dfe8', axis: [20, -62, 118, -118], shade: 0.35, size: 0.5,
    inside: () => { for (let i = 0; i < 7; i++) { const [x, y] = between2(horn, 0.1 + i * 0.13); brush.stroke([[x - 7, y - 9], [x + 6, y + 8]], i % 2 ? WATER.main : '#a9bfc9', 3.4 - i * 0.3, 0.9); } },
  });
  for (const [x, y, w, long] of [[25, -33, 3, 9], [33, -33, 3.2, 12], [42, -34, 3, 9], [51, -36, 3.6, 14]] as const) brush.fang(x, y - (gape * x) / 60, w, long);
  brush.fill(blob(at([[-18, -42], [-15, -60], [2, -72], [22, -72], [40, -63], [54, -54], [66, -45], [66, -36], [54, -32], [36, -31], [22, -32], [2, -35]]), 7), BONE, {
    ...bony, to: '#bfae98',
    inside: () => {
      brush.light(blob(at([[-10, -38], [14, -43], [38, -40], [56, -40], [40, -31], [10, -30]]), 7), '#cbb79a');
      // Gills behind the eye.
      for (const x of [-9, -3, 3]) brush.stroke(at([[x, -58], [x - 3, -50], [x, -42]]), '#8d7a5e', 2, 0.9);
      if (marks) brush.crack(at([[38, -61], [44, -53], [51, -55], [57, -46]]), 4, marks);
    },
  });
  socket(brush, at([[11, -53], [20, -61], [32, -57], [35, -49], [25, -43], [13, -45]]), [24, -51 - gape * 0.38], lit);
  brush.fill(poly(at([[6, -57], [20, -66], [38, -57], [37, -52], [21, -59]])), BONE, { shade: 0.2, size: 0.5 });
  brush.light(disc(58, -44 - gape * 0.9, 2.4), DARK);
}
const between2 = (points: readonly Point[], k: number): Point => { const spine = curve(points, 12); return spine[Math.min(spine.length - 1, Math.floor(k * spine.length))] as Point; };

/** The Stone Bearer's: broad, seen from the front, as heavy as a helmet. */
export function broadSkull(brush: Brush, { gape = 0, lit = null, marks = null }: Skull = {}): void {
  const teeth = -20 - gape;
  for (const x of [-12, -2, 18, 28]) brush.fang(x, -36, 4, 10, 0);
  both((side) => { brush.fang(side < 0 ? -17 : 39, teeth - 12, 5.4, 20, side * -0.3); });
  brush.fill(poly([[-26, -42], [-24, -60], [-10, -74], [10, -79], [32, -73], [44, -58], [48, -40], [46, -26 - gape], [35, -20 - gape], [30, -33], [20, -33], [11, -28], [2, -33], [-8, -33], [-13, -20 - gape], [-23, -26 - gape]]), BONE, {
    ...bony,
    inside: () => {
      // A ridge down the middle, cheeks, and plates.
      brush.light(poly([[4, -80], [18, -80], [17, -50], [14, -28], [8, -28], [5, -50]]), '#fffaf0');
      brush.light(poly([[-30, -36], [-12, -40], [-8, -20], [-26, -16]]), OLD_BONE);
      brush.light(poly([[52, -36], [34, -40], [30, -20], [48, -12]]), '#c79d6c');
      for (const p of [[[-12, -73], [-8, -64], [-14, -58]], [[34, -72], [29, -64], [35, -59]], [[29, -64], [23, -62]]] as Point[][]) brush.stroke(p, '#a87c52', 2, 0.8);
      if (marks) brush.crack([[11, -78], [6, -68], [15, -60], [10, -50]], 5.4, marks);
      else brush.stroke([[11, -78], [7, -68], [14, -60], [10, -50]], WATER.main, 4.4);
    },
  });
  socket(brush, [[-16, -52], [-9, -60], [3, -52], [0, -43], [-11, -43]], [-6, -50], lit);
  socket(brush, [[38, -52], [31, -60], [19, -52], [22, -43], [33, -43]], [28, -50], lit);
  brush.fill(poly([[-22, -58], [-6, -66], [6, -54], [4, -50], [-7, -59], [-20, -53]]), BONE, { shade: 0.2, size: 0.5 });
  brush.fill(poly([[44, -58], [28, -66], [16, -54], [18, -50], [29, -59], [42, -53]]), BONE, { shade: 0.2, size: 0.5 });
  for (const x of [7, 15]) brush.light(poly([[x - 2, -40], [x + 2, -40], [x, -34]]), DARK);
}

/** Horns as wide as the shoulders, for the broad skull. */
export function wideHorns(brush: Brush, s: number, wrap: Cloth): void {
  both((side) => {
    const at = (x: number, y: number): Point => [11 + side * (20 + x * s), -56 + y * s];
    brush.horn([at(-6, 2), at(36, -2), at(60, -24), at(50, -56)], [26 * s, 22 * s, 15 * s, 2.5], { rings: 0 });
    for (const k of [26, 34, 42]) brush.stroke([at(k, -14), at(k + 5, 9)], '#a87c52', 2.4 * s, 0.6);
    brush.fill(tube([at(9, 1), at(19, 0)], [27 * s, 25 * s]), wrap.main, { to: wrap.dark, axis: [...at(9, -12), ...at(9, 12)], size: 0.4 * s });
  });
}

/** An ear, with its darker inside. */
export function ear(brush: Brush, [x, y]: Point, [tx, ty]: Point, w: number, color: Color, inner: Color, bend: number): void {
  const mid: Point = [(x + tx) / 2 + bend, (y + ty) / 2];
  brush.fill(blob([[x - w, y + 6], [mid[0] - w * 0.75, mid[1]], [tx, ty], [mid[0] + w * 0.7, mid[1]], [x + w, y]], 9), color);
  brush.light(blob([[x - w * 0.35, y], [mid[0] - w * 0.15, mid[1] + 2], [tx, ty + 9], [mid[0] + w * 0.45, mid[1] + 3], [x + w * 0.6, y - 2]], 9), inner);
}

/** A fin with bones in it, on the back of a head. `watery` fins are made of water. */
export function fin(brush: Brush, sway: (k: number) => number, s: number, watery: boolean): void {
  const tips: Point[] = [[-50 * s, -50 + sway(0)], [-48 * s, -84 * s + sway(1)], [-14 * s, -112 * s + sway(2)]];
  const [a, b, c] = tips as [Point, Point, Point];
  brush.fill(blob([[-14, -22], a, [-32 * s, -62], b, [-18 * s, -84 * s], c, [16, -58]], 9), watery ? '#62d4ff' : '#dff8f1', {
    to: watery ? '#175fc4' : AIR.dark, axis: [...c, -10, -20], shade: watery ? 0.15 : 0.4, size: 0.6,
    inside: () => { for (const tip of tips) brush.stroke([[-4, -40], between([-4, -40], tip, 0.55), tip], watery ? '#e8feff' : '#4d8f95', watery ? 3.4 : 2.6, 0.85); },
  });
}
const between = ([ax, ay]: Point, [bx, by]: Point, k: number): Point => [ax + (bx - ax) * k, ay + (by - ay) * k];

/** A cloud of the storm. `dark` runs from 0 to 1. Repeats every two seconds. */
export function cloud(brush: Brush, [x, y]: Point, size: number, time: number, dark: number): void {
  const color = mix('#6f82a4', '#1c2238', dark);
  const puffs = [[-62, 8, 18], [-44, 0, 26], [-18, -14, 31], [16, -16, 33], [44, -2, 27], [62, 8, 18], [22, 9, 28], [-20, 10, 28]] as const;
  const at = ([dx, dy, r]: readonly [number, number, number], grow = 0): Path2D => disc(x + dx * size + wave(time, dx) * 2, y + dy * size, (r + grow) * size, (r + grow) * size * 0.8);
  for (const p of puffs) brush.light(at(p), mix(color, '#0c1022', 0.45));
  for (const p of puffs) brush.light(disc(x + p[0] * size + wave(time, p[0]) * 2, y + (p[1] - 3) * size, p[2] * size * 0.94, p[2] * size * 0.72), color);
  // Each puff has its own light, so it looks round.
  for (const [dx, dy, r] of puffs.slice(0, 6)) brush.light(disc(x + (dx - r * 0.18) * size + wave(time, dx) * 2, y + (dy - r * 0.34) * size, r * 0.62 * size, r * 0.36 * size), mix(color, '#dfeaff', 0.3));
}

/** Small lights that rise and fade. Repeats every two seconds. */
export function motes(brush: Brush, time: number, count: number, wide: number, from: number, high: number, colors: readonly Color[], r = 4.6): void {
  for (let i = 0; i < count; i++) {
    const up = cycle(time / 2, i / count + luck(i) * 0.1);
    brush.light(disc((luck(i) - 0.5) * wide + wave(time, i * 2) * 7, from - up * high, r * (1 - up), r * 1.2 * (1 - up)), colors[up < 0.4 ? 0 : 1] ?? '#ffffff');
  }
}
