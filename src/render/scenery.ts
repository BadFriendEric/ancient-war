import type { GameObjects } from 'phaser';
import type { Point } from './map';
import { COLORS } from './style';

type Graphics = GameObjects.Graphics;

const INK = COLORS.shade;
const WOOD = 0x4a3626;

/** A filled rectangle with an outline. */
function block(g: Graphics, x: number, y: number, w: number, h: number, color: number): void {
  g.fillStyle(color).fillRect(x, y, w, h).lineStyle(2, INK).strokeRect(x, y, w, h);
}

function shadow(g: Graphics, { x, y }: Point, width: number): void {
  g.fillStyle(0x000000, 0.22).fillEllipse(x, y, width, width / 4);
}

/** Draws a line through points. */
export function strokeLine(
  g: Graphics,
  points: readonly Point[],
  width: number,
  color: number,
  alpha = 1,
): void {
  g.lineStyle(width, color, alpha).beginPath();
  points.forEach(({ x, y }, i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
  g.strokePath();
}

export function drawCastle(g: Graphics, { x, y }: Point, color: number): void {
  shadow(g, { x, y: y + 52 }, 168);
  block(g, x - 40, y - 36, 80, 86, 0xa9afbd);
  for (let i = 0; i < 5; i++) block(g, x - 36 + i * 16, y - 46, 10, 11, 0xa9afbd);
  for (const left of [x - 66, x + 36]) {
    block(g, left, y - 56, 30, 108, 0x8d93a3);
    g.fillStyle(color).fillTriangle(left - 6, y - 56, left + 15, y - 88, left + 36, y - 56);
    g.strokeTriangle(left - 6, y - 56, left + 15, y - 88, left + 36, y - 56);
  }
  g.fillStyle(WOOD).fillRoundedRect(x - 18, y + 12, 36, 38, { tl: 18, tr: 18, bl: 0, br: 0 });
}

export function drawHut(g: Graphics, { x, y }: Point, roof: number): void {
  shadow(g, { x, y: y + 34 }, 124);
  block(g, x - 40, y - 12, 80, 46, 0xc9b48c);
  g.fillStyle(roof).fillTriangle(x - 52, y - 12, x, y - 54, x + 52, y - 12);
  g.strokeTriangle(x - 52, y - 12, x, y - 54, x + 52, y - 12);
}

export function drawShrine(g: Graphics, { x, y }: Point): void {
  shadow(g, { x, y: y + 34 }, 116);
  block(g, x - 40, y + 18, 80, 16, 0x8f86a8);
  block(g, x - 8, y - 12, 16, 30, 0x8f86a8);
}

export function drawEmptyPlot(g: Graphics, { x, y }: Point): void {
  g.fillStyle(0x5b4a31).fillEllipse(x, y + 14, 112, 48);
  g.lineStyle(3, 0x8a744f).strokeEllipse(x, y + 14, 112, 48);
}

export function drawFarm(g: Graphics, { x, y }: Point): void {
  [0xe2bd5c, 0xc99b3c, 0xe2bd5c, 0xc99b3c].forEach((color, i) => {
    g.fillStyle(color).fillRoundedRect(x - 56, y - 44 + i * 18, 112, 11, 4);
  });
}

export function drawMine(g: Graphics, { x, y }: Point): void {
  const outline = [
    { x: x - 60, y: y + 34 },
    { x: x - 22, y: y - 48 },
    { x: x + 10, y: y - 16 },
    { x: x + 28, y: y - 36 },
    { x: x + 60, y: y + 34 },
  ];
  g.fillStyle(0x6d7686).beginPath();
  outline.forEach((point, i) =>
    i === 0 ? g.moveTo(point.x, point.y) : g.lineTo(point.x, point.y),
  );
  g.closePath().fillPath();
  g.fillStyle(0x1d1f26).fillRoundedRect(x - 20, y - 2, 36, 36, { tl: 18, tr: 18, bl: 0, br: 0 });
}

/** People at work. Shows up to eight. */
export function drawWorkers(g: Graphics, { x, y }: Point, count: number, color: number): void {
  for (let i = 0; i < Math.min(count, 8); i++) {
    const [left, top] = [x - 53 + i * 14, y + 34 + (i % 2) * 6];
    g.fillStyle(color).fillRect(left - 4, top, 9, 11);
    g.fillStyle(0xf0d2ad).fillCircle(left, top - 4, 5);
  }
}

export function drawTree(g: Graphics, { x, y }: Point, color: number): void {
  g.fillStyle(WOOD).fillRect(x - 3, y, 6, 12);
  g.fillStyle(color).fillTriangle(x - 16, y + 4, x, y - 32, x + 16, y + 4);
}

/** Standing planks across the road, drawn at the middle of the bridge. */
export function drawBridge(g: Graphics, { x, y }: Point, angle: number): void {
  g.save().translateCanvas(x, y).rotateCanvas(angle);
  for (let i = 0; i < 7; i++) {
    g.fillStyle(i % 2 === 0 ? 0x977650 : 0xa5835a).fillRect(-42 + i * 12, -47, 11, 94);
  }
  g.fillStyle(0x6b4d30).fillRect(-46, -53, 92, 9).fillRect(-46, 44, 92, 9);
  g.restore();
}
