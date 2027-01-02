// What flies, grows and burns around the champions of the clash, in Moonlit ink. `effects/clash/paintedPowers.ts` turns these
// pieces, stretches them and lets them fade. White ones are tinted there.
import type { Extent, Piece } from '../../bake';
import { lerp } from '../draw';
import { bone, cracks, crystal, LAMPS, type Lamp } from './home';
import { ink, lashing, M, part } from './kit';
import { at, brushed, css, curve, form, type G, halo, inside, luck, mix, nth, oval, type Point, ribbon, stroke, TAU } from './paint';
import { onStage } from './stage';

const box = (left: number, up: number, right: number, down: number): Extent => ({ left, up, right, down });
const four = (lamp: Lamp) => [[lamp.deep, 1], [lamp.glow, 0.78], [lamp.hot, 0.46], [lamp.core, 0.2]] as const;

/** A burst of light along x, 200 long, as if torn out with a dry brush. */
function ray(g: G): void {
  for (let i = 0; i < 15; i++) {
    const off = (luck(i * 3) - 0.5) * 17; const [from, to] = [luck(i * 5) * 30, 110 + luck(i * 7) * 90 - Math.abs(off) * 2];
    brushed(g, [[from, off * 0.5], [lerp(from, to, 0.4), off], [to, off * 0.2]], css(i % 3 === 0 ? '#ffffff' : '#d0d0d0', 0.6), 2.5 + luck(i) * 4, 0.8);
  }
  g.shadowColor = '#ffffff'; g.shadowBlur = 8; brushed(g, [[0, 0], [70, 0], [200, 0]], '#ffffff', 9, 0.9); g.shadowBlur = 0;
}
/** A quarter of a ring with the radius 100, in many strands. */
function arc(g: G): void {
  for (let i = 0; i < 26; i++) {
    const r = 100 + (luck(i * 3) - 0.5) * 20; const from = luck(i * 5) * 0.5 - 0.06; const to = Math.min(TAU / 4 + 0.08, from + 0.75 + luck(i * 7) * 0.9);
    brushed(g, Array.from({ length: 9 }, (_, n): Point => { const a = lerp(from, to, n / 8); return [Math.cos(a) * r, Math.sin(a) * r]; }), css(i % 3 === 0 ? '#ffffff' : '#d4d4d4', 0.7), 2.6 + luck(i) * 4.5, 0.7);
  }
}
/** A flame that stands on 0,0 and is 100 high. */
function flame(g: G, lamp: Lamp, seed: number): void {
  g.shadowColor = lamp.glow; g.shadowBlur = 10;
  for (const [color, k] of four(lamp)) {
    for (const [x, high, w, lean] of [[-15, 58, 20, -9], [15, 66, 20, 8], [-6, 82, 24, 4], [3, 100, 27, -3]] as const) {
      const tall = high * (0.34 + 0.66 * k);
      const line = Array.from({ length: 8 }, (_, i): Point => { const q = i / 7; return [x * (0.35 + 0.65 * k) + lean * q * q * 2 + Math.sin(q * 6 + seed * 2 + x) * 5 * q, 3 - tall * q]; });
      g.fillStyle = color; g.fill(ribbon(line, line.map((_, i) => w * (0.28 + 0.72 * k) * Math.sin(Math.PI * (0.3 + 0.7 * (i / 7))) ** 1.1 + 0.3)).path);
    }
    g.shadowBlur = 0;
  }
  // Strokes of a brush that run up in it, and sparks that leave it.
  for (let i = 0; i < 16; i++) { const x = (luck(i * 3 + seed) - 0.5) * 42; const tall = (74 - Math.abs(x) * 1.5) * (0.5 + luck(i * 5) * 0.6); brushed(g, [[x, 0], [x * 0.9 + Math.sin(i) * 4, -tall * 0.5], [x * 0.7, -tall]], css(nth([lamp.core, lamp.hot, lamp.glow, lamp.hot], i % 4), 0.75), 2 + luck(i * 7) * 3.4, 0.8); }
  for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 === 0 ? lamp.hot : lamp.glow; g.fill(oval((luck(i * 9 + seed) - 0.5) * 64, -62 - luck(i * 5 + seed) * 44, 0.7 + luck(i) * 1.3).path); }
  // It doesn't stand on the sand like a picture, but fades into it.
  const ground = g.createLinearGradient(0, -16, 0, 6);
  ground.addColorStop(0, 'rgba(0,0,0,0)'); ground.addColorStop(1, 'rgba(0,0,0,1)');
  g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = ground; g.fillRect(-60, -16, 120, 40); g.restore();
}
/** Water that shoots up and curls over, 100 high. */
function jet(g: G): void {
  const lamp = LAMPS.water;
  const line: Point[] = [[0, 4], [-3, -30], [-1, -62], [7, -86], [20, -96], [30, -88], [32, -78]];
  g.shadowColor = lamp.glow; g.shadowBlur = 9;
  for (const [color, k] of [[lamp.deep, 1], [lamp.glow, 0.82]] as const) { g.fillStyle = color; g.fill(ribbon(line, [24, 20, 18, 18, 15, 9, 1].map((w) => w * k)).path); g.shadowBlur = 0; }
  for (let i = 0; i < 11; i++) { const off = (i - 5) * 1.5; brushed(g, curve(line.slice(Math.floor(luck(i) * 2)).map(([x, y], n): Point => [x + off * (1 - n * 0.13), y + off * 0.3 * n * 0.3]), 3), css(nth(['#1c5cb4', '#bfeaff', '#62bcff', '#ffffff'], i % 4), 0.75), 1.6 + luck(i * 3) * 1.6, 0.6); }
  for (let i = 0; i < 12; i++) { const a = -2.6 + luck(i * 3) * 2.8; const d = 9 + luck(i * 5) * 15; g.fillStyle = i % 2 === 0 ? '#ffffff' : lamp.hot; g.fill(oval(23 + Math.cos(a) * d, -90 + Math.sin(a) * d * 0.8, 1 + luck(i) * 1.8).path); }
}
/** A standing stone that is 100 high, with light in its cracks. */
export function pillar(g: G, seed: number): void {
  part(g, form([[-13, 6, true], [-14, -40], [-11, -78, true], [1, -100, true], [10, -82, true], [13, -44], [14, 6, true]]), M.CLIFF, { drop: 0, size: 1, grain: 1, turn: 1.5, paint: () => {
    for (const [a, b, c] of [[[-12, -74], [0, -66], [11, -78]], [[0, -66], [-1, -30], [2, 4]], [[-14, -30], [-1, -30], [13, -40]]] as const) stroke(g, [a, b, c], ink('#141828', 0.9), 1.3, false);
    for (let i = 0; i < 20; i++) { const [x, y] = [(luck(i * 3 + seed) - 0.5) * 24, -luck(i * 5 + seed) * 96]; brushed(g, [[x, y - 6], [x + 1, y], [x - 0.5, y + 6]], css(i % 3 === 0 ? '#c8d4dc' : '#10142a', 0.4), 2.2, 0.8); }
  } });
  cracks(g, [[[-5, -62], [4, -46], [-4, -32], [3, -10]], [[4, -46], [9, -52]], [[-4, -32], [-9, -26]]], LAMPS.earth, 1.7);
  for (let i = 0; i < 9; i++) brushed(g, [[-13 + i * 3.2, 6], [-13 + i * 3.3, 0 - luck(i) * 4], [-14 + i * 3.6, -5 - luck(i) * 8]], nth(['#3b6133', '#6d9c3c', '#a8cf58'], i % 3), 2.4, 0.7);
}
function chunk(g: G): void { part(g, form([[-11, 5, true], [-7, -5, true], [2, -10, true], [12, 2, true], [3, 8, true]]), M.CLIFF, { drop: 0, size: 0.6, grain: 1 }); }
/** A bolt that falls 300 deep, with branches. */
function bolt(g: G, seed: number): void {
  const main = Array.from({ length: 12 }, (_, i): Point => [i === 0 || i === 11 ? 0 : (luck(seed + i * 7) - 0.5) * 46, (i / 11) * 300]);
  const branches = [3, 5, 8].map((n, k): Point[] => { const [x, y] = nth(main, n); const side = k % 2 === 0 ? 1 : -1; return [[x, y], [x + side * 20, y + 14], [x + side * 27, y + 34], [x + side * 46, y + 52]]; });
  for (const [color, w, blur] of [['#3fa8e0', 13, 16], ['#8fe6ff', 7.5, 0], ['#ffffff', 3.2, 0]] as const) {
    g.shadowColor = '#4fc8ff'; g.shadowBlur = blur; g.fillStyle = color;
    g.fill(ribbon(main, [w], 1).path); for (const one of branches) g.fill(ribbon(one, [w * 0.6, w * 0.5, w * 0.3, 0.3], 1).path);
  }
  g.shadowBlur = 0;
}
function cloud(g: G): void {
  for (const [pass, [low, high]] of ([['#0a1024', '#121c38'], ['#1c2c4c', '#2c4266'], ['#4a6a8c', '#86b0c8']] as const).entries()) for (let i = 0; i < 46 - pass * 10; i++) {
    const a = luck(i * 3 + pass) * TAU; const d = Math.sqrt(luck(i * 5 + pass * 9));
    const [x, y] = [Math.cos(a) * d * 58, Math.sin(a) * d * 22 - pass * 6];
    brushed(g, [[x - 19, y + 4], [x - 6, y - 4], [x + 9, y - 3], [x + 20, y + 5]], css(mix(low, high, luck(i)), 0.85), 15 - pass * 3, 0.7);
  }
}
/** Dust in soft strokes, to be tinted. */
function puff(g: G): void {
  for (let i = 0; i < 34; i++) { const a = luck(i * 3) * TAU; const d = Math.sqrt(luck(i * 5)) * 30; const [x, y] = [Math.cos(a) * d, Math.sin(a) * d * 0.7]; brushed(g, [[x - 12, y + 3], [x - 3, y - 4], [x + 5, y - 3], [x + 12, y + 4]], css(y < -4 ? '#ffffff' : '#9a9a9a', 0.34), 13, 0.7); }
}
/** Wind that goes round in a flat ring, 100 wide to each side. `k` is how far it has turned, from 0 to 1. */
function gust(g: G, k: number): void {
  const lamp = LAMPS.air;
  for (let i = 0; i < 14; i++) {
    const a = ((i % 7) / 7 + k / 7) * TAU + (i > 6 ? 0.35 : 0); const r = 100 - (i > 6 ? 13 : 0) - luck(i % 7) * 9; const long = 1 + luck((i % 7) * 5) * 0.6;
    const back = Math.sin(a + long / 2) < 0;
    const line = Array.from({ length: 10 }, (_, n): Point => { const b = a + (long * n) / 9; return [Math.cos(b) * r, Math.sin(b) * r * 0.24]; });
    for (const [color, w] of [[lamp.deep, 11], [lamp.glow, 8], [lamp.hot, 4.4], [lamp.core, 1.7]] as const) brushed(g, line, css(color, back ? 0.55 : 0.95), w * (i > 6 ? 0.55 : 1), 0.7);
  }
}
/** A spear that stands on 0,0 with its tip at 200, and the cloth that hangs from it, to be tinted. */
function spear(g: G): void {
  part(g, ribbon([[0, 6], [0.8, -80], [0, -176]], [5.5, 5.5, 5]), M.WOOD, { drop: 0, size: 0.4, turn: 1.5, grain: 1 });
  part(g, form([[0, -208, true], [8, -184], [4.5, -170], [-4.5, -170], [-8, -184]]), M.BONE, { drop: 2, size: 0.5 });
  at(g, [0, -166], Math.PI / 2, () => { lashing(g, -3, 12, 4.4, M.ROPE); });
}
function flag(g: G): void {
  const cloth = form([[0, 0, true], [18, 4], [38, -1, true], [30, 15, true], [40, 30, true], [18, 34], [0, 31, true]]);
  g.fillStyle = '#e6e6e6'; g.fill(cloth.path);
  inside(g, cloth, () => { for (let i = 0; i < 12; i++) brushed(g, [[0, i * 3], [18, i * 3 + 3], [40, i * 3 - 2]], css(i % 3 === 0 ? '#ffffff' : '#6a6a6a', 0.5), 2.2, 0.6); stroke(g, [[2, 10], [8, 16], [2, 22]], '#ffffff', 2.6, false); stroke(g, [[12, 10], [18, 17], [12, 24]], '#ffffff', 2.6, false); });
  g.lineWidth = 1.6; g.strokeStyle = '#0a0812'; g.stroke(cloth.path);
}
/** The spirit of a ram at full speed, which runs to the right. */
function ram(g: G): void {
  const lamp = LAMPS.earth;
  g.shadowColor = lamp.glow; g.shadowBlur = 14;
  for (let i = 0; i < 26; i++) { const y = -26 + luck(i * 3) * 46; brushed(g, [[-128 + luck(i) * 60, y * 0.5 + 8], [-62, y * 0.9 + 4], [4, y * 0.8]], css(nth([lamp.glow, lamp.glow, '#4c9030', lamp.hot], i % 4), 0.42), 3 + luck(i * 5) * 7, 0.8); }
  g.shadowColor = lamp.glow; g.shadowBlur = 12;
  const head = form([[-34, -26], [-8, -34], [18, -26], [44, -6], [54, 8], [48, 18], [30, 17], [10, 20], [-14, 28], [-36, 20]]);
  g.fillStyle = lamp.deep; g.fill(head.path); g.shadowBlur = 0;
  inside(g, head, () => { for (let i = 0; i < 24; i++) { const [x, y] = [-34 + luck(i * 3) * 80, -30 + luck(i * 5) * 54]; brushed(g, [[x - 14, y - 3], [x, y], [x + 12, y + 4]], css(nth([lamp.glow, '#3f7a30', lamp.hot], i % 3), 0.65), 4.5, 0.7); } });
  const horn: Point[] = [[2, -24], [-16, -44], [-44, -38], [-50, -12], [-30, 4], [-12, -6]];
  bone(g, horn, [19, 20, 18, 14, 9, 1], false, 7);
  halo(g, 21, -7, 16, lamp.glow, 0.9); g.fillStyle = lamp.core; g.fill(form([[13, -10, true], [28, -5, true], [20, -2], [14, -4]]).path);
  g.fillStyle = '#0c1a10'; g.fill(oval(47, 8, 3, 2, 0.5).path);
}
function leaf(g: G): void {
  const edge = form([[-12, 0, true], [-3, -6], [6, -4.5], [13, 0, true], [6, 4.5], [-3, 6]]);
  g.fillStyle = '#c4c4c4'; g.fill(edge.path);
  inside(g, edge, () => { g.fillStyle = css('#ffffff', 0.7); g.fillRect(-14, -8, 30, 7.6); });
  stroke(g, [[-12, 0], [13, 0]], '#4a4a4a', 1, false); g.lineWidth = 1; g.strokeStyle = '#3a3a3a'; g.stroke(edge.path);
}
/** Points up, as if painted with two strokes. */
function chevron(g: G): void {
  g.shadowColor = '#ffffff'; g.shadowBlur = 8;
  for (const side of [-1, 1]) for (const [dy, w, a] of [[0, 9, 1], [13, 6, 0.65]] as const) brushed(g, [[side * 24, 16 + dy], [side * 9, dy - 3], [side * -1.5, dy - 12]], css('#ffffff', a), w, 0.5);
  g.shadowBlur = 0;
}

const glowing = (name: string, extent: Extent, paint: (g: G) => void, scale = 1.4): Piece => ({ name, extent, scale, paint: (g) => { g.lineJoin = g.lineCap = 'round'; paint(g); } });
/** With a line of ink and the light of the moon around it. */
const solid = (name: string, extent: Extent, paint: (g: G) => void, scale = 1.6): Piece => ({ name, extent, scale, paint: (g) => { onStage(g, paint, [extent.left, extent.up, extent.right, extent.down]); } });

export const POWER_PIECES: readonly Piece[] = [
  glowing('ray', box(8, 24, 208, 24), ray), glowing('arc', box(18, 18, 118, 118), arc, 2),
  ...[0, 1].map((n) => glowing(`flame${n}`, box(48, 114, 48, 18), (g) => { flame(g, LAMPS.fire, n + 1); }, 2.4)),
  glowing('jet', box(28, 126, 60, 16), jet, 2.4),
  ...[0, 1].map((n) => solid(`pillar${n}`, box(24, 110, 24, 14), (g) => { pillar(g, n * 40); }, 2.6)),
  glowing('chunk', box(16, 16, 16, 16), (g) => { onStage(g, chunk, [16, 16, 16, 16], undefined, 'rgba(255,170,120,0.45)'); }, 1.5),
  ...[0, 1, 2].map((n) => glowing(`bolt${n}`, box(62, 14, 82, 14), (g) => { bolt(g, n * 31 + 4); }, 1.2)).map((one) => ({ ...one, extent: box(82, 14, 82, 316) })),
  glowing('puff', box(50, 36, 50, 38), puff, 1.4), glowing('cloud', box(86, 48, 86, 42), cloud, 1.1),
  ...[0, 1, 2, 3].map((n) => glowing(`gust${n}`, box(110, 34, 110, 34), (g) => { gust(g, n / 4); }, 1.8)),
  solid('spear', box(14, 216, 14, 12), spear, 1.5), glowing('flag', box(4, 6, 46, 40), flag, 1.6),
  glowing('ram', box(132, 64, 66, 42), ram, 1.5), glowing('leaf', box(15, 9, 16, 9), leaf, 1.6), glowing('chevron', box(34, 24, 34, 38), chevron, 1.4),
  glowing('gem', box(12, 32, 12, 8), (g) => { crystal(g, [0, 3], 27, LAMPS.earth, 0); }, 1.6),
];
