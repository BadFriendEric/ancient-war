import type { GameObjects } from 'phaser';
import type { Point } from './map';
import { COLORS } from './style';

// Simple shapes for what the buds of the Spirit Tree do. They stand in until there is real art.

type Graphics = GameObjects.Graphics;
const TAU = Math.PI * 2;

/** The same "random" number from 0 to 1 every time. */
export const luck = (i: number): number => Math.abs(Math.sin(i * 127.1 + 3.7) * 43758.5453) % 1;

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
