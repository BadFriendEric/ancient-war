// Fire that is left behind in the air. A flame is where its torch has been a moment ago, carried up by its own heat. So it
// stands up straight when the torch is still, and becomes a long ribbon when it is swung.
import { clamp, lerp } from '../draw';
import { FIRE } from './kit';
import { ease } from './motion';
import { brushed, css, curve, type G, halo, luck, nth, oval, type Point, ribbon, TAU } from './paint';
import type { Air, Trail } from './record';

/** From the outside in: colour, width and how long it lives. */
const FLAME = [[css('#0d0610', 0.9), 1.16, 1.12], [FIRE.dark, 0.92, 1], [FIRE.main, 0.66, 0.84], [FIRE.light, 0.4, 0.62], [FIRE.white, 0.2, 0.42]] as const;
const SMEAR = [[css('#0d0610', 0.9), 1], ['#c21a1c', 0.74], ['#ff6a1c', 0.46], ['#fff0b8', 0.17]] as const;
const [SPARK, CORE] = ['#ff4a14', '#ffd98a'];

/** Where something is that left the flame `age` seconds ago. */
function drift({ tick, wave, ground }: Air, { past, size }: Trail, age: number, seed: number, loose = 1): Point {
  const k = Math.min(age / tick, past.length - 1);
  const p = nth(past, Math.floor(k)).tip;
  const q = nth(past, Math.floor(k) + 1).tip;
  const sway = (wave(2.5, seed - age * 19) + 0.5 * wave(4, seed * 2.3 - age * 31)) * age * 34 * size * loose;
  const heat = size * (140 * age + 210 * age * age);
  return [lerp(p[0], q[0], k % 1) + sway - ground * age * 0.75 - age * 26, lerp(p[1], q[1], k % 1) - heat + Math.abs(sway) * 0.15];
}

const speedOf = ({ past }: Trail, tick: number): number => { const [a, b] = [nth(past, 0).tip, nth(past, 3).tip]; return Math.hypot(a[0] - b[0], a[1] - b[1]) / tick / 3; };

/** Several tongues that share a root. */
function tongues(g: G, now: Air, trail: Trail): void {
  const { size, seed } = trail;
  // A fast flame draws itself together, so that it has a round head.
  const tight = 1 / (1 + (speedOf(trail, now.tick) / 520) ** 2);
  const list = Array.from({ length: 5 }, (_, i) => {
    const s = seed + i * 2.4;
    return { s, off: (i - 2) * 4.2 * size * tight, wide: (18 - Math.abs(i - 2) * 2.6) * size, life: (0.3 - Math.abs(i - 2) * 0.055) * (0.86 + 0.16 * now.wave(3, s * 3) + 0.1 * now.wave(4.5, s)) };
  });
  for (const [color, wide, long] of FLAME) {
    g.fillStyle = color;
    for (const one of list) {
      const line = Array.from({ length: 10 }, (_, i): Point => { const [x, y] = drift(now, trail, (one.life * long * i) / 9, one.s); return [x + one.off * (1 - i / 12), y + 2 * size]; });
      const r = one.wide * wide * 0.34;
      g.fill(oval(nth(line, 0)[0], nth(line, 0)[1] - r * 0.15, r, r * 0.8).path);
      g.fill(ribbon(line, line.map((_, i) => one.wide * wide * Math.sin(Math.PI * (0.24 + 0.76 * (i / 9)) ** 0.95) + 0.1), 4).path);
    }
  }
}

/** Pieces that come loose, and glowing ash. */
function embers(g: G, now: Air, trail: Trail): void {
  const { size, seed } = trail;
  for (let i = 0; i < 4; i++) {
    const [t, n] = now.cycle(1.5, i / 4);
    const found = [0, 0.03, 0.065].map((d): Point => { const [x, y] = drift(now, trail, 0.16 + t * 0.2 + d, seed + i * 2 + n); return [x + (luck(n * 3 + i) - 0.5) * 14 * size, y]; });
    const [from, to] = [nth(found, 0), nth(found, 2)];
    // Never longer than a flake, however fast the torch went by.
    const k = Math.min(1, 15 / (Math.hypot(to[0] - from[0], to[1] - from[1]) || 1));
    const line = found.map(([x, y]): Point => [lerp(from[0], x, k), lerp(from[1], y, k)]);
    brushed(g, line, css(SPARK, (1 - t) * 0.95), 8 * size * (1 - t), 0.7);
    brushed(g, line, css(CORE, 1 - t), 3.6 * size * (1 - t), 0.7);
  }
  for (let i = 0; i < 9; i++) {
    const [t, n] = now.cycle(1.15, i / 9);
    const [x, y] = drift(now, trail, 0.06 + t * 0.34, seed + i + n, 1.5);
    const r = (1 + luck(i * 3 + n) * 1.6) * (1 - t * 0.7);
    g.fillStyle = css(CORE, 1 - t * t); g.fill(oval(x + (luck(n * 5 + i) - 0.5) * 34 * t, y, r).path);
  }
}

/** The path of a weapon that moves fast: a crescent, sharp where the weapon is now. */
export function smear(g: G, trail: Trail, tick: number, colors: readonly (readonly [string, number])[] = SMEAR): void {
  const fast = clamp((speedOf(trail, tick) - 750) / 1600);
  if (fast <= 0.02) return;
  const n = Math.round((4 + 11 * fast) / 120 / tick);
  for (const [color, deep] of colors) {
    const outer: Point[] = []; const back: Point[] = [];
    for (let i = 0; i <= n; i++) {
      const { tip, root } = nth(trail.past, i);
      const k = deep * fast * (1 - (i / n) ** 1.6);
      outer.push(tip); back.push([lerp(tip[0], root[0], k), lerp(tip[1], root[1], k)]);
    }
    g.fillStyle = color;
    g.beginPath();
    // Fast blows leave few points, so they are joined by curves.
    for (const [x, y] of curve(outer, 3).concat(curve(back.reverse(), 3))) g.lineTo(x, y);
    g.closePath(); g.fill();
  }
}

export function burning(g: G, now: Air, trail: Trail): void {
  const [x, y] = nth(trail.past, 0).tip;
  halo(g, x, y - 12 * trail.size, 60 * trail.size, FIRE.glow, 0.45);
  smear(g, trail, now.tick);
  tongues(g, now, trail);
  embers(g, now, trail);
}

/** Where the blow lands, fire bursts out in front. `p` runs from 0 to 1. */
export function burst(g: G, [x, y]: Point, p: number, size: number): void {
  const out = ease(p * 3.2);
  const fade = 1 - ease((p - 0.18) / 0.82);
  halo(g, x, y, (60 * fade + 10) * size, SPARK, 0.7 * fade);
  if (fade > 0.25) for (const [color, wide, long] of FLAME) for (let i = 0; i < 13; i++) {
    const a = -1.75 + (i / 12) * 2.6 + (luck(i * 3) - 0.5) * 0.3;
    const far = (34 + luck(i * 7) * 46) * size * long;
    const [near, tip] = [far * (0.1 + p * 0.95) * out, far * (0.35 + p * 0.75) * out + 8];
    const at = (r: number, bend: number): Point => [x + Math.cos(a) * r - bend * 10, y + Math.sin(a) * r * 0.9 - p * p * 34 * (r / 60) - bend * 9];
    brushed(g, [at(near, 0), at((near + tip) / 2, p * 0.5), at(Math.max(tip, near + 4), p * 1.5)], color, 15 * size * wide * ((fade - 0.25) / 0.75) * out + 0.2, 0.8);
  }
  for (let i = 0; i < 24; i++) {
    const a = -2 + luck(i * 11) * 2.9;
    const far = (30 + luck(i * 5) * 92) * size * (out * 0.55 + p * 0.6);
    const r = (1 + luck(i * 9) * 2) * (1 - p);
    g.fillStyle = css(CORE, fade); g.fill(oval(x + Math.cos(a) * far, y + Math.sin(a) * far + p * p * 42, r * 1.5, r, a).path);
  }
}

/** A ring of fire that turns by `turns` sixths in a movement. Its tongues are the same after each sixth. */
export function wheel(g: G, [x, y]: Point, r: number, now: Pick<Air, 'wave'> & { phase: number }, turns: number, thick = 1): void {
  halo(g, x, y, r * 1.9, '#ff5a14', 0.55 * thick);
  const turn = (now.phase * TAU * turns) / 6;
  const many = 24;
  for (const [n, [color, wide, long]] of ([['#4a0a16', 1.25, 1.06], ['#b3161c', 1, 1], ['#ff5a14', 0.76, 0.84], ['#ffb43c', 0.44, 0.62], ['#fff3c4', 0.18, 0.4]] as const).entries()) {
    g.strokeStyle = color; g.lineWidth = 25 * wide * thick; g.stroke(oval(x, y, r).path);
    g.fillStyle = color;
    for (let i = 0; i < many; i++) {
      const kind = i % 4;
      const a = (i / many) * TAU + turn;
      const far = ([58, 30, 42, 24][kind] ?? 30) * long * thick * (1 + 0.14 * now.wave(1, kind * 2));
      const line = Array.from({ length: 7 }, (_, s): Point => { const q = s / 6; const at = a - q * q * 0.42; const d = r + (5 + q * far) * thick; return [x + Math.cos(at) * d, y + Math.sin(at) * d]; });
      g.fill(ribbon(line, line.map((_, s) => 19 * wide * thick * (1 - s / 6) ** 0.8 + 0.1), 3).path);
    }
    if (n === 2) for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU + turn; brushed(g, Array.from({ length: 6 }, (_, s): Point => { const d = r + ((i % 3) * 5 - 5) * thick; return [x + Math.cos(a + s * 0.07) * d, y + Math.sin(a + s * 0.07) * d]; }), i % 2 === 0 ? '#ffd070' : '#8c1220', 4 * thick, 0.9); }
  }
}

/** Cloth or hair that burns: tongues that leave these places in their direction, and bend upwards. */
export function licks(g: G, places: readonly (readonly [root: Point, turn: number, long: number, wide: number])[], now: Pick<Air, 'wave'>): void {
  for (const [i, [color, wide, long]] of FLAME.entries()) { g.fillStyle = color; for (const [n, [[x, y], turn, far, broad]] of places.entries()) {
    const full = far * long * (1 + 0.16 * now.wave(2, n * 1.9));
    const line = Array.from({ length: 8 }, (_, s): Point => { const q = s / 7; const side = now.wave(2, n * 2.3 - q * 4) * q * far * 0.13; return [x + Math.cos(turn) * full * q - Math.sin(turn) * side, y + Math.sin(turn) * full * q + Math.cos(turn) * side - q * q * full * 0.42]; });
    g.fill(ribbon(line, line.map((_, s) => broad * wide * Math.sin(Math.PI * (0.3 + 0.7 * (s / 7)) ** 0.95) + 0.1), 3).path);
    if (i > 0) g.fill(oval(x, y, broad * wide * 0.36).path);
  } }
}
