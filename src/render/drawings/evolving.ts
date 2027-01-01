// Everything the owner chose for gatherers who evolve. All of it is in the game,
// and mockups/evolving.html shows it together. Something evolved has one or two elements, main one
// first.
import type { ElementType } from '../../sim';
import { drawLodge } from './buildings';
import { blob, clamp, disc, mix, Pen, type Point, poly, tube } from './draw';
import { BONE, drawFigure, type Glow, GOLD, HOLLOW, PALETTES, ROCK, WOOD } from './drawFigure';
import { type Pose, poseOf } from './poses';

export type Learned = readonly [ElementType] | readonly [ElementType, ElementType];

const TAU = Math.PI * 2;
const lit = { glow: true };
const bright = { bright: true };
const { fire, water, earth, air } = PALETTES;
const second = (learned: Learned): ElementType => learned[1] ?? learned[0];

/** Paints around a point, and leaves the canvas as it was. */
function at(g: CanvasRenderingContext2D, [x, y]: Point, scale: number, paint: () => void): void {
  new Pen(g).at([x, y], 0, paint, scale);
}

// ---------- Ready to evolve ----------

/** Floats above the head of a gatherer that is ready. Drawn around the gatherer's feet. */
export function drawSeed(g: CanvasRenderingContext2D, learned: Learned, time: number): void {
  const pen = new Pen(g);
  const y = -184 + Math.sin((time / 2) * TAU) * 6;
  const seed = (k: number) => blob([[0, y - 32 * k], [21 * k, y - 4 * k], [15 * k, y + 21 * k], [-15 * k, y + 21 * k], [-21 * k, y - 4 * k]], 5);
  const [first, other] = [PALETTES[learned[0]].glow, PALETTES[second(learned)].glow];
  pen.fill(seed(1.3), '#fff7e0', lit);
  const half = (k: number, left: string, right: string) => {
    pen.fill(seed(k), left, lit);
    g.save();
    g.clip(seed(k));
    g.fillStyle = right;
    g.fillRect(0, y - 60, 60, 120);
    g.restore();
  };
  half(1.05, first[2], other[2]);
  half(0.6, first[1], other[1]);
  pen.fill(disc(-4, y - 6, 4, 6), '#ffffff', lit);
}

// ---------- Evolved gatherers ----------

function spiral(pen: Pen, r: number, turns: number, width: number, color: string, turn: number): void {
  const points = Array.from({ length: 22 }, (_, i): Point => {
    const k = i / 21;
    const a = turn + k * turns * TAU;
    return [Math.cos(a) * r * (0.16 + k * 0.84), Math.sin(a) * r * (0.16 + k * 0.84)];
  });
  pen.fill(tube(points, points.map((_, i) => width * (0.35 + Math.sin((i / 21) * Math.PI * 0.8)))), color, lit);
}

/** From the feet of a gatherer to the middle of the sign on its back, and how large that is. */
export const SIGN = { x: -10, y: -98, scale: 1.12 };

/**
 * A sign for each element, and one for each pair that has its own upgrades. Drawn around its middle.
 * Repeats every 2 seconds.
 */
export function drawSign(g: CanvasRenderingContext2D, learned: Learned, time: number): void {
  const pen = new Pen(g);
  if (learned.length === 2) {
    // A burning whirlwind: long flames that all bend the same way, unlike the straight sun.
    const turn = (time / 2) * (TAU / 4);
    for (const [size, color] of [[1, fire.glow[2]], [0.76, fire.glow[1]]] as const) {
      for (let i = 0; i < 4; i++) {
        pen.at([0, 0], turn + (i / 4) * TAU, () => {
          pen.fill(blob([[6 * size, -36 * size], [54 * size, -46 * size], [92 * size, -14 * size], [100 * size, 34 * size], [70 * size, 6 * size], [30 * size, 12 * size]], 7), color, lit);
        });
      }
    }
    pen.fill(disc(0, 0, 47), '#2f6f78', lit);
    spiral(pen, 45, 1.5, 13, air.glow[0], -turn);
    return;
  }
  const [element] = learned;
  if (element === 'fire') {
    const sun = (r: number, inner: number) =>
      poly(Array.from({ length: 18 }, (_, i): Point => {
        const a = (time / 2) * (TAU / 9) + (i / 9) * Math.PI;
        return [Math.cos(a) * (i % 2 ? inner : r), Math.sin(a) * (i % 2 ? inner : r)];
      }));
    pen.fill(sun(76, 50), fire.glow[2], lit);
    pen.fill(sun(58, 41), fire.glow[1], lit);
    pen.fill(disc(0, 0, 31), fire.main, lit);
  } else if (element === 'water') {
    // A wave that curls over the gatherer.
    const s = Math.sin(time * Math.PI) * 4;
    pen.fill(blob([[-60, 44], [-78, -8], [-50, -66], [8, -84 + s], [62, -58], [60, -22 + s], [32, -40], [2, -34], [-12, 2], [0, 44]], 7), water.glow[2], lit);
    pen.fill(blob([[-46, 36], [-58, -6], [-36, -50], [8, -65 + s], [44, -50], [10, -50], [-22, -22], [-24, 20]], 7), water.glow[1], lit);
    for (const [x, y, r] of [[60, -74, 9], [78, -52, 7], [36, -92, 7]] as const) pen.fill(disc(x, y + s, r), water.glow[0], lit);
  } else if (element === 'earth') {
    pen.fill(poly([[-48, 56], [-58, -30], [-32, -80], [12, -92], [48, -62], [56, 0], [44, 56]]), ROCK);
    pen.fill(poly([[-58, -30], [-32, -80], [12, -92], [48, -62], [10, -68], [-22, -56]]), earth.main, bright);
    pen.stroke([[-36, 10], [-36, -28], [0, -54], [34, -28], [34, 10]], earth.glow[1], 9);
  } else {
    pen.fill(disc(0, 0, 62), '#4f8f90', lit);
    spiral(pen, 76, 1.7, 17, air.glow[0], (time / 2) * TAU);
  }
}

/** What holds the sign on its back. Drawn over the gatherer. */
export function drawStrap(g: CanvasRenderingContext2D, color: string = GOLD[2]): void {
  const pen = new Pen(g);
  pen.fill(tube([[-26, -74], [0, -68], [25, -76]], [9, 11, 9]), color, bright);
  pen.fill(disc(3, -66, 8), GOLD[1], bright);
}

/** An evolved gatherer carries the sign of what it learned on its back. */
export function drawEvolvedGatherer(g: CanvasRenderingContext2D, learned: Learned, pose: Pose): void {
  const bob = pose.action === 'walk' ? Math.sin(pose.phase * TAU * 2) * 3 : 0;
  at(g, [SIGN.x, SIGN.y + bob], SIGN.scale, () => {
    drawSign(g, learned, pose.time);
  });
  drawFigure(g, 'gatherer', pose, learned[0]);
  drawStrap(g, learned.length === 2 ? air.main : undefined);
}

// ---------- The great lodge. The Spirit Tree replaced it, and only mockups still show it ----------

/** What is inside the great lodge. `power` runs from 0 to 1, just before it comes out. */
export interface Brewing {
  learned: Learned;
  power: number;
}

/** A sleeping beast, as wide as a lodge. Its eyes open while someone evolves inside. */
export function drawGreatLodge(g: CanvasRenderingContext2D, brewing: Brewing | null, time: number, roar = 0): void {
  const pen = new Pen(g);
  const glow: Glow = brewing === null ? GOLD : PALETTES[brewing.learned[0]].glow;
  const other: Glow = brewing === null ? GOLD : PALETTES[second(brewing.learned)].glow;
  const power = brewing?.power ?? 0;
  pen.fill(disc(0, 8, 190, 26), '#1a1626', lit);
  // A mossy back behind an enormous skull. It breathes in its sleep.
  const breath = Math.sin(time * Math.PI) * 3;
  pen.fill(blob([[-176, 10], [-182, -84], [-110, -176 - breath], [10, -206 - breath], [120, -170 - breath], [176, -80], [172, 10]], 7), '#6a5a52');
  pen.fill(blob([[-182, -84], [-110, -178 - breath], [10, -208 - breath], [120, -172 - breath], [172, -90], [100, -128], [30, -150], [-60, -132], [-120, -104]], 7), earth.main);
  const shake = power > 0.9 ? Math.sin(time * TAU * 6) * 3 : 0;
  at(g, [shake, 0], 1, () => {
    pen.fill(poly([[-98, -108], [-104, 12], [104, 12], [98, -108]]), HOLLOW, lit);
    if (brewing !== null) {
      pen.fill(poly([[-60, 12], [-54, -62], [0, -84], [54, -62], [60, 12]]), glow[2], lit);
      pen.fill(poly([[-36, 12], [-32, -40], [0, -58], [32, -40], [36, 12]]), other[1], lit);
    }
    at(g, [0, -34 * clamp(roar)], 1, () => {
      for (const side of [-1, 1]) pen.fill(tube([[side * 74, -166], [side * 152, -190], [side * 190, -256], [side * 150, -310]], [42, 36, 22, 3]), BONE, bright);
      pen.fill(blob([[-116, -78], [-124, -150], [-72, -220], [0, -238], [72, -220], [124, -150], [116, -78], [62, -62], [0, -92], [-62, -62]], 8), BONE, bright);
      for (const x of [-96, -62, 62, 96]) pen.fill(poly([[x - 14, -76], [x + 14, -76], [x + (x < 0 ? 4 : -4), -22]]), BONE, bright);
      for (const side of [-1, 1]) {
        pen.fill(blob([[side * 24, -138], [side * 44, -172], [side * 86, -168], [side * 84, -132], [side * 52, -120]], 7), HOLLOW, lit);
        if (brewing === null) pen.stroke([[side * 36, -144], [side * 56, -138], [side * 76, -146]], '#8f8478', 6);
        else {
          const r = 10 + power * 7 + Math.sin(time * TAU) * 2;
          const [outer, inner] = side < 0 ? [glow[2], glow[1]] : [other[2], other[1]];
          pen.fill(disc(side * 57, -146, r * 1.35), outer, lit);
          pen.fill(disc(side * 57, -146, r), inner, lit);
          pen.fill(disc(side * 57, -146, r * 0.45), '#ffffff', lit);
        }
        pen.fill(poly([[side * 7, -112], [side * 20, -100], [side * 8, -92]]), HOLLOW, lit);
      }
      pen.stroke([[-34, -214], [0, -196], [34, -214]], brewing === null ? '#a08d70' : glow[2], 9);
    });
  });
}

// ---------- Fortified buildings ----------

/** Stands left of a fortified building's door. Drawn around the foot of the totem. */
export function drawTotem(g: CanvasRenderingContext2D, learned: Learned, time: number): void {
  const pen = new Pen(g);
  const beat = Math.max(0, Math.sin(time * TAU));
  const [first] = learned;
  const { main, glow } = PALETTES[first];
  pen.fill(disc(0, 2, 34, 9), '#1a1626', lit);
  pen.fill(tube([[0, 0], [0, -88], [0, -186]], [34, 31, 27]), WOOD);
  learned.forEach((element, i) => {
    for (const y of [-46, -110]) pen.fill(tube([[-17, y - i * 19], [17, y - i * 19]], [13, 13]), PALETTES[element].main, bright);
  });
  // The crest is behind the face.
  const crestOf = (element: ElementType) => {
    const s = Math.sin(time * Math.PI) * 4;
    if (element === 'fire') pen.flame([0, -226], 58, 82, time, fire.glow, 0);
    else if (element === 'water') pen.fill(blob([[-22, -220], [-34, -262 + s], [-10, -248], [4, -286 + s], [16, -246], [34, -258 - s], [24, -218]], 7), water.glow[1], lit);
    else if (element === 'earth') {
      for (const side of [-1, 1]) {
        pen.fill(tube([[side * 20, -228], [side * 44, -262]], [13, 5]), WOOD, bright);
        pen.fill(disc(side * 46, -268, 21, 16), earth.soft, bright);
      }
    } else for (const [i, x] of [-26, 0, 26].entries()) pen.fill(tube([[x * 0.5, -226], [x, -256], [x * 1.7 + s, -282 + Math.abs(x) * 0.5]], [14, 18, 2]), i === 1 ? air.soft : air.main, bright);
  };
  for (const element of [...learned].reverse()) crestOf(element);
  pen.fill(blob([[-34, -174], [-38, -218], [0, -242], [38, -218], [34, -174], [0, -160]], 7), main, bright);
  for (const x of [-15, 15]) pen.fill(disc(x, -198, 8 + beat * 3), glow[0], lit);
  pen.fill(poly([[-14, -180], [14, -180], [8, -172], [-8, -172]]), HOLLOW, lit);
}

// ---------- The mark on a stronghold ----------

function badge(pen: Pen, element: ElementType): void {
  const { glow } = PALETTES[element];
  if (element === 'fire') pen.flame([0, 24], 42, 60, 0.2, glow, 0);
  else if (element === 'water') {
    pen.fill(blob([[0, -32], [18, 2], [10, 20], [-10, 20], [-18, 2]], 6), glow[2], lit);
    pen.fill(blob([[0, -14], [9, 6], [0, 14], [-9, 6]], 6), glow[1], lit);
  } else if (element === 'earth') {
    pen.fill(poly([[-22, 6], [-12, -22], [12, -24], [22, 0], [12, 20], [-10, 20]]), glow[2], lit);
    pen.fill(poly([[-12, 6], [0, -12], [12, 6], [0, 0]]), glow[0], lit);
  } else pen.fill(tube([[-20, 10], [4, 14], [20, 0], [8, -16], [-6, -8], [2, 0]], [3, 9, 11, 9, 6, 2]), glow[0], lit);
}

/**
 * A line between the towers of a stronghold, with a pennant for each finished evolution, in order.
 * Drawn around the stronghold's gate. `arrival` runs from 0 to 1 for the last one.
 */
export function drawPennants(g: CanvasRenderingContext2D, evolutions: readonly (readonly ElementType[])[], time: number, arrival = 1): void {
  if (evolutions.length === 0) return;
  const pen = new Pen(g);
  const [end, top] = [172, -330];
  for (const x of [-end, end]) pen.fill(tube([[x, -236], [x, top - 8]], [9, 7]), WOOD);
  pen.stroke([[-end, top], [-60, top + 24], [60, top + 24], [end, top]], '#4a3830', 5);
  const step = Math.min(70, 290 / Math.max(1, evolutions.length - 1));
  evolutions.forEach((learned, i) => {
    const x = -138 + i * step;
    const k = i === evolutions.length - 1 ? clamp(arrival) : 1;
    const grown = 1 - (1 - k) ** 3 + Math.sin(k * Math.PI) * 0.7;
    const s = Math.sin(time * Math.PI + i) * 4;
    at(g, [x, top + 26 - Math.abs(x) * 0.13], Math.min(1, step / 58) * grown, () => {
      const shape = poly([[-30, 0], [30, 0], [26 + s, 62], [s, 84], [-26 + s, 62]]);
      pen.fill(shape, '#2a1f33', bright);
      learned.forEach((element, n) => {
        // Two or more go down in a zigzag.
        const alone = learned.length === 1;
        const [x, y] = alone ? [0, 36] : [n % 2 === 0 ? -11 : 12, learned.length === 2 ? 28 + n * 20 : 18 + n * 14];
        at(g, [s * 0.5 + x, y], alone ? 0.9 : learned.length === 2 ? 0.62 : 0.46, () => {
          badge(pen, element);
        });
      });
    });
  });
}

// ---------- The Stormcaller ----------

/** When its lightning strikes, as a share of the attack. */
export const STORM_STRIKE = 0.42;
const CLOUD = '#5b6b86';

function puffs(pen: Pen, [x, y]: Point, size: number, time: number, dark: number): void {
  for (const [dx, dy, r] of [[-44, 4, 24], [-18, -12, 30], [16, -14, 32], [44, 2, 25], [0, 8, 30]] as const) {
    pen.fill(disc(x + dx * size + Math.sin(time * Math.PI + dx) * 2, y + dy * size, r * size, r * size * 0.8), mix(CLOUD, '#20263a', dark), dy < 0 ? bright : {});
  }
}

/** The cloud over its enemies, which drops a bolt on each. Drawn around the middle of the cloud. */
export function drawStormCloud(g: CanvasRenderingContext2D, size: number, time: number): void {
  puffs(new Pen(g), [0, 0], size, time, 0.45);
}

/**
 * Rides a small thundercloud. It keeps the long beak, because it counts as Ranged. `attack` is the
 * share of an attack, or null while it rests.
 */
export function drawStormcaller(g: CanvasRenderingContext2D, attack: number | null, time: number): void {
  const pen = new Pen(g);
  const eased = (t: number) => 1 - (1 - clamp(t)) ** 3;
  const raise = attack === null ? 0 : attack < STORM_STRIKE ? eased(attack / STORM_STRIKE) : clamp(1 - (attack - STORM_STRIKE) / 0.12);
  const push = attack === null || attack < STORM_STRIKE ? 0 : clamp(1 - (attack - STORM_STRIKE) / 0.4);
  const rest = poseOf('ranged', 'idle', (time / 2) % 1, time);
  const move = (from: Point, up: Point, down: Point): Point => [from[0] + (up[0] - from[0]) * raise + (down[0] - from[0]) * push, from[1] + (up[1] - from[1]) * raise + (down[1] - from[1]) * push];
  const pose: Pose = {
    ...rest,
    // The only moment of a Ranged attack with empty hands and no streak.
    action: 'attack',
    phase: 0.8,
    angry: attack !== null && attack > 0.12 && attack < 0.8,
    near: move(rest.near, [0.15, -0.95], [0.95, -0.1]),
    far: move(rest.far, [0.5, -0.9], [0.95, 0.1]),
    lean: rest.lean - raise * 0.14 + push * 0.22,
  };
  const float = -34 + Math.sin(time * Math.PI) * 6;
  puffs(pen, [0, float + 8], 1.25, time, 0.35);
  at(g, [0, float], 1, () => {
    drawFigure(g, 'ranged', pose);
  });
  puffs(pen, [6, float + 18], 1.1, time + 0.5, 0.05);
  // Light gathers in the cloud before it strikes.
  if (raise > 0.15) {
    for (const [x, r] of [[-26, 9], [8, 12], [38, 8]] as const) {
      pen.fill(disc(x, float + 22, r * raise), fire.glow[1], lit);
      pen.fill(disc(x, float + 22, r * raise * 0.5), '#ffffff', lit);
    }
  }
}

/** The lodge that sends out Stormcallers: a Ranged one, under a thundercloud of its own. */
export function drawStormLodge(g: CanvasRenderingContext2D, time: number): void {
  drawLodge(g, 'ranged', time);
  drawBolt(g, [-96, -236], [-122, -120], 11, Math.floor(time * 2));
  drawBolt(g, [92, -236], [118, -124], 11, 3 + Math.floor(time * 2 + 0.5));
  puffs(new Pen(g), [0, -262], 2.1, time, 0.4);
}

/** The corners of a bolt. The same seed always gives the same shape. */
export function boltPoints(from: Point, to: Point, seed: number): Point[] {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const steps = Math.max(4, Math.round(long / 26));
  const [nx, ny] = [-(to[1] - from[1]) / long, (to[0] - from[0]) / long];
  return Array.from({ length: steps + 1 }, (_, i): Point => {
    const k = i / steps;
    const off = i === 0 || i === steps ? 0 : (i % 2 ? 1 : -1) * (7 + ((seed * 31 + i * 17) % 13));
    return [from[0] + (to[0] - from[0]) * k + nx * off, from[1] + (to[1] - from[1]) * k + ny * off];
  });
}

/** Lightning made of Fire and Air. */
export function drawBolt(g: CanvasRenderingContext2D, from: Point, to: Point, width: number, seed: number): void {
  const points = boltPoints(from, to, seed);
  const pen = new Pen(g);
  pen.stroke(points, fire.glow[2], width);
  pen.stroke(points, fire.glow[1], width * 0.6);
  pen.stroke(points, '#fffbea', width * 0.26);
}
