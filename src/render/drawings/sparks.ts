// The pieces that effects are made of, drawn around 0,0. Flat bands of colour, like the
// characters, so that effects keep their colour in daylight. Each element has its own shapes, so
// that nobody has to rely on colour: tongues of flame, drops, chips of stone, curls of wind.
import type { ElementType } from '../../sim';
import { blob, disc, mix, Pen, type Point, poly, tube } from './draw';
import { drawStormCloud } from './evolving';
import { TRICK_PICTURES } from './tricks';
import { BONE, crest, FOUR, type Glow, GOLD, HOLLOW, PALETTES, ROCK, skull, TRIBES, WOOD } from './drawFigure';

export type Paint = (g: CanvasRenderingContext2D) => void;
export interface Picture {
  name: string;
  width: number;
  height: number;
  paint: Paint;
}

/** Texture pixels per game pixel, so that large bursts stay sharp. */
export const SHARPNESS = 1.5;
/** Pictures of a flame growing, and of a splash rising and falling. */
export const BLOOM_FRAMES = 10;
export const ROCKS = 3;
/** Pictures of one leap of a beast from the herd. */
export const BEAST_FRAMES = 6;

const lit = { glow: true };

function shard(element: ElementType): Paint {
  const { main, soft, deep, glow } = PALETTES[element];
  return (g) => {
    const pen = new Pen(g);
    if (element === 'fire') {
      pen.fill(blob([[-9, 0], [-4, -7], [13, 0], [-4, 7]]), glow[2], lit);
      pen.fill(blob([[-6, 0], [-3, -4], [7, 0], [-3, 4]]), glow[1], lit);
    } else if (element === 'water') {
      pen.fill(blob([[-12, 0], [2, -7], [10, 0], [2, 7]]), glow[2], lit);
      pen.fill(blob([[-4, -1], [3, -4], [7, -1], [3, 2]]), glow[0], lit);
    } else if (element === 'earth') {
      pen.fill(poly([[-9, 3], [-6, -7], [4, -9], [11, -1], [5, 8], [-4, 8]]), ROCK, lit);
      pen.fill(poly([[-6, -7], [4, -9], [11, -1], [1, -2]]), soft, lit);
      pen.fill(poly([[-9, 3], [1, -2], [5, 8], [-4, 8]]), deep, lit);
    } else {
      pen.fill(tube([[-13, 3], [-2, -6], [9, -3], [6, 4]], [1, 6, 5, 1]), mix(main, deep, 0.5), lit);
      pen.fill(tube([[-10, 1], [-2, -6], [8, -3]], [1, 4, 2]), glow[0], lit);
    }
  };
}

function streak(element: ElementType): Paint {
  const { glow } = PALETTES[element];
  return (g) => {
    const pen = new Pen(g);
    pen.fill(tube([[-22, 0], [6, 0], [20, 0]], [1, 7, 2]), glow[2], lit);
    pen.fill(tube([[-10, 0], [8, 0], [17, 0]], [1, 4, 1]), glow[0], lit);
  };
}

const jagged = (outer: number, inner: number, points: number): Path2D =>
  poly(
    Array.from({ length: points * 2 }, (_, i): Point => {
      const angle = (i / points) * Math.PI;
      const r = i % 2 === 0 ? outer * (i % 4 === 0 ? 1 : 0.78) : inner;
      return [Math.cos(angle) * r, Math.sin(angle) * r];
    }),
  );

function star(element: ElementType): Paint {
  const { glow } = PALETTES[element];
  return (g) => {
    const pen = new Pen(g);
    pen.fill(jagged(46, 22, 8), glow[2], lit);
    pen.fill(jagged(33, 15, 8), glow[1], lit);
    pen.fill(jagged(19, 9, 8), glow[0], lit);
  };
}

/** Three sweeps of a brush instead of a closed circle, which would look like a target marker. */
function ring(element: ElementType): Paint {
  const { glow } = PALETTES[element];
  return (g) => {
    const pen = new Pen(g);
    for (const [start, length, r] of [[0.3, 2.3, 53], [2.5, 1.7, 57], [4.5, 1.6, 50]] as const) {
      const points = Array.from({ length: 10 }, (_, k): Point => {
        const a = start + (k / 9) * length;
        return [Math.cos(a) * (r + k * 0.6), Math.sin(a) * (r + k * 0.6)];
      });
      const widths = (w: number) => points.map((_, k) => 0.5 + w * Math.sin(((k + 0.4) / 10) ** 1.6 * Math.PI));
      pen.fill(tube(points, widths(13)), glow[2], lit);
      pen.fill(tube(points, widths(6)), glow[0], lit);
    }
  };
}

/** Spokes that fly apart, for the last blow against anyone. */
function pop(g: CanvasRenderingContext2D): void {
  const pen = new Pen(g);
  const spokes = 11;
  const spoke = (i: number, near: number, far: number, wide: number) => {
    const a = ((i + ((i * 5) % 3) * 0.12) / spokes) * Math.PI * 2;
    const at = (r: number, turn = 0): Point => [Math.cos(a + turn) * r, Math.sin(a + turn) * r];
    return poly([at(near), at(far * 0.72, wide), at(far), at(far * 0.72, -wide)]);
  };
  for (let i = 0; i < spokes; i++) {
    const far = 82 + ((i * 7) % 4) * 8;
    pen.fill(spoke(i, 26, far + 6, 0.1), '#7a3410', lit);
    pen.fill(spoke(i, 31, far, 0.075), '#ffc23d', lit);
    pen.fill(spoke(i, 40, far - 12, 0.04), '#fff3c4', lit);
  }
}

/** A flake of ash that still glows along its edge. */
function ash(g: CanvasRenderingContext2D): void {
  const pen = new Pen(g);
  pen.fill(poly([[-8, 1], [-4, -6], [3, -5], [8, 0], [3, 6], [-3, 4]]), '#ff8a2e', lit);
  pen.fill(poly([[-5, 1], [-2, -4], [3, -3], [5, 0], [2, 3], [-2, 2]]), '#40262a', lit);
}

/** The spear of a Tide Spear. Its tip is 53 below 0,0. Once it is stuck, the ground hides the tip. */
const spear = (stuck: boolean): Paint => (g) => {
  const pen = new Pen(g);
  const { glow } = PALETTES.water;
  pen.fill(tube([[0, -54], [0, 24]], [5, 6.5]), WOOD, lit);
  for (const y of [-40, -34, -28]) pen.fill(tube([[-4, y], [4, y + 2]], [3, 3]), PALETTES.air.main, lit);
  pen.fill(disc(0, -55, 4), BONE, lit);
  const blade = (k: number): Path2D => stuck ? poly([[-11 * k, 16], [0, 8], [11 * k, 16], [8 * k, 42], [-7 * k, 42]]) : poly([[-11 * k, 16], [0, 8], [11 * k, 16], [6 * k, 40], [0, 53 * (0.9 + k * 0.1)], [-6 * k, 40]]);
  pen.fill(blade(1.15), '#175fc4', lit);
  pen.fill(blade(0.8), glow[1], lit);
  pen.fill(tube([[-2, 16], [-1, 38]], [3, 1]), '#ffffff', lit);
  pen.fill(tube([[0, 12], [-9, 2], [-7, -12]], [5, 6, 1]), glow[2], lit);
  if (!stuck) return;
  // A little earth that was thrown up around it.
  pen.fill(blob([[-17, 47], [-9, 38], [0, 42], [9, 37], [17, 47], [0, 51]]), '#8a6242', lit);
};

function feather(g: CanvasRenderingContext2D): void {
  const pen = new Pen(g);
  const { deep, glow, main } = PALETTES.air;
  pen.fill(blob([[-15, 3], [-7, -6], [7, -7], [16, -1], [8, 4], [-6, 5]]), mix(main, deep, 0.45), lit);
  pen.fill(blob([[-11, 2], [-5, -4], [6, -5], [12, -1], [5, 2]]), glow[0], lit);
  pen.fill(tube([[-19, 5], [-4, 0], [11, -2]], [1.5, 2, 1]), deep, lit);
}

/** Water on the ground, seen from the side. */
function puddle(g: CanvasRenderingContext2D): void {
  const pen = new Pen(g);
  const { glow } = PALETTES.water;
  pen.fill(blob([[-46, 1], [-30, -9], [-4, -8], [14, -12], [40, -6], [47, 3], [26, 10], [2, 8], [-22, 12]], 8), '#175fc4', lit);
  pen.fill(blob([[-38, 1], [-24, -6], [0, -5], [16, -8], [38, -3], [36, 4], [10, 5], [-20, 8]], 8), glow[2], lit);
  pen.fill(tube([[-22, -1], [-8, -3], [4, -2]], [1, 3.5, 1]), glow[0], lit);
  pen.fill(tube([[14, 1], [24, -1], [32, 1]], [1, 3, 1]), glow[1], lit);
}

/** The spirit of a champion, on its way home. */
const soul = (tribe: 0 | 1): Paint => (g) => {
  const [hot, warm, deep] = TRIBES[tribe];
  const light = g.createRadialGradient(0, 0, 6, 0, 0, 30);
  light.addColorStop(0, `${warm}cc`);
  light.addColorStop(1, `${warm}00`);
  g.fillStyle = light;
  g.fill(disc(0, 0, 30));
  const pen = new Pen(g);
  pen.fill(disc(0, 0, 15), deep, lit);
  pen.fill(disc(0, 0, 11.5), warm, lit);
  pen.fill(disc(-2, -2, 6.5), hot, lit);
};

/** A broken stone, without the moss of the element Earth. */
function rubble(g: CanvasRenderingContext2D): void {
  const pen = new Pen(g);
  pen.fill(poly([[-10, 4], [-7, -7], [4, -9], [12, -1], [6, 8], [-5, 8]]), '#8d7a6c', lit);
  pen.fill(poly([[-7, -7], [4, -9], [12, -1], [1, -2]]), '#c9b49c', lit);
  pen.fill(poly([[-10, 4], [1, -2], [6, 8], [-5, 8]]), '#5d4c48', lit);
}

/** One of three blades that spin around 0,0. */
function blade(element: ElementType): Paint {
  const { deep, glow } = PALETTES[element];
  return (g) => {
    const pen = new Pen(g);
    const shape = (k: number) => blob([[3, -4], [18 * k, -17 * k], [31 * k, -2], [29 * k, 14 * k], [19 * k, -2]]);
    pen.fill(shape(1.12), element === 'fire' ? '#8a2f0c' : deep, lit);
    pen.fill(shape(1), glow[1], lit);
  };
}

/** A spear of the element, pointing forward from 0,0. */
function jet(element: ElementType): Paint {
  const { glow } = PALETTES[element];
  return (g) => {
    const pen = new Pen(g);
    pen.fill(tube([[-62, 0], [10, 0], [58, 0]], [2, 22, 2]), glow[2], lit);
    pen.fill(tube([[-46, -1], [14, -1], [50, 0]], [1, 13, 2]), glow[1], lit);
    pen.fill(tube([[-20, -2], [16, -2], [40, 0]], [1, 5, 1]), glow[0], lit);
  };
}

/** The bloom of each element stands on 0,0. `t` runs from 0 to 1. */
function bloom(element: ElementType, t: number): Paint {
  const { deep, glow, main } = PALETTES[element];
  return (g) => {
    const pen = new Pen(g);
    if (element === 'fire') {
      const size = Math.sin(Math.min(1, t * 1.25 + 0.2) * Math.PI * 0.62);
      pen.flame([0, 0], 60 * (1 - t * 0.4), 96 * size, t * 0.8, glow, 10 * t);
    } else if (element === 'water') {
      // A crown of water that opens and falls.
      const rise = Math.sin((t * 0.8 + 0.18) * Math.PI);
      const base = 17 + t * 13;
      for (const [layer, color] of [[1, glow[2]], [0.68, glow[1]], [0.3, glow[0]]] as const) {
        const points: Point[] = [];
        const tips = [[-1, 0.62], [-0.45, 0.95], [0.12, 1.15], [0.6, 0.85], [1.05, 0.55]] as const;
        points.push([-base * layer, 0]);
        tips.forEach(([k, h], n) => {
          const x = k * (24 + t * 22) * (0.5 + layer * 0.5);
          const y = -74 * h * rise * layer;
          points.push([x - 4 * layer, y * 0.86], [x + 2, y]);
          const next = tips[n + 1];
          if (next !== undefined) points.push([((k + next[0]) / 2) * (18 + t * 8) * layer, y * (0.42 - t * 0.2)]);
        });
        points.push([base * layer, 0], [0, 7 * layer]);
        pen.fill(blob(points), color, lit);
      }
      for (const [k, h] of [[-1.15, 0.8], [-0.2, 1.3], [0.75, 1.05], [1.25, 0.7]] as const) {
        const [x, y] = [k * (26 + t * 24), -74 * h * rise];
        pen.fill(disc(x, y, 6.5 * (1 - t * 0.6)), glow[2], lit);
        pen.fill(disc(x - 1, y - 1.5, 3 * (1 - t * 0.6)), glow[0], lit);
      }
    } else if (element === 'air') {
      // A small whirlwind, wide at the top.
      const fade = 1 - t * 0.6;
      for (let i = 4; i >= 0; i--) {
        const y = -7 - i * 18;
        const w = (13 + i * 9) * (0.6 + t * 0.5);
        const turn = t * 8 + i * 1.1;
        const points = Array.from({ length: 11 }, (_, k): Point => {
          const a = turn + (k / 10) * 4.6;
          return [Math.cos(a) * w, y + Math.sin(a) * w * 0.32];
        });
        const widths = (size: number) => points.map((_, k) => 0.5 + size * fade * Math.sin((((k + 0.4) / 11) ** 1.4) * Math.PI));
        pen.fill(tube(points, widths(16)), mix(main, deep, 0.35), lit);
        pen.fill(tube(points, widths(11)), main, lit);
        pen.fill(tube(points, widths(4)), glow[0], lit);
      }
    } else {
      pen.fill(disc(0, 0, 30 * t + 8, 8), main, lit);
    }
  };
}

/** Stone that breaks out of the ground. */
function rock(i: number): Paint {
  const { main } = PALETTES.earth;
  return (g) => {
    const pen = new Pen(g);
    const tip = -70 - i * 9;
    const lean = (i - 1) * 7;
    pen.fill(poly([[-23, 6], [-17, -26], [-10, -48], [lean, tip], [12, -44], [19, -18], [25, 6]]), ROCK);
    pen.fill(poly([[-14, -38], [-10, -48], [lean, tip], [12, -44], [14, -36], [5, -46], [-4, -36]]), main);
    pen.stroke([[-5, -34], [-10, -22], [3, -14], [-3, 1]], PALETTES.water.glow[1], 4);
  };
}

const cloud = (color: string): Paint => (g) => {
  g.fillStyle = color;
  for (const [x, y, r] of [[-11, 5, 13], [4, 7, 14], [-3, -7, 13], [12, -2, 10]] as const) g.fill(disc(x, y, r));
};

/** Lighter than the road, with a dark side, so that it stands out from it. */
const stepDust: Paint = (g) => {
  g.translate(0, 3);
  cloud('#a5835a')(g);
  g.translate(-1, -4);
  cloud('#f4e7c8')(g);
};

const chip = (color: string, points: readonly Point[]): Paint => (g) => {
  new Pen(g).fill(poly(points), color);
};

type Mood = 'strike' | 'rally' | 'unbroken';
const BODIES: Record<Mood, Glow> = {
  strike: PALETTES.fire.glow,
  rally: ['#fffbe0', '#d8f58a', '#5fb54a'],
  unbroken: ['#ffffff', '#c9f3ff', '#58aee0'],
};
const MANES: Record<Mood, readonly ElementType[]> = {
  strike: FOUR,
  rally: ['earth', 'air', 'earth', 'air'],
  unbroken: ['air', 'water', 'air', 'water'],
};

/** The champion's beast as a giant spirit: burning with its four elements, glowing with new life, or cold as a ghost that came back. */
function spirit(mood: Mood): Paint {
  const { fire, earth, air } = PALETTES;
  const angry = mood !== 'rally';
  const body = BODIES[mood];
  return (g) => {
    const pen = new Pen(g);
    const gape = angry ? 7 : 0;
    pen.at([-22, 148], 0, () => {
      // A mane that streams away behind it.
      MANES[mood].forEach((name, i) => {
        const y = -78 + i * 17;
        pen.fill(tube([[6, y + 8], [-28, y - 6 + i * 3], [-58, y + 12], [-82 + i * 7, y - 4]], [24, 22, 14, 2]), PALETTES[name].glow[2], lit);
        pen.fill(tube([[6, y + 8], [-24, y - 3 + i * 3], [-48, y + 11]], [12, 11, 2]), PALETTES[name].glow[1], lit);
      });
      pen.fill(blob([[-20, -16], [-24, -58], [2, -76], [32, -64], [48, -36], [36, -14], [8, -4]], 7), body[2], lit);
      pen.fill(blob([[-4, -22], [-6, -46], [16, -46], [42, -34], [30, -18]], 7), HOLLOW, lit);
      const wear = { pen, type: 'champion', main: angry ? fire : earth, second: air, sway: () => 0, time: 0, angry } as const;
      crest(wear);
      // The lower jaw, wide open for a roar.
      pen.fill(blob([[-2, -26], [16, -20 + gape], [44, -14 + gape * 1.6], [54, -20 + gape * 1.6], [46, -4 + gape * 1.6], [16, -6 + gape]], 7), BONE, { bright: true });
      for (const x of [28, 42]) pen.fill(poly([[x - 4, -13 + gape * 1.3], [x + 4, -13 + gape * 1.3], [x, -25 + gape * 1.3]]), BONE, { bright: true });
      skull(wear);
      pen.fill(disc(23, -55, 9, 7), HOLLOW, lit);
      pen.fill(disc(23, -55, 6), body[2], lit);
      pen.fill(disc(23, -55, 3.4), GOLD[1], lit);
    }, 1.75);
    // The light of the spirit falls over all of it, from below.
    const light = g.createLinearGradient(0, 150, 0, -120);
    light.addColorStop(0, `${body[2]}cc`);
    light.addColorStop(0.42, `${body[2]}22`);
    light.addColorStop(1, `${body[2]}00`);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = light;
    g.fillRect(-170, -150, 340, 300);
    g.globalCompositeOperation = 'source-over';
  };
}

/** One beast of a stampeding herd: a dark body with a burning edge, its antlers lowered. Its hooves are at y = 55. */
function beast(element: ElementType, t: number): Paint {
  const { deep, glow, main } = PALETTES[element];
  return (g) => {
    const pen = new Pen(g);
    const turn = t * Math.PI * 2;
    // Stretched while it leaps, and gathered while it lands.
    const stretch = Math.sin(turn);
    pen.at([-8, -stretch * 5], stretch * 0.05, () => {
      const leg = (x: number, side: number, late: number, far: boolean) => {
        const swing = Math.sin(turn + late) * side;
        const lift = Math.max(0, Math.cos(turn + late)) * 12;
        const points: Point[] = [[x, 6], [x + swing * 16 + side * 5, 28 - lift * 0.4], [x + swing * 36, 53 - lift]];
        pen.fill(tube(points, [22, 13, 9]), glow[2], lit);
        if (!far) pen.fill(tube(points, [14, 7, 4]), deep, lit);
      };
      leg(-42, -1, 0.5, true);
      leg(30, 1, 0.5, true);
      // The mane and tail stream behind it.
      for (const [y, long] of [[-26, 34], [-12, 46], [4, 30]] as const) {
        pen.fill(tube([[-20, y], [-52, y - 6 + stretch * 5], [-62 - long * 0.6, y + 6 - stretch * 4]], [26, 18, 1]), glow[2], lit);
        pen.fill(tube([[-20, y], [-48, y - 4 + stretch * 5], [-54 - long * 0.3, y + 4]], [14, 9, 1]), glow[1], lit);
      }
      const hide = (k: number) => blob([[-58 * k, -2], [-46 * k, -28 * k], [-6, -32 * k], [22, -46 * k], [50 * k, -30 * k], [48 * k, 6 * k], [16, 20 * k], [-34 * k, 17 * k]], 7);
      pen.fill(hide(1.1), glow[2], lit);
      pen.fill(hide(0.94), deep, lit);
      pen.fill(tube([[-40, -14], [-4, -20], [26, -30]], [2, 9, 3]), main, lit);
      leg(-34, -1, 0, false);
      leg(38, 1, 0, false);
      pen.at([34, 16], 0.42, () => {
        const wear = { pen, type: 'champion', main: PALETTES[element], second: PALETTES[element], sway: () => 0, time: 0, angry: true } as const;
        crest(wear);
        skull(wear);
        pen.fill(disc(23, -55, 9, 7), HOLLOW, lit);
        pen.fill(disc(23, -55, 6), glow[1], lit);
      }, 0.66);
    });
  };
}

/** Falls slowly where Rally brings life back. */
const leaf: Paint = (g) => {
  const pen = new Pen(g);
  pen.fill(blob([[-12, 0], [0, -8], [13, 0], [0, 8]]), PALETTES.earth.glow[2], lit);
  pen.fill(blob([[-7, 0], [1, -4], [10, 0]]), PALETTES.earth.glow[1], lit);
};

export const PICTURES: readonly Picture[] = [
  ...(['fire', 'water', 'earth', 'air'] as const).flatMap((element): Picture[] => [
    { name: `${element}-shard`, width: 32, height: 24, paint: shard(element) },
    { name: `${element}-streak`, width: 48, height: 14, paint: streak(element) },
    { name: `${element}-star`, width: 98, height: 98, paint: star(element) },
    { name: `${element}-ring`, width: 126, height: 126, paint: ring(element) },
    { name: `${element}-blade`, width: 76, height: 76, paint: blade(element) },
    { name: `${element}-jet`, width: 130, height: 30, paint: jet(element) },
    ...(element === 'earth' ? [] : Array.from({ length: BLOOM_FRAMES }, (_, i): Picture => ({ name: `${element}-bloom${i}`, width: 120, height: 220, paint: bloom(element, i / (BLOOM_FRAMES - 1)) }))),
  ]),
  ...Array.from({ length: ROCKS }, (_, i): Picture => ({ name: `rock${i}`, width: 64, height: 200, paint: rock(i) })),
  { name: 'pop', width: 230, height: 230, paint: pop },
  { name: 'spear', width: 46, height: 120, paint: spear(false) },
  { name: 'spear-stuck', width: 46, height: 120, paint: spear(true) },
  { name: 'feather', width: 42, height: 20, paint: feather },
  { name: 'puddle', width: 104, height: 32, paint: puddle },
  { name: 'soul0', width: 62, height: 62, paint: soul(0) },
  { name: 'soul1', width: 62, height: 62, paint: soul(1) },
  { name: 'rubble', width: 30, height: 26, paint: rubble },
  { name: 'ash', width: 20, height: 16, paint: ash },
  { name: 'dust', width: 56, height: 56, paint: cloud('#c9b48c') },
  { name: 'step-dust', width: 60, height: 62, paint: stepDust },
  { name: 'smoke', width: 56, height: 56, paint: cloud('#4a3d52') },
  { name: 'wood', width: 34, height: 18, paint: chip(WOOD, [[-14, -4], [13, -6], [15, 3], [-12, 6]]) },
  { name: 'bone', width: 34, height: 22, paint: chip(BONE, [[-14, 3], [-6, -7], [14, -5], [4, 7]]) },
  ...(['strike', 'rally', 'unbroken'] as const).map((mood): Picture => ({ name: `spirit-${mood}`, width: 336, height: 300, paint: spirit(mood) })),
  ...FOUR.flatMap((element) => Array.from({ length: BEAST_FRAMES }, (_, i): Picture => ({ name: `${element}-beast${i}`, width: 200, height: 170, paint: beast(element, i / BEAST_FRAMES) }))),
  { name: 'storm-cloud', width: 170, height: 84, paint: (g) => { g.scale(0.455, 0.455); drawStormCloud(g, 2.4, 0); } },
  ...TRICK_PICTURES,
  { name: 'leaf', width: 30, height: 20, paint: leaf },
  { name: 'shadow', width: 64, height: 24, paint: (g) => { new Pen(g).fill(disc(0, 0, 28, 9), HOLLOW, lit); } },
];
