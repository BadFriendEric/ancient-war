// The battle is on a plateau under the moon, and the village at the foot of its cliff. The sand of the plateau is pale and
// calm, because dark figures fight on it.
import { PLATEAU } from '../../map';
import type { Land } from '../land';
import { blendOf, brushed, css, curve, form, type G, halo, inside, luck, oval, type Point, ribbon } from './paint';
import { bareGround, fringe, grass, path, river, riverside } from './land';
import { bush, ribs, stone, tree } from './wild';

/** From the back to the front: the horizon, where the plateau begins, its middle, its edge, and the foot of the cliff. */
const Y = { sea: PLATEAU.back - 36, shore: PLATEAU.back, road: (PLATEAU.back + PLATEAU.edge) / 2 - 9, edge: PLATEAU.edge, foot: PLATEAU.foot } as const;
const BRIDGE = { x: 640, half: 56 } as const;
/** From the village to the plots, and along them. */
const WAYS: readonly (readonly Point[])[] = [
  [[40, 330], [60, 384], [150, 405], [352, 411], [554, 405], [600, 424]],
  [[560, 415], [700, 424], [760, 411], [934, 407]],
];
/** Where nobody lives, across the river. The open ground in the middle is for what comes later. */
const TREES = [[1180, 470, 0.9], [1236, 500, 1], [1262, 430, 0.8], [1050, 450, 0.8], [856, 500, 0.7], [860, 700, 0.9], [1262, 590, 0.9], [20, 470, 0.7], [910, 560, 0.8], [1130, 600, 0.85], [960, 690, 0.9], [1090, 704, 1], [1210, 690, 0.95]] as const;
const BUSHES = [[820, 600], [1180, 560], [610, 700], [1010, 480], [900, 640], [1160, 680]] as const;

const [W, H] = [1280, 720];
const ROCK = ['#070a1e', '#1a2450', '#33417a', '#5f74ae', '#a9c4ee'] as const;
const pickOf = <T>(list: readonly T[], i: number): T => list[i % list.length] as T;

function sky(g: G): void {
  g.fillStyle = blendOf(g, [0, 0, 0, Y.sea], ['#0b1030', '#1c2f66', '#3f6ba8', '#86b2d0']); g.fillRect(0, 0, W, Y.sea + 2);
  const [mx, my] = [BRIDGE.x, Y.sea - 46];
  halo(g, mx, my, 330, '#cfeaff', 0.75); g.fillStyle = '#f4fbff'; g.fill(oval(mx, my, 50).path);
  for (const [x, y, r] of [[-17, -15, 10], [13, 8, 13], [-11, 23, 7], [22, -21, 5]] as const) { g.fillStyle = css('#b9d6ec', 0.55); g.fill(oval(mx + x, my + y, r).path); }
  for (let i = 0; i < 90; i++) { g.fillStyle = css('#ffffff', luck(i * 3) * 0.9); g.fill(oval(luck(i) * W, luck(i * 5) * (Y.sea - 16), 0.5 + luck(i * 7) * 0.9).path); }
  for (let i = 0; i < 30; i++) { const [x, y] = [luck(i * 9) * W, 14 + luck(i * 11) * (Y.sea - 20)]; brushed(g, [[x - 110, y + 4], [x, y - 3], [x + 120, y + 1]], css(i % 3 ? '#0e1740' : '#a9cbe6', 0.3), 5 + luck(i) * 10, 0.9); }
  for (const [high, color, seed] of [[46, '#25407c', 21], [26, '#111d48', 5]] as const) {
    const tops = Array.from({ length: 19 }, (_, i): Point => [i * 75 - 40, Y.sea + 2 - high * (0.15 + 0.85 * luck(seed + i * 3)) * (i % 2 ? 1 : 0.55)]);
    g.fillStyle = color; g.fill(form([...tops, [W + 60, Y.sea + 4, true], [-60, Y.sea + 4, true]]).path);
  }
  g.fillStyle = blendOf(g, [0, Y.sea, 0, Y.shore + 8], ['#4f8cc4', '#1d4f92', '#0f356f']); g.fillRect(0, Y.sea, W, Y.shore - Y.sea + 14);
  for (let i = 0; i < 320; i++) {
    const near = i < 180; const k = luck(i * 3); const y = Y.sea + 2 + k * (Y.shore - Y.sea + 6);
    const x = near ? mx + (luck(i * 7) + luck(i * 5) - 1) * (70 + k * 80) : luck(i * 7) * W;
    const long = (5 + luck(i) * 12) * (0.6 + k * 0.7);
    brushed(g, [[x - long, y], [x, y - 0.6], [x + long, y]], css(near ? '#f4fbff' : '#62aee0', near ? 0.8 : 0.5), 1 + k, 0.8);
  }
}

/** Pale sand, because dark figures fight on it. Calm, so that nobody gets lost in it. */
function plateau(g: G): void {
  const top = Array.from({ length: 34 }, (_, i): Point => [i * 40 - 20, Y.shore + (luck(i * 3) - 0.5) * 7]);
  const lip = Array.from({ length: 66 }, (_, i): Point => [i * 20 - 10, Y.edge + (luck(i * 7) - 0.5) * 7]);
  g.fillStyle = blendOf(g, [0, Y.shore, 0, Y.edge], ['#1e3f74', '#2a3a70', '#34447c', '#1a2858']);
  g.fill(form([...top, ...[...lip].reverse()]).path);
  const middle = Y.road + 10;
  for (let i = 0; i < 1500; i++) {
    const k = luck(i * 5) + luck(i * 11) - 1; const [x, y] = [luck(i) * W, middle + k * 66];
    brushed(g, [[x - 30, y], [x, y - 1], [x + 30, y + 0.5]], css(pickOf(['#46558c', '#5f6fa6', '#7485b8', '#8a9bcb'], i), 0.62 * (1 - Math.abs(k) * 0.7)), 4 + luck(i * 3) * 5, 0.8);
  }
  for (let i = 0; i < 46; i++) { const x = luck(i * 13) * W; if (Math.abs(x - BRIDGE.x) < 84) continue; tuft(g, x, Y.shore + 9 + luck(i) * 8, 8 + luck(i * 3) * 6, i); }
}

function tuft(g: G, x: number, y: number, tall: number, seed: number): void {
  const lit = Math.floor(luck(seed + 4) * 6);
  for (let n = 0; n < 6; n++) { const dx = (n - 2.5) * 1.9; brushed(g, [[x + dx, y + 1], [x + dx * 1.25, y - tall * 0.5], [x + dx * 2.3, y - tall * (0.65 + luck(seed * 3 + n) * 0.45)]], n === lit ? css('#7cc4f4', 0.85) : '#070b22', 2.2, 0.75); }
}

function cliff(g: G): void {
  const shape = form([...Array.from({ length: 33 }, (_, i): readonly [number, number, boolean] => [i * 42 - 20, Y.edge + (luck(i * 7) - 0.5) * 7, true]), [W + 30, Y.foot + 6, true], ...Array.from({ length: 33 }, (_, i): readonly [number, number, boolean] => [W + 20 - i * 42, Y.foot + (luck(i * 5) - 0.5) * 12, true])]);
  g.fillStyle = blendOf(g, [0, Y.edge, 0, Y.foot], ['#33417a', '#1a2450', '#0a0f2c']); g.fill(shape.path);
  inside(g, shape, () => {
    for (let i = 0; i < 210; i++) { const x = luck(i * 3) * W; const y = Y.edge + luck(i * 7) * 16; const long = 14 + luck(i * 5) * 26; brushed(g, [[x, y], [x + (luck(i) - 0.5) * 8, y + long * 0.5], [x + (luck(i * 9) - 0.5) * 12, y + long]], css(pickOf(ROCK.slice(0, 4), i), 0.7), 4 + luck(i) * 8, 0.5); }
    for (let i = 0; i < 90; i++) { const x = luck(i * 17) * W; brushed(g, [[x - 14, Y.edge + 2], [x, Y.edge + 1], [x + 14, Y.edge + 3]], css(ROCK[4], 0.6), 3, 0.7); }
  });
  for (let i = 0; i < 150; i++) { const x = luck(i * 31) * W; if (Math.abs(x - BRIDGE.x) < 46) continue; brushed(g, [[x, Y.edge - 3], [x + 2, Y.edge + 5], [x + 1, Y.edge + 7 + luck(i) * 9]], css(pickOf(['#1e3f74', '#255687', '#3d8cae', '#62b0cc'], i), 0.95), 3.4, 0.7); }
  // Steps from the village up to your castle.
  const sx = 40;
  for (let i = 0; i < 6; i++) { const y = Y.foot + 4 - i * 8; const w = 26 - i * 1.4; g.fillStyle = '#0a0f2c'; g.fillRect(sx - w, y - 8, w * 2, 9); g.fillStyle = css(pickOf(['#6878ad', '#8a9bcb'], i)); g.fillRect(sx - w, y - 8, w * 2, 4.5); }
}

/** A gap in the plateau with planks across it, and the water that falls out of it. */
function bridge(g: G): void {
  const { x, half } = BRIDGE;
  const [back, front] = [Y.shore + 4, Y.edge - 6];
  g.fillStyle = '#060a22'; g.fill(form([[x - half + 12, back, true], [x + half - 12, back, true], [x + half + 4, front + 8, true], [x + 42, Y.foot + 8, true], [x - 42, Y.foot + 8, true], [x - half - 4, front + 8, true]]).path);
  g.fillStyle = blendOf(g, [0, back, 0, back + 18], ['#1d4f92', '#0f356f']); g.fillRect(x - half + 14, back - 6, half * 2 - 28, 24);
  const fall = form([[x - 32, front, true], [x + 32, front, true], [x + 36, Y.foot + 12, true], [x - 36, Y.foot + 12, true]]);
  g.fillStyle = blendOf(g, [0, front, 0, Y.foot], ['#0f356f', '#1c5c9f', '#8fd0f4']); g.fill(fall.path);
  for (let i = 0; i < 15; i++) {
    const k = i / 15; const [a, b] = [x - half - 6 + k * (half * 2 + 12), 8.4];
    g.fillStyle = blendOf(g, [0, back, 0, front], [pickOf(['#50588c', '#474e80'], i), pickOf(['#7c86b6', '#6c76a8'], i)]);
    g.fill(form([[640 + (a - 640) * 0.9, back + 12 + luck(i) * 4, true], [640 + (a + b - 640) * 0.9, back + 12 + luck(i * 3) * 4, true], [a + b, front + luck(i * 5) * 4, true], [a, front + luck(i * 7) * 4, true]]).path);
    brushed(g, [[a + 2, back + 20], [a + 2, (back + front) / 2], [a + 1, front - 4]], css('#aebbe6', 0.28), 1.6, 0.5);
  }
  g.fillStyle = '#10163c'; g.fillRect(x - half - 6, front + 1, half * 2 + 13, 5);
  for (const k of [-1, 1]) for (const [py, tall] of [[back + 16, 26], [front + 4, 34]] as const) { const px = x + k * (half + (py > Y.road ? 8 : 0)); const line: Point[] = [[px, py], [px + k * 5, py - tall * 0.5], [px, py - tall]]; g.fillStyle = '#070a1e'; g.fill(ribbon(line, [10, 9, 3]).path); g.fillStyle = '#c6d2ee'; g.fill(ribbon(line, [7, 6, 1]).path); }
}

export function paintInkLand(g: G, land: Land): void {
  g.lineCap = g.lineJoin = 'round';
  const { meadow: m } = land;
  const spread = (x: number, y: number) => Math.hypot((x - m.x - m.width / 2) / (m.width * 0.52), (y - m.y - m.height / 2) / (m.height * 0.55));
  const open = (x: number, y: number) => Math.max(0, Math.min(1, (1.06 - spread(x, y)) * 5));
  // Above, it is the gap below the bridge and the fall.
  const below = { ...land, river: land.river.filter(({ y }) => y >= Y.foot - 4) };
  const stream = below.river.map(({ x, y }): Point => [x, y]);
  const bare = bareGround(W, H, (b) => {
    b.lineWidth = 64; b.beginPath(); for (const [x, y] of stream) b.lineTo(x, y); b.stroke();
    b.fillRect(0, 0, W, Y.foot - 8);
  });
  g.fillStyle = blendOf(g, [0, 0, 300, H], ['#255687', '#1e3f74', '#1e3f74']); g.fillRect(0, 0, W, H);
  grass(g, land, bare, open);
  river(g, below);
  WAYS.forEach((way, i) => { path(g, way, 20, i * 31 + 3); });
  riverside(g, below);
  for (const [x, y, s] of [...TREES].sort((a, b) => a[1] - b[1])) tree(g, [x, y], s, Math.round(x));
  for (const [x, y] of BUSHES) bush(g, [x, y], 0.9, x);
  ribs(g, [1040, 610], 1);

  sky(g); plateau(g); cliff(g); bridge(g);
  fringe(g, curve(Array.from({ length: 65 }, (_, i): Point => [i * 20, Y.shore + 4 + (luck(i) - 0.5) * 5]), 2).filter(([x]) => Math.abs(x - BRIDGE.x) > 60), 1, 8, 44);
  for (const [x, y, s] of [[244, 22, 0.46], [292, 19, 0.4], [420, 18, 0.38], [872, 19, 0.38]] as const) tree(g, [x, Y.shore + y], s, x);
  ribs(g, [520, Y.shore + 21], 0.3);
  // Loose stones at the foot of the cliff, but not behind a plot.
  for (let i = 0; i < 26; i++) { const x = luck(i * 41) * W; if (Math.abs(x - 640) < 60 || land.paths.some(([plot]) => Math.abs(plot.x - x) < 46)) continue; stone(g, [x, Y.foot + 6 + luck(i) * 6], 0.5 + luck(i * 3) * 0.5, i); }
}
