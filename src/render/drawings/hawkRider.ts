// Hawk Riders: only a stand-in until their own art. A hawk carries a Wind Slinger, drawn in whichever style the
// game uses, and their lodge is a Wind Slinger's with a hawk on its roof.
import { blob, clamp, disc, Pen, type Point, poly, tube } from './draw';
import { PALETTES } from './drawFigure';
import { STRIKE } from './poses';

const TAU = Math.PI * 2;
const lit = { glow: true };
const bright = { bright: true };
const FEATHERS = { light: '#e9c48c', main: '#a8683a', dark: '#6b3d2a', tip: '#3d2530' };
const BEAK = '#ffc13d';

type G = CanvasRenderingContext2D;

/** From its shoulder to its tip. `beat` runs from -1, all the way down, to 1. */
function wing(pen: Pen, [x, y]: Point, beat: number, near: boolean): void {
  const main = near ? FEATHERS.main : FEATHERS.dark;
  const [tipX, tipY] = near ? [-112, -18 - beat * 66] : [-52, -74 - beat * 58];
  const at = (k: number, drop: number): Point => [x + tipX * k, y + tipY * k + drop];
  // Long feathers first, then the arm of the wing over them.
  for (let i = 0; i < 6; i++) {
    const k = 0.35 + i * 0.13;
    const [from, to] = [at(k * 0.8, 4), at(k, 62 - i * 9)];
    pen.fill(tube([from, to], [20, 7]), i % 2 === 0 ? FEATHERS.tip : FEATHERS.dark);
  }
  pen.fill(blob([at(0, -16), at(0.5, -20), at(1, 0), at(0.72, 24), at(0.3, 34), at(0, 20)], 7), main, bright);
  pen.fill(tube([at(0.06, -6), at(0.5, -9), at(0.92, 1)], [9, 8, 3]), PALETTES.air.main, bright);
}

function head(pen: Pen, [x, y]: Point): void {
  pen.fill(blob([[x - 30, y + 20], [x - 22, y - 20], [x + 6, y - 30], [x + 28, y - 12], [x + 24, y + 14], [x - 2, y + 28]], 7), FEATHERS.light, bright);
  pen.fill(poly([[x + 20, y - 16], [x + 54, y + 2], [x + 44, y + 20], [x + 36, y + 8], [x + 20, y + 10]]), BEAK, bright);
  pen.fill(tube([[x - 20, y - 20], [x - 46, y - 40]], [12, 2]), FEATHERS.tip);
  pen.fill(disc(x + 9, y - 7, 7), '#2a1626', lit);
  pen.fill(disc(x + 11, y - 9, 3.4), PALETTES.fire.glow[1], lit);
}

/** It never touches the ground. `attack` is the share of an attack, or null. Repeats every second. */
export function drawHawkRider(g: G, attack: number | null, time: number, rider: () => void): void {
  const pen = new Pen(g);
  const beat = Math.sin(time * TAU);
  // Draws back, then strikes with its claws and beak.
  const back = attack === null ? 0 : clamp(attack / STRIKE) * clamp((STRIKE - attack) / 0.1);
  const hit = attack === null ? 0 : attack < STRIKE ? clamp((attack - STRIKE + 0.1) / 0.1) : clamp((1 - attack) / (1 - STRIKE));
  const middle: Point = [-22 * back + 34 * hit, -beat * 6 - 24 * back + 14 * hit];
  pen.at(middle, 0.2 * hit - 0.18 * back, () => {
    wing(pen, [4, -104], beat, false);
    for (const y of [-52, -66, -80]) pen.fill(tube([[-56, -72], [-118, y + 6]], [17, 9]), y === -66 ? FEATHERS.main : FEATHERS.tip);
    pen.at([-10, -66], 0, rider, 0.72);
    pen.fill(blob([[-76, -74], [-34, -102], [24, -106], [62, -112], [66, -76], [30, -46], [-28, -44]], 7), FEATHERS.main, bright);
    pen.fill(blob([[-20, -56], [22, -62], [56, -84], [50, -62], [24, -46]], 7), FEATHERS.light, bright);
    for (const x of [2, 24]) {
      pen.fill(tube([[x, -50], [x + 12 + 26 * hit, -24 + 4 * hit]], [11, 7]), FEATHERS.light);
      for (const reach of [6, 16]) pen.stroke([[x + 12 + 26 * hit, -24 + 4 * hit], [x + 14 + reach + 26 * hit, -12 + 4 * hit]], BEAK, 5);
    }
    head(pen, [72, -116]);
    wing(pen, [6, -84], beat, true);
  });
}

/** The lodge itself comes from the style, and this goes on top of it. */
export function drawPerch(g: G, time: number): void {
  const pen = new Pen(g);
  pen.fill(tube([[0, -176], [0, -214]], [9, 9]), '#8f5a34');
  pen.fill(tube([[-92, -214], [30, -214]], [9, 9]), '#8f5a34', bright);
  pen.at([-46, -192 + Math.sin(time * Math.PI) * 2], 0, () => {
    pen.fill(tube([[-32, -52], [-78, -18]], [20, 8]), FEATHERS.tip);
    pen.fill(blob([[-48, -44], [-16, -96], [26, -104], [36, -64], [14, -24], [-22, -24]], 7), FEATHERS.main, bright);
    pen.fill(blob([[-52, -30], [-28, -84], [6, -76], [-6, -38]], 7), FEATHERS.dark, bright);
    for (const x of [-4, 14]) pen.fill(tube([[x, -28], [x, -18]], [7, 6]), BEAK);
    head(pen, [28, -112]);
  }, 1);
}
