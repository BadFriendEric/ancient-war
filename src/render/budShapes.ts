import type { GameObjects } from 'phaser';
import type { Point } from './map';
import { COLORS } from './style';

// Simple shapes for what the buds of the Spirit Tree do. They stand in until there is real art.

type Graphics = GameObjects.Graphics;
const TAU = Math.PI * 2;

/** The same "random" number from 0 to 1 every time. */
export const luck = (i: number): number => Math.abs(Math.sin(i * 127.1 + 3.7) * 43758.5453) % 1;

const FLAMES = [
  [1, 0xd83a12, 0.75],
  [0.72, 0xff8a24, 0.9],
  [0.42, 0xffe27a, 1],
] as const;

/** Tongues of fire around someone. `heat` runs from 0 to 1. */
export function drawFlames(
  g: Graphics,
  { x, y }: Point,
  heat: number,
  time: number,
  wide: number,
): void {
  g.fillStyle(0xff5a1f, 0.2 + 0.35 * heat);
  g.fillEllipse(x, y, (64 + 44 * heat) * wide, (24 + 16 * heat) * wide);
  const count = 3 + Math.round(3 * heat);
  for (const [size, color, alpha] of FLAMES) {
    g.fillStyle(color, alpha);
    for (let i = 0; i < count; i++) {
      const side = i / (count - 1) - 0.5;
      const flicker = 0.78 + 0.22 * Math.sin(time * 9 + i * 2.1);
      // The highest in the middle, so that it looks like one fire.
      const high = (34 + 74 * heat) * (1.15 - Math.abs(side) * 0.8) * flicker * size;
      const r = (9 + 7 * heat) * size;
      const foot = x + side * (46 + 18 * heat) * wide;
      const sway = Math.sin(time * 6 + i * 1.7) * 7;
      g.fillCircle(foot, y - r, r);
      g.fillTriangle(foot - r, y - r, foot + r, y - r, foot + sway, y - r - high);
    }
  }
}

/** Sparks that rise in front of someone. */
export function drawEmbers(g: Graphics, { x, y }: Point, heat: number, time: number): void {
  const count = 2 + Math.round(4 * heat);
  for (let i = 0; i < count; i++) {
    const rise = (time * (0.7 + luck(i) * 0.5) + luck(i + 7)) % 1;
    const at = x + (luck(i + 3) - 0.5) * 56 + Math.sin(rise * 7 + i) * 6;
    g.fillStyle(i % 2 === 0 ? 0xffe27a : 0xff8a24, 1 - rise);
    g.fillCircle(at, y - 20 - rise * (60 + 50 * heat), 3.5 * (1 - rise * 0.5));
  }
}

/** Wind that drags behind someone who runs to the right, or to the left with `facing` -1. */
export function drawWind(
  g: Graphics,
  { x, y }: Point,
  facing: number,
  time: number,
  moves: boolean,
): void {
  for (let i = 0; i < 4; i++) {
    const flow = moves ? (time * 2.6 + luck(i)) % 1 : 0.5;
    const from = x - facing * (16 + flow * 34);
    const to = from - facing * (34 + luck(i + 5) * 34);
    const top = y - 10 - i * 15;
    const alpha = Math.sin(flow * Math.PI);
    g.lineStyle(9, 0x58b9a8, 0.5 * alpha).lineBetween(from, top, to, top + 2);
    g.lineStyle(4, 0xffffff, alpha).lineBetween(from, top, to, top + 2);
    // Its end curls up and forward.
    const curl = facing * (Math.PI / 2);
    const middle = { x: to, y: top - 7 };
    strokeArc(g, middle, 9 * facing, 9, curl * facing, curl * facing + Math.PI * 1.25);
  }
}

/** Water that turns around the feet of someone who rests. */
export function drawWhirl(g: Graphics, { x, y }: Point, time: number, wide: number): void {
  g.fillStyle(COLORS.water, 0.3).fillEllipse(x, y, 68 * wide, 27 * wide);
  for (const [i, color] of [0x2f8fd0, 0xbfeaff].entries()) {
    g.lineStyle(5 - i, color, 0.95);
    for (let part = 0; part < 2; part++) {
      const from = time * 2.4 + part * Math.PI + i * 0.9;
      strokeArc(g, { x, y }, 34 * wide, 13 * wide, from, from + 2);
    }
  }
}

export function strokeArc(
  g: Graphics,
  { x, y }: Point,
  wide: number,
  high: number,
  from: number,
  to: number,
): void {
  g.beginPath();
  for (let i = 0; i <= 12; i++) {
    const angle = from + ((to - from) * i) / 12;
    const at = { x: x + Math.cos(angle) * wide, y: y + Math.sin(angle) * high };
    if (i === 0) g.moveTo(at.x, at.y);
    else g.lineTo(at.x, at.y);
  }
  g.strokePath();
}

/** Mossy stones that circle around someone. `hit` runs from 1 to 0 after a blow. */
export function drawStones(
  behind: Graphics,
  front: Graphics,
  { x, y }: Point,
  time: number,
  hit: number,
  wide: number,
): void {
  for (let i = 0; i < 3; i++) {
    const angle = time * 1.3 + (i / 3) * TAU;
    const g = Math.sin(angle) > 0 ? front : behind;
    const far = 1 + hit * 0.5;
    const at = {
      x: x + Math.cos(angle) * 31 * wide * far,
      y: y - 30 * wide + Math.sin(angle) * 11 * wide * far,
    };
    drawStone(g, at, (9 + 4 * hit) * wide, angle);
  }
}

export function drawStone(g: Graphics, { x, y }: Point, size: number, turn: number): void {
  const corner = (i: number, r: number): [number, number] => {
    const angle = turn * 0.4 + (i / 5) * TAU;
    return [x + Math.cos(angle) * r, y + Math.sin(angle) * r * 0.85];
  };
  const shape = (r: number, color: number) => {
    g.fillStyle(color, 1);
    for (let i = 0; i < 5; i++) g.fillTriangle(x, y, ...corner(i, r), ...corner(i + 1, r));
  };
  shape(size + 3, COLORS.shade);
  shape(size, 0x8a8672);
  g.fillStyle(COLORS.earth, 1).fillEllipse(x, y - size * 0.42, size * 1.25, size * 0.7);
}

/** A root that grows along points and ends in a hand. */
export function drawArm(g: Graphics, points: readonly Point[], time: number): void {
  const last = points.length - 1;
  const [tip, before] = [points[last], points[last - 1]];
  if (tip === undefined || before === undefined) return;
  for (const [more, color] of [
    [5, COLORS.shade],
    [0, 0x7a5a36],
    [-7, 0xa9814e],
  ] as const) {
    points.forEach((to, i) => {
      const from = points[i - 1];
      if (from === undefined) return;
      const width = 15 - 6 * (i / last) + more;
      if (width <= 0) return;
      g.lineStyle(width, color, 1).lineBetween(from.x, from.y, to.x, to.y);
      g.fillStyle(color, 1).fillCircle(to.x, to.y, width / 2);
    });
  }
  const turn = Math.atan2(tip.y - before.y, tip.x - before.x);
  const grips = Math.sin(time * 2) * 0.12;
  for (const [width, color] of [
    [10, COLORS.shade],
    [6, 0xa9814e],
  ] as const) {
    for (const finger of [-0.85, 0, 0.85]) {
      const angle = turn + finger * (1 + grips);
      const knuckle = { x: tip.x + Math.cos(angle) * 15, y: tip.y + Math.sin(angle) * 15 };
      const bent = angle - finger * 0.9;
      g.lineStyle(width, color, 1).lineBetween(tip.x, tip.y, knuckle.x, knuckle.y);
      g.lineBetween(
        knuckle.x,
        knuckle.y,
        knuckle.x + Math.cos(bent) * 13,
        knuckle.y + Math.sin(bent) * 13,
      );
    }
  }
  points.forEach(({ x, y }, i) => {
    if (i % 4 !== 2) return;
    g.fillStyle(COLORS.earth, 1).fillEllipse(x, y - 7, 13, 8);
  });
}

/** An eagle from above, which flies in the direction of `turn`. */
export function drawEagle(
  g: Graphics,
  { x, y }: Point,
  size: number,
  turn: number,
  flap: number,
): void {
  const place = (along: number, across: number): [number, number] => {
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    return [x + (along * cos - across * sin) * size, y + (along * sin + across * cos) * size];
  };
  const bird = (grow: number, back: number, wing: number, head: number) => {
    const span = 62 * (0.72 + 0.28 * flap);
    for (const side of [-1, 1]) {
      g.fillStyle(wing, 1);
      g.fillTriangle(
        ...place(13 + grow, 0),
        ...place(-13 - grow, 0),
        ...place(7, side * (span * 0.6 + grow)),
      );
      g.fillTriangle(
        ...place(14 + grow, side * span * 0.35),
        ...place(-11 - grow, side * span * 0.42),
        ...place(-16 - grow, side * (span + grow * 2)),
      );
    }
    g.fillStyle(back, 1);
    g.fillTriangle(...place(18 + grow, -6 - grow), ...place(18 + grow, 6 + grow), ...place(-24, 0));
    g.fillTriangle(
      ...place(-10, 0),
      ...place(-33 - grow, -12 - grow),
      ...place(-33 - grow, 12 + grow),
    );
    g.fillStyle(head, 1).fillCircle(...place(22, 0), (8 + grow) * size);
  };
  bird(3.5, COLORS.shade, COLORS.shade, COLORS.shade);
  bird(0, 0x6a4a2c, 0x8a6238, 0xfff6e0);
  g.fillStyle(COLORS.highlight, 1).fillTriangle(...place(36, 0), ...place(28, -4), ...place(28, 4));
}

/** A glowing ember with a tail, as far along its way from `from` to `to` as `share` says. */
export function drawEmberFlight(g: Graphics, from: Point, to: Point, share: number): void {
  const high = 90 + Math.hypot(to.x - from.x, to.y - from.y) * 0.16;
  for (let i = 9; i >= 0; i--) {
    const t = Math.max(0, share - i * 0.022);
    const at = {
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t - 4 * high * t * (1 - t),
    };
    const size = 15 - i * 1.2;
    g.fillStyle(0xd83a12, 0.5 - i * 0.045).fillCircle(at.x, at.y, size + 7);
    g.fillStyle(i < 3 ? 0xffe27a : 0xff8a24, 1 - i * 0.09).fillCircle(at.x, at.y, size * 0.7);
  }
}
