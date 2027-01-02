// The signs of the elements and of the building menu's tabs, in ink. They keep the outlines of the usual ones, because
// everyone has learnt those: a flame, a drop, a stone and a curl of wind. They have to be clear at 28 pixels.
import type { ElementType } from '../../../sim';
import { bone, fang, GOLD, LAMPS } from './home';
import { ink, M, part } from './kit';
import { onStage } from './stage';
import { arc, layered, TONES, type Tones } from './tones';
import { at, blendOf, brushed, type Corner, css, form, type G, halo, inside, oval, type Point, ribbon, type Shape, stroke, TAU } from './paint';

const LINE = '#05060f';
const SIDES = [-1, 1] as const;

function outlined(g: G, shape: Shape, width = 4.4): void {
  g.lineJoin = g.lineCap = 'round'; g.lineWidth = width; g.strokeStyle = LINE; g.stroke(shape.path);
}

function flame(g: G): void {
  const body = form([[-6, 12], [-11, 5], [-9, -3, true], [-5.4, 0], [-4, -8], [1, -15, true], [2.4, -7], [6, -4.5], [8.6, -9, true], [10.6, 2], [7, 11.6], [0, 13.6]]);
  outlined(g, body);
  g.fillStyle = blendOf(g, [0, -15, 0, 13], ['#ff9a2a', '#ff5a14', '#d8261a', '#8f1426']); g.fill(body.path);
  inside(g, body, () => { brushed(g, [[-10, 8], [-7.6, 2], [-8.6, -3]], '#ffb04a', 2.2); brushed(g, [[0, -3], [1.6, -9], [0.8, -15]], '#ffd98a', 2.6); brushed(g, [[8, 6], [9.4, -1], [8.4, -8]], '#ffae4a', 2.2); });
  const heart = form([[-4.6, 11], [-5.6, 5], [-2, 1], [-0.4, -4, true], [2.4, 1.6], [5.8, 4, true], [4.8, 11], [0, 13]]);
  g.fillStyle = blendOf(g, [0, -4, 0, 13], ['#ffb02c', '#ffd25e', '#fff6c8']); g.fill(heart.path);
  g.fillStyle = '#fffdf0'; g.fill(oval(0.2, 9, 2.5, 3.2).path);
}
function drop(g: G): void {
  const body = form([[0, -15, true], [5, -5], [10.4, 4], [6.6, 11.6], [0, 13.6], [-6.6, 11.6], [-10.4, 4], [-5, -5]]);
  outlined(g, body);
  g.fillStyle = blendOf(g, [7, -12, -6, 13], ['#a8ecff', '#45b2ff', '#1f72d8', '#123f9a']); g.fill(body.path);
  inside(g, body, () => {
    brushed(g, [[8, 1], [7.4, 8], [1, 12], [-5, 10.6]], css('#0c2c78', 0.75), 5, 0.7);
    brushed(g, [[-7.6, 7], [0, 9.6], [7, 6.4]], css('#8fe0ff', 0.9), 2.2, 0.9);
    brushed(g, [[-1, -11], [-5.6, -1], [-6.8, 5]], '#f4fdff', 3.2, 0.7);
  });
}
/** A cut stone with light in its heart. */
function stone(g: G): void {
  const rim: readonly Point[] = [[-7, -12], [6, -13], [13, -3], [9, 10.6], [-8, 11.4], [-13, -1]];
  const [top, edge]: readonly Point[] = [[0.6, -4], [1.6, 2.4]];
  const face = (points: readonly (Point | undefined)[], color: string) => { g.fillStyle = color; g.fill(form(points.flatMap((p): Corner[] => (p === undefined ? [] : [[...p, true]]))).path); };
  outlined(g, form(rim.map(([x, y]): Corner => [x, y, true])));
  face(rim, '#4f8f2c');
  face([rim[0], rim[1], top, rim[5]], '#d6f577'); face([rim[1], rim[2], top], '#a6d84a');
  face([rim[5], top, edge, rim[4]], '#7db93a'); face([top, rim[2], rim[3], edge], '#4b8a2e'); face([rim[4], edge, rim[3]], '#2c5a26');
  for (const line of [[top, rim[1]], [top, rim[5]], [top, edge, rim[3]], [edge, rim[4]]]) stroke(g, line.filter((p) => p !== undefined), css('#14300f', 0.55), 0.9, false);
  brushed(g, [[-11.6, -1.4], [-6.6, -11], [5, -12]], '#fbffe0', 1.5, 0.5);
  stroke(g, [[-4.6, 7], [0.6, 2.2], [5.4, 7]], '#173a12', 4.4, false); stroke(g, [[-4.6, 7], [0.6, 2.2], [5.4, 7]], '#fbffd0', 2.2, false);
}
const WIND: Tones = ['#05060f', '#1f6f7c', '#8feadd', '#e4fff8', '#ffffff'];
function curl(g: G): void {
  const gust: readonly Point[] = [[-13, 4], [-3, 7], [8, 4.4], [9.4, -5], [2, -11.4], [-5.4, -7], [-3.4, -1], [2.4, -2.6]];
  const low: readonly Point[] = [[-9.6, 11.4], [1, 12.6], [10, 9]];
  const wide = [2.4, 6, 6.6, 6.4, 6, 5, 4, 1.6];
  const strand = (k: number) => ribbon(gust, wide.map((w) => w * k), 6);
  outlined(g, strand(1), 4.6); stroke(g, low, LINE, 6.6);
  g.fillStyle = WIND[1] as string; g.fill(strand(1).path); stroke(g, low, WIND[1] as string, 3.2);
  g.fillStyle = WIND[2] as string; g.fill(strand(0.74).path); brushed(g, low, WIND[3] as string, 2.8, 0.5);
  g.fillStyle = WIND[4] as string; g.fill(strand(0.36).path);
}

const ICONS: Record<ElementType, (g: G) => void> = { fire: flame, water: drop, earth: stone, air: curl };
export function inkIcon(g: G, element: ElementType): void { g.save(); ICONS[element](g); g.restore(); }

// ---------- Tabs. Drawn 120 tall ----------

function mask(g: G): void {
  for (const s of SIDES) {
    bone(g, [[s * 20, -20], [s * 42, -26], [s * 54, -42], [s * 50, -62]], [22, 19, 13, 1]);
    part(g, form([[s * 24, -8], [s * 44, -14], [s * 58, -6, true], [s * 42, 8], [s * 26, 8]]), M.LEATHER, { size: 0.5 });
  }
  const face = form([[-34, -22], [0, -34], [34, -22], [32, 10], [20, 28], [15, 54], [0, 60], [-15, 54], [-20, 28], [-32, 10]]);
  part(g, face, M.BONE, { size: 0.8, paint: () => {
    brushed(g, [[0, -36], [0, 0], [0, 24]], '#e4482a', 12, 0.5);
    for (const s of SIDES) { brushed(g, [[s * 12, -26], [s * 15, -14], [s * 30, -10]], ink('#6f4a3a', 0.6), 4); brushed(g, [[s * 16, 26], [s * 12, 40], [s * 13, 52]], ink('#6f4a3a', 0.6), 4); }
  } });
  for (const s of SIDES) {
    const eye = form([[s * 7, 8], [s * 15, -7], [s * 29, -10, true], [s * 27, 8], [s * 15, 16]]);
    g.fillStyle = '#0a0410'; g.fill(eye.path); halo(g, s * 18, 4, 15, '#ffb02c', 1);
    g.fillStyle = '#fff0b0'; g.fill(oval(s * 18, 4, 6, 5).path); g.fillStyle = '#0a0410'; g.fill(oval(s * 5, 44, 3, 5).path);
  }
}
/** A claw mark of all four elements. */
function claws(g: G): void {
  (['fire', 'water', 'earth', 'air'] as const).forEach((element, i) => {
    const x = -44 + i * 29; const out = Math.abs(i - 1.5) * 8;
    layered(g, [[x + 20, -54 + out], [x + 6, 0], [x - 16, 54 - out]], 24, TONES[element], { taper: 0.8 });
  });
}
function shield(g: G): void {
  for (let i = 0; i < 8; i++) at(g, [0, 0], (i * TAU) / 8, () => { fang(g, [0, -40], Math.PI, 22, 10); });
  part(g, oval(0, 0, 46), M.LEATHER, { size: 0.9, paint: () => {
    for (const turn of [0, TAU / 2]) at(g, [0, 0], turn + 0.3, () => { g.fillStyle = css('#e0a860', 0.5); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 38, 0, TAU / 4); g.fill(); });
    stroke(g, arc(37, 0, TAU, 1, 30), ink(M.ROPE.hi, 0.9), 3.4);
    for (let i = 0; i < 4; i++) at(g, [0, 0], (i * TAU) / 4 + 0.3, () => { brushed(g, [[10, 0], [24, 1], [38, 0]], css('#1a0a10', 0.9), 6, 0.3); });
  } });
  part(g, oval(0, 0, 16), M.BONE, { size: 0.5 });
  halo(g, 0, 0, 16, GOLD.glow, 0.9); g.fillStyle = GOLD.hot; g.fill(oval(0, 0, 8).path); g.fillStyle = GOLD.core; g.fill(oval(1, -1, 4).path);
}
function tent(g: G): void {
  for (const s of SIDES) bone(g, [[s * 8, -28], [s * -4, -46], [s * -18, -62]], [9, 9, 3]);
  part(g, form([[0, -46, true], [14, -24], [32, 14], [58, 52, true], [0, 60], [-58, 52, true], [-32, 14], [-14, -24]]), M.ROPE, { size: 1, paint: () => {
    halo(g, 0, 40, 70, GOLD.glow, 0.8);
    for (const y of [-10, 14]) stroke(g, Array.from({ length: 13 }, (_, i): Point => [-60 + i * 10, y + (i % 2) * 11]), ink('#a82a20'), 6, false);
    for (const s of SIDES) brushed(g, [[s * 4, -40], [s * 20, 6], [s * 40, 54]], ink(M.ROPE.deep, 0.55), 6);
  } });
  const door = form([[-21, 58, true], [-14, 24], [0, 2, true], [14, 24], [21, 58, true]]);
  outlined(g, door, 5); g.fillStyle = blendOf(g, [0, 58, 0, 2], ['#fffbe0', '#ffd25e', '#ff8a24', '#b3321a']); g.fill(door.path);
  halo(g, 0, 40, 44, LAMPS.fire.hot, 0.35);
}
const TABS = { units: mask, special: claws, defence: shield, village: tent } as const;
/** About 52 tall. */
export function inkTabIcon(g: G, tab: keyof typeof TABS): void {
  g.save(); g.scale(0.44, 0.44); onStage(g, TABS[tab], [72, 72, 72, 72]); g.restore();
}
