import {
  type DeepReadonly,
  type ElementType,
  losesTo,
  type Power,
  powerId,
  type PowerId,
} from '../../../sim';
import { clamp, type Point } from '../../drawings/draw';
import { FOUR, PALETTES } from '../../drawings/drawFigure';
import { scatter } from '../../drawings/clash';
import { WILD } from '../../drawings/pieces';
import type { Stamps } from './Stamps';
import { ease, GROUND, part } from './story';

// The powers at the reveal, put together from painted pieces. The same ideas as in `powers.ts`, which draws them for styles
// without such pieces.

const TAU = Math.PI * 2;
interface Show {
  lights: Stamps;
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
const GOLDEN = ['#fffbe6', '#ffcf52', '#d8841c'] as const;

/** A ring of brush strokes with a quarter for each colour. It turns with `turn`. */
export function drawRing(
  lights: Stamps,
  x: number,
  y: number,
  r: number,
  turn: number,
  alpha: number,
  colors: readonly string[],
): void {
  for (let i = 0; i < 4; i++) {
    const size: Point = [r / 100, r / 100];
    lights.light('arc', x, y, size, turn + (i * TAU) / 4, alpha, colors[i % colors.length]);
  }
}

function fires(
  { lights, x, k, time }: Show,
  places: readonly Point[],
  swell: (i: number) => number,
) {
  places.forEach(([off, tall], i) => {
    const high = (tall / 100) * swell(i) * k * (1 + Math.sin(time * 11 + i * 2) * 0.07);
    const lean = Math.sin(time * 7 + i * 1.7) * 0.05;
    lights.glow(x + off, GROUND - 20, 95, 60, '#ff7a24', 0.5 * clamp(high));
    lights.light(`flame${i % 2}`, x + off, GROUND + 6, [Math.sqrt(high) * 1.9, high], lean, 1);
  });
}

/** The ground bursts in three places, one after another, again and again. */
function eruptions(show: Show): void {
  const { lights, x, k, time } = show;
  const at = (i: number) => (time * 0.75 + 1 - i * 0.28) % 1;
  fires(
    show,
    [
      [-190, 300],
      [190, 300],
      [0, 330],
    ],
    (i) => Math.min(1, at(i) * 5) * (1 - at(i) ** 2),
  );
  [-190, 190, 0].forEach((off, i) => {
    const n = at(i);
    for (let stone = 0; stone < 7; stone++) {
      const dx = (scatter(stone + i * 9) - 0.5) * 360;
      const y = GROUND - (380 + scatter(stone * 3) * 180) * n + 420 * n * n;
      const r = (0.7 + scatter(stone * 5) * 0.8) * k * (1 - n);
      lights.glow(x + off + dx * n, y, r * 24, r * 24, '#ff6a1c', 0.8);
      lights.light('chunk', x + off + dx * n, y, [r, r], n * 6 + stone, 1);
    }
  });
}

/** Its own strength burns around it like a pyre. */
function pyre(show: Show): void {
  const places = Array.from({ length: 9 }, (_, i): Point => {
    const off = (i - 4) / 4;
    return [off * 205, 300 - Math.abs(off) * 150 + ((i * 61) % 50)];
  });
  fires(show, places, () => 1);
}

/** Lightning falls around it. Fewer than three new bolts in a second, even with both champions. */
function lightnings({ lights, x, k, time }: Show): void {
  [-210, -120, 128, 214].forEach((off, i) => {
    const beat = time * 0.35 + i * 0.25;
    const n = beat % 1;
    const alpha = k * (n < 0.62 ? 1 : 1 - (n - 0.62) / 0.38);
    const name = `bolt${(i + Math.floor(beat)) % 3}`;
    lights.glow(x + off, GROUND - 4, 90, 34, '#6fd8ff', alpha);
    lights.light(name, x + off * 0.8, 92, [i % 2 ? 1 : -1, 1.03], -off * 0.00065, alpha);
  });
  for (let i = 0; i < 9; i++) {
    const r = (0.8 + scatter(i * 3) * 0.4) * k;
    const y = 66 + (i % 2) * 16 + Math.sin(time * 2 + i) * 4;
    lights.light('cloud', x + (i - 4) * 58, y, [i % 2 ? r : -r, r], 0, 0.95 * k);
  }
}

/** The wind of its own nature whirls around it. */
function whirl({ lights, x, k, time }: Show): void {
  for (let i = 0; i < 6; i++) {
    const r = ((112 + i * 34) * k) / 100;
    // Each picture fades into the next one.
    const now = (time * 9 + i * 0.7) % 4;
    for (let n = 0; n < 4; n++) {
      const off = Math.abs(((n - now + 6) % 4) - 2);
      const y = GROUND - 14 - i * 56 * k;
      lights.light(`gust${n}`, x + Math.sin(time * 3 + i) * 7, y, [r, r], 0, clamp(1.4 - off));
    }
  }
}

/** Great stones grow out of the ground on both sides of it, and gems float. */
function stones({ lights, x, k, time }: Show): void {
  for (let i = 7; i >= 0; i--) {
    const side = i % 2 ? 1 : -1;
    const row = Math.floor(i / 2);
    const tall = (300 - row * 54 + scatter(i) * 30) * ease(k * 1.3 - row * 0.1);
    const wide = (2.3 - row * 0.22) * side;
    lights.light(
      `pillar${i % 2}`,
      x + side * (88 + row * 46),
      GROUND + 4,
      [wide, tall / 100],
      side * 0.06,
      1,
    );
  }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + time * 0.7;
    const [px, py] = [x + Math.cos(a) * 235, 205 + Math.sin(a) * 80];
    lights.glow(px, py - 8, 34 * k, 34 * k, '#a8f04a', 0.6);
    lights.light('gem', px, py, [k, k], Math.sin(time * 2 + i) * 0.4, 1);
  }
}

/** Water rises from the ground and closes every wound. */
function spring({ lights, x, k, time }: Show): void {
  for (const i of [3, 4, 2, 5, 1, 6, 0]) {
    const off = i - 3;
    const high = (3.05 - Math.abs(off) * 0.5) * ease(k * 1.3 - Math.abs(off) * 0.08);
    const swell = high * (1 + Math.sin(time * 5 + i * 1.4) * 0.07);
    const turn = off * 0.1 + Math.sin(time * 3 + i) * 0.04;
    const wide = (off < 0 ? -1 : 1) * 2.1;
    lights.glow(x + off * 42, GROUND, 74, 24, '#8fe0ff', 0.7 * k);
    lights.light('jet', x + off * 42, GROUND + 6, [wide, swell], turn, 1);
  }
  for (let i = 0; i < 12; i++) {
    const n = (time * 0.7 + scatter(i * 7)) % 1;
    const r = 0.55 * Math.sin(n * Math.PI) * k;
    lights.light('water', x + (scatter(i * 3) - 0.5) * 460, GROUND - n * 330, [r, r], 0, 1);
  }
}

/** An army behind it raises its spears, two at a time out of one light. */
function army({ lights, x, k, time, light: [, warm] }: Show): void {
  for (let i = 0; i < 12; i++) {
    const group = Math.floor(i / 2);
    const apart = (i % 2 ? 1 : -1) * 17 * ease(k * 2 - 0.6);
    const px = x + (group - 2.5) * 78 + apart;
    const up = 190 + (group % 3) * 34 + Math.sin(time * 5 + i) * 5;
    const grown = ease(k * 1.4 - (group % 4) * 0.09);
    const y = GROUND + 2;
    const high = (up * grown) / 208;
    const turn = (group - 2.5) * 0.02;
    const shown = clamp(grown * 3);
    lights.glow(px, y - 190 * high, 52, 60, warm, 0.8 * shown);
    lights.light('spear', px, y, [1.2, high], turn, shown);
    if (i % 3 !== 1) continue;
    lights.light(
      'flag',
      px + 3,
      y - 160,
      [1.25, 1.2 + Math.sin(time * 7 + i) * 0.1],
      turn,
      shown,
      warm,
    );
  }
}

/** All four elements circle around it with long tails, and leaves whirl up. */
function harvest({ lights, x, k, time, light: [, warm, deep] }: Show, rings: number): void {
  for (let i = 0; i < rings * 8; i++) {
    const n = (time * 0.7 + i / (rings * 8)) % 1;
    const a = i * 2.4 + n * 3;
    const size = 1.2 * Math.sin(n * Math.PI) ** 0.4;
    const [px, py] = [x + Math.cos(a) * (190 - n * 120), GROUND - n * 330];
    lights.light('leaf', px, py, [size, size], a * 2, k, i % 2 ? warm : deep);
  }
  FOUR.forEach((name, i) => {
    for (let lane = 0; lane < rings; lane++) {
      const a = time * 2.6 + (i / 4) * TAU + lane * 0.5;
      const r = (205 + (rings - 2) * 40 - lane * 45) * (1.25 - 0.35 * ease(k));
      const at = (b: number): Point => [x + Math.cos(b) * r, 250 + Math.sin(b) * r * 0.62];
      for (let n = 11; n >= 0; n--) {
        const size = (38 - n * 2.4) * k;
        const [hot, glow] = PALETTES[name].glow;
        lights.glow(...at(a - n * 0.085), size, size, n < 3 ? hot : glow, 0.9 - n * 0.055);
      }
      lights.light(name, ...at(a), [0.95 * k, 0.95 * k], name === 'air' ? -time * 6 : 0, 1);
    }
  });
}

/** Its call rolls over the land in waves, and lifts everyone up. */
function call({ lights, x, k, time, light: [hot, warm, deep] }: Show): void {
  for (let i = 0; i < 4; i++) {
    const n = (time * 0.8 + i / 4) % 1;
    const r = ((80 + 250 * n) * ease(k)) / 100;
    for (const turn of [Math.PI, Math.PI * 1.5])
      lights.light('arc', x, 235, [r, r], turn, Math.sin(n * Math.PI), i % 2 ? warm : deep);
  }
  for (let i = 0; i < 10; i++) {
    const n = (time * 0.6 + scatter(i * 3)) % 1;
    const size = 0.95 * Math.sin(n * Math.PI) * k;
    const [px, py] = [x + (i - 4.5) * 48, GROUND - 20 - n * 230];
    lights.glow(px, py, 40 * size, 40 * size, warm, 0.8);
    lights.light('chevron', px, py, [size, size], 0, 1, i % 2 ? hot : warm);
  }
}

/** The spirits of a whole herd charge past it. */
function herd({ lights, x, side, k, time }: Show): void {
  for (let i = 0; i < 12; i++) {
    const n = (time * 0.9 + scatter(i * 5)) % 1;
    const size = 0.75 + scatter(i) * 0.6;
    const px = x + side * (n * 560 - 300);
    const py = GROUND - 26 - (3 - Math.floor(i / 3)) * 50 - Math.abs(Math.sin(time * 9 + i)) * 20;
    const turn = side * Math.sin(time * 9 + i) * 0.1;
    lights.light('ram', px, py, [side * size, size], turn, Math.sin(n * Math.PI) * 1.4 * k);
  }
}

/** A golden ring closes around it, and what used to beat it breaks against that. */
function shield({ lights, x, k, time, element }: Show): void {
  const [hot, warm] = PALETTES[losesTo(element)].glow;
  const r = 212 * (1.5 - 0.5 * ease(k));
  for (const side of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const lift = (i - 2.5) * 0.3;
      const n = (time * 1.3 + i * 0.37) % 1;
      const turn = side > 0 ? lift : Math.PI - lift;
      const far = r + 12 + (1 - n) * 60;
      const [px, py] = [x + Math.cos(turn) * far, 240 + Math.sin(turn) * far];
      lights.light('ray', px, py, [0.7, 2], turn, k * Math.min(1, n * 3), warm);
      lights.light('ray', px, py, [0.5, 0.8], turn, k * Math.min(1, n * 3), hot);
      lights.glow(x + Math.cos(turn) * r, 240 + Math.sin(turn) * r, 34, 34, hot, k * n);
    }
  lights.glow(x, 240, r * 1.25, r * 1.25, GOLDEN[1], 0.5 * k);
  drawRing(lights, x, 240, r * 1.03, time * 0.5, k, [GOLDEN[2]]);
  drawRing(lights, x, 240, r * 0.98, time * 0.8, k * 0.7, [GOLDEN[0]]);
  drawRing(lights, x, 240, r, -time * 0.4, k, [GOLDEN[1]]);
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
export function drawPaintedPower(
  lights: Stamps,
  power: DeepReadonly<Power>,
  x: number,
  side: 1 | -1,
  k: number,
  time: number,
): void {
  if (k <= 0) return;
  const element = power.kind === 'wildCard' ? null : power.element;
  const light = element === null ? WILD : PALETTES[element].glow;
  lights.glow(x, 230, 280, 280, light[1], 0.6 * part(k, 0, 0.6));
  SHOWS[powerId(power)]({ lights, x, side, k, time, light, element: element ?? 'fire' });
}

/** The light that bursts out of a blow: rays in all directions, and a ring. `t` is in seconds. */
export function drawPaintedBlow(
  lights: Stamps,
  x: number,
  y: number,
  t: number,
  size: number,
): void {
  const fade = 1 - part(t, 0.12, 0.5);
  const colors = FOUR.map((name) => PALETTES[name].glow[1]);
  lights.glow(x, y, 420 * size, 420 * size, '#fff0c8', fade);
  for (let i = 0; i < 20 && fade > 0; i++) {
    const a = (i / 20) * TAU + scatter(i) * 0.24;
    const long = (size * (300 + ((i * 83) % 260)) * ease(t / 0.16)) / 200;
    const wide = size * (1 + scatter(i * 3)) * (0.3 + 0.7 * fade);
    lights.light('ray', x, y, [long, wide * 1.7], a, fade, colors[i % 4]);
    lights.light('ray', x, y, [long * 0.7, wide * 0.6], a, fade, '#fffdf0');
  }
  const k = part(t, 0.02, 0.6);
  if (k <= 0 || k >= 1) return;
  const r = size * (60 + 760 * ease(k));
  drawRing(lights, x, y, r, 0.5 + k, 1.3 * (1 - k), colors);
  drawRing(lights, x, y, r * 0.93, 1.6 - k, 0.9 * (1 - k), ['#fffaf0', ...colors.slice(1)]);
}
