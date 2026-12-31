// Where an element wakes up: in the altar beside the champion's house, and under the feet of units
// with a Devotion.
import type { ElementType } from '../../sim';
import { blob, disc, Pen, poly } from './draw';
import { PALETTES, ROCK } from './drawFigure';
import { drawIcon } from './icons';
import { at, bloom, pic, ringAt, shine, TAU } from './pieces';

type Canvas = CanvasRenderingContext2D;
const lit = { glow: true };

/** A bowl of stone. `phase` runs from 0 to 1 and then repeats. Cold and empty without an element. */
export function drawAltar(g: Canvas, element: ElementType | null, phase: number): void {
  const pen = new Pen(g);
  pen.fill(disc(0, 6, 62, 14), '#1a1626', lit);
  pen.fill(poly([[-30, 6], [-18, -48], [18, -48], [30, 6]]), ROCK);
  pen.fill(blob([[-58, -78], [58, -78], [40, -42], [-40, -42]], 7), ROCK);
  if (element === null) {
    pen.fill(disc(0, -78, 56, 13), '#2b2838', lit);
    return;
  }
  const { glow } = PALETTES[element];
  pen.fill(disc(0, -78, 56, 13), glow[2], lit);
  shine(g, 0, -110, 130, glow[1], 0.8);
  if (element === 'fire') pen.flame([0, -72], 92, 118, phase * 2, glow, 0);
  else if (element === 'earth') {
    // Stones grow out of it, and a great gem floats above them.
    [[-32, 0.6, -0.3], [32, 0.6, 0.3], [0, 0.7, 0]].forEach(([x = 0, size, turn], i) => { pic(g, `rock${i}`, x, -72, size, turn); });
    at(g, 0, -150 + Math.sin(phase * TAU) * 6, 3, () => { drawIcon(g, element); });
  } else for (const late of [0, 0.5]) bloom(g, element, 0, -76, 1.25, 0.2 + ((phase + late) % 1) * 0.55);
  at(g, 0, -22, 1.25, () => { drawIcon(g, element); });
}

/** Under a unit whose feet are at 0,0. One golden ring for each Devotion to its element. */
export function drawSacredGround(g: Canvas, element: ElementType, devotions: number, phase: number): void {
  const [, warm, deep] = PALETTES[element].glow;
  for (let i = 0; i < devotions; i++) {
    ringAt(g, 0, 2, 74 + i * 20, '#7a4c12', 9, 1, 0.3);
    ringAt(g, 0, 2, 74 + i * 20, '#ffe08a', 5, 1, 0.3);
  }
  shine(g, 0, 0, 120, warm, 0.6, 0.5);
  new Pen(g).fill(disc(0, 2, 66, 19), deep, lit);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.4;
    bloom(g, element, Math.cos(a) * 66, 4 + Math.sin(a) * 18, 0.72, (phase + i * 0.2) % 1);
  }
}
