// What makes the village look lived in. Nothing of it does anything, so the rules of ART.md count: it is small, has dull
// colours, never glows, carries no sign, and nothing burns. Everything stands on 0,0, in game pixels.
import { TREE } from '../../map';
import { FURNITURE, type Furniture, WAYS } from '../../villagePlan';
import { ink, light, M, type Material, type Part, part as painted } from './kit';
import { moonlight } from './land';
import { at, blendOf, brushed, canvas, css, curve, form, type G, halo, inside, luck, mix, nth, oval, type Point, ribbon, type Shape, stroke, TAU } from './paint';
import { shadow, stone } from './wild';

/** With a soft edge instead of a line of ink, so that nobody takes it for something to tap. */
function part(g: G, shape: Shape, m: Material, look: Part): void {
  g.lineWidth = 1.4; g.strokeStyle = css('#140d18', 0.5); g.stroke(shape.path);
  painted(g, shape, m, { ...look, drop: 0 });
}

const WORN: readonly Material[] = [
  { hi: '#e0b684', base: '#a97c56', low: '#70493f', deep: '#2c1a22' },
  { hi: '#cdb592', base: '#93785f', low: '#5f4a46', deep: '#272027' },
  { hi: '#d3a078', base: '#9a664b', low: '#623f3b', deep: '#2a1820' },
];
const worn = (k: number): Material => nth(WORN, k % WORN.length);
const DULL: Material = { hi: '#9cc0cc', base: '#5f8496', low: '#3b586c', deep: '#182736' };
const CLAY: Material = { hi: '#d99a74', base: '#a05f48', low: '#683b38', deep: '#2a151e' };
const IVORY: Material = { hi: '#efdfbe', base: '#c4a985', low: '#8a6e5d', deep: '#3a2a30' };
const stick = (g: G, line: readonly Point[], wide: number, m: Material = M.WOOD): void => { part(g, ribbon(line, line.map((_, i) => wide * (1 - i * 0.12))), m, { drop: 0.5, size: 0.16, turn: 1.2, grain: 0.5 }); };

const THINGS: Record<Furniture, (g: G, kind: number) => void> = {
  /** A low dome of old hides over bent ribs. Without light or a sign, unlike a lodge. */
  hut(g, kind) {
    shadow(g, 0, 3, 42, 0.8);
    const m = worn(kind);
    // The ribs reach over the roof and cross in front.
    for (const [x, tip] of [[-27, -19], [27, 19]] as const) stick(g, [[x, 3], [x * 1.12, -17], [x * 0.72, -33], [tip * 0.1, -44]], 4.4, IVORY);
    part(g, form([[-27, 4], [-29, -12], [-19, -30], [0, -38], [19, -30], [29, -12], [27, 4], [0, 7]]), m, { drop: 0, size: 0.75, turn: 1.3, grain: 0.9, paint: () => {
      for (const line of [[[-3, -40], [-15, -20], [-16, 6]], [[6, -40], [18, -20], [19, 6]]] as Point[][]) { stroke(g, line, ink(m.deep, 0.7), 1.3); for (let i = 1; i < 7; i++) { const [x, y] = nth(curve(line, 5), i); stroke(g, [[x - 2, y], [x + 2, y + 1]], ink(m.hi, 0.9), 0.9); } }
      part(g, form([[-30, -12], [-14, -15], [-12, -2], [-30, 1]]), worn(kind + 1), { drop: 1, size: 0.25 });
      brushed(g, [[-30, 1], [0, 5], [30, 1]], ink(DULL.base, 0.9), 4, 0.2);
    } });
    for (const x of [-15, 15]) stick(g, [[x * 1.05, 5], [x * 1.15, -12], [x * 0.5, -25], [-x * 0.3, -31]], 3.8, IVORY);
    const door = form([[-8, 6, true], [-9, -7], [-4, -18], [0, -21, true], [5, -17], [9, -7], [8, 6, true]]);
    g.fillStyle = blendOf(g, [0, -20, 0, 6], ['#0d0812', '#1a1019', '#33212a']); g.fill(door.path);
    part(g, form([[0, -21, true], [7, -16], [13, -3], [12, 6, true], [7, 5], [4, -8]]), worn(kind + 2), { drop: 1, size: 0.25 });
    for (let i = 0; i < 7; i++) stone(g, [-31 + i * 10 + (i > 2 ? 4 : 0), 6 + luck(i) * 2], 0.24 + luck(i) * 0.12, i, false);
  },
  logs(g) {
    shadow(g, 0, 2, 26, 0.7);
    for (const [x, y] of [[-12, -4], [0, -4], [12, -4], [-6, -13], [6, -13], [0, -22]] as const) {
      part(g, oval(x, y, 6.3, 6), M.LEATHER, { drop: 1, size: 0.2 });
      g.fillStyle = '#cda273'; g.fill(oval(x - 0.3, y, 4.6, 4.3).path);
      for (const r of [3.2, 1.7]) { g.strokeStyle = css('#8a5a3e', 0.8); g.lineWidth = 0.8; g.stroke(oval(x, y, r, r * 0.94).path); }
      stroke(g, [[x, y], [x + 3 - luck(x + 20) * 6, y + 3]], css('#6a3f30', 0.8), 0.8);
    }
  },
  rack(g) {
    shadow(g, 0, 3, 32, 0.6);
    for (const x of [-25, 25]) { stick(g, [[x - 5, 4], [x, -16], [x + 1.5, -36]], 3.4); stick(g, [[x + 5, 4], [x, -16], [x - 1.5, -36]], 3.4); }
    stick(g, [[-32, -30], [0, -28.5], [32, -30]], 3.4);
    for (const [x, w, k] of [[-14, 15, 0], [3, 14, 1], [17, 10, 2]] as const) {
      const m = worn(k);
      part(g, form([[x - w / 2, -29, true], [x + w / 2, -29, true], [x + w * 0.62, -17], [x + w * 0.35, -9], [x + 1, -3, true], [x - w * 0.4, -10], [x - w * 0.6, -18]]), m, { drop: 1, size: 0.34, turn: 1.4, paint: () => { brushed(g, [[x, -28], [x + 0.6, -16], [x, -4]], ink(m.low, 0.8), 3, 0.5); } });
      for (const dx of [-w * 0.34, w * 0.34]) stroke(g, [[x + dx, -32], [x + dx, -27]], ink(M.ROPE.hi), 1.4);
    }
  },
  pots(g) {
    shadow(g, 0, 4, 22, 0.7);
    for (const [x, y, s, m] of [[-9, 0, 1, CLAY], [8, 2, 0.8, worn(1)], [0, 6, 0.62, CLAY]] as const) at(g, [x, y], 0, () => {
      part(g, form([[-4, -18], [4, -18], [5, -15], [10, -8], [6, 0.5], [-6, 0.5], [-10, -8], [-5, -15]]), m, { drop: 1, size: 0.34, paint: () => { stroke(g, [[-10, -9.5], [-5, -6.5], [0, -9.5], [5, -6.5], [10, -9.5]], ink('#ecd2a4', 0.85), 1.3, false); stroke(g, [[-10, -12.6], [0, -11.6], [10, -12.6]], ink(m.deep, 0.7), 1); } });
      g.fillStyle = '#1d1018'; g.fill(oval(0, -18, 4.4, 1.7).path); stroke(g, [[-4.6, -18], [0, -19.8], [4.6, -18]], ink(m.hi), 1.1);
    }, s);
  },
  /** Logs to sit on, around cold ashes. */
  seats(g) {
    g.fillStyle = css('#2b2229', 0.7); g.fill(oval(0, 0, 13, 6.4).path);
    g.fillStyle = '#7f7672'; g.fill(oval(0, -0.4, 8, 3.4).path);
    for (const [a, b] of [[-5, 3], [-3, -3], [5, 2]] as const) stroke(g, [[a, b * 0.5], [-a * 0.7, -b * 0.5]], '#1c141b', 2);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; stone(g, [Math.cos(a) * 12.5, 2 + Math.sin(a) * 6], 0.26, i, false); }
    for (const [x, y, turn] of [[-27, 1, 1.25], [27, 1, -1.25], [0, 17, 0]] as const) at(g, [x, y], turn, () => { shadow(g, 0, 5, 15, 0.5); part(g, form([[-12, -4.6], [12, -4.6], [12.6, 4.6], [-12.6, 4.6]]), M.LEATHER, { drop: 0, size: 0.3, turn: 0, grain: 1 }); part(g, oval(12, 0, 2.6, 4.6), IVORY, { drop: 0, size: 0.12 }); });
  },
  garden(g) {
    const bed = form([[-36, 0], [-29, -17], [29, -17], [36, 0], [28, 14], [-28, 14]]);
    g.fillStyle = css('#1e1519', 0.6); g.fill(form([[-38, 1], [-31, -19], [31, -19], [38, 1], [30, 17], [-30, 17]]).path);
    g.fillStyle = '#54382f'; g.fill(bed.path);
    inside(g, bed, () => { for (const y of [-12, -2, 8]) { brushed(g, [[-36, y + 4], [0, y + 5], [36, y + 4]], css('#2e1c20', 0.9), 5, 0.2); brushed(g, [[-36, y - 1], [0, y], [36, y - 1]], css('#8d6446', 0.9), 3, 0.2); } });
    for (const y of [-10, 0, 10]) for (let i = 0; i < 7; i++) {
      const x = -27 + i * 9 + (y === 0 ? 3 : 0) + luck(i + y + 20) * 2;
      for (const [dx, c] of [[-4, '#33584a'], [4, '#5b8b4c'], [0, '#a3b75c']] as const) brushed(g, [[x, y], [x + dx * 0.6, y - 5], [x + dx, y - 7 - luck(i) * 3]], c, 3, 0.7);
      if ((i + y + 30) % 3 === 0) { g.fillStyle = '#c9764a'; g.fill(oval(x + 1, y - 1, 2.4, 2).path); }
    }
  },
  boat(g) {
    at(g, [0, 0], -0.5, () => {
      shadow(g, 0, 8, 40, 0.75);
      part(g, form([[-40, -12, true], [-22, 1], [22, 1], [40, -12, true], [29, 10], [-27, 10]]), M.WOOD, { drop: 0, size: 0.5, turn: 0.1, grain: 1, paint: () => { for (const y of [3, 6.5]) brushed(g, [[-34, y - 4], [0, y], [34, y - 4]], ink(M.WOOD.deep, 0.8), 1.2, 0.3); } });
      g.fillStyle = '#1f131b'; g.fill(form([[-34, -8.5, true], [-16, -2], [16, -2], [34, -8.5, true], [18, 3], [-18, 3]]).path);
      for (const x of [-11, 11]) stick(g, [[x, -3.4], [x + 1, 3.6]], 4);
      stick(g, [[-20, -15], [20, 1]], 2.6); part(g, form([[18, -3], [31, 1], [32, 6], [19, 4]]), worn(1), { drop: 1, size: 0.2 });
    });
  },
  fence(g) {
    shadow(g, 0, 3, 34, 0.5);
    for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 11.5; const h = 19 + luck(i) * 6; const tip = x + (luck(i * 3) - 0.5) * 5; part(g, form([[x - 3.2, 3, true], [x - 2.8, -h * 0.7], [tip, -h, true], [x + 2.8, -h * 0.7], [x + 3.2, 3, true]]), M.WOOD, { drop: 1, size: 0.2, grain: 0.9 }); }
    for (const y of [-6, -13]) stroke(g, [[-33, y], [-10, y + 1.4], [12, y - 0.6], [33, y]], ink(M.ROPE.low), 2.8);
    for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 11.5; stroke(g, [[x - 2.6, -10.5], [x + 2.6, -15]], ink(M.ROPE.hi), 1.3); stroke(g, [[x - 2.6, -3.5], [x + 2.6, -8]], ink(M.ROPE.hi), 1.3); }
  },
  mat(g) {
    shadow(g, 0, 2, 20, 0.4);
    part(g, form([[-19, 1, true], [-11, -8, true], [19, -7, true], [13, 7, true]]), CLAY, { drop: 0, size: 0.3, turn: 0, grain: 0.8, paint: () => {
      for (const [k, c] of [[0.24, '#e6cda0'], [0.5, '#7fa3ae'], [0.76, '#e6cda0']] as const) stroke(g, Array.from({ length: 9 }, (_, i): Point => [-19 + 8 * (1 - k) + i * 4 - 2, -8 + k * 15 + (i % 2) * 1.7]), ink(c, 0.9), 1.4, false);
    } });
    for (let i = 0; i < 6; i++) { stroke(g, [[-18 + i * 1.3, 0.6 - i * 1.5], [-21 + i * 1.3, 0.8 - i * 1.5]], '#d8b98a', 0.9); stroke(g, [[13 + i, 6 - i * 2.4], [16 + i, 6.4 - i * 2.4]], '#d8b98a', 0.9); }
  },
  stones(g) { stone(g, [-7, -1], 0.85, 2, true); stone(g, [6, 2], 0.6, 5, false); },
};

/** Paints things in the colours they have by day, and lets the night fall on them. */
function atNight(g: G, paint: (layer: G) => void): void {
  const { width, height } = g.canvas;
  const [day, night] = [canvas(width, height), canvas(width, height)];
  if (day === null || night === null) { paint(g); return; }
  day.setTransform(g.getTransform()); day.lineCap = day.lineJoin = 'round';
  paint(day);
  night.drawImage(day.canvas, 0, 0);
  night.globalCompositeOperation = 'color'; night.globalAlpha = 0.45; night.fillStyle = '#4a6cc0'; night.fillRect(0, 0, width, height); night.globalAlpha = 1;
  night.globalCompositeOperation = 'multiply'; night.fillStyle = '#5f86e0'; night.fillRect(0, 0, width, height);
  night.globalCompositeOperation = 'destination-in'; night.drawImage(day.canvas, 0, 0);
  g.save(); g.resetTransform(); g.drawImage(night.canvas, 0, 0); g.restore();
}

/** The square around the tree, the ways that lead there, and what stands around. */
export function paintInkVillage(g: G): void {
  light.color = '#a8d4ff';
  g.lineCap = g.lineJoin = 'round';
  const square = (grow: number, seed: number) => form(Array.from({ length: 26 }, (_, i): Point => { const a = (i / 26) * TAU; const d = 1 + (luck(i + seed) - 0.5) * 0.06; return [TREE.x + Math.cos(a) * (132 + grow) * d, TREE.y + 26 + Math.sin(a) * (66 + grow * 0.75) * d]; }));
  const ways = WAYS.map((way) => curve(way, 9));
  const all = (grow: number, color: string, seed: number) => {
    g.fillStyle = color;
    for (const way of ways) g.fill(ribbon(way, way.map((_, i) => 21 + grow * 2 + (luck(i * 3 + seed) - 0.5) * 5), 2).path);
    g.fill(square(grow, seed).path);
  };
  all(5, '#0a1232', 1); all(2, '#1d2758', 2); all(-0.5, '#58699f', 3);
  // Strokes of dust: along the ways, and round the square.
  const DUST = ['#46568e', '#6576ab', '#8193c6', '#a4b7e2'] as const;
  for (const [w, way] of ways.entries()) way.forEach(([x, y], i) => {
    const [ax, ay] = nth(way, i + 1);
    for (let n = 0; n < 3; n++) { const k = luck(w * 90 + i * 5 + n); const off = (luck(w * 40 + i * 3 + n * 7) - 0.5) * 14; brushed(g, [[x - (ax - x), y + off - (ay - y)], [x, y + off], [ax + (ax - x) * 0.5, ay + off]], css(nth(DUST, Math.floor(k * 3.99)), 0.6), 3.4, 0.7); }
  });
  inside(g, square(-3, 3), () => {
    for (let i = 0; i < 420; i++) {
      const a = luck(i * 3) * TAU;
      const r = Math.sqrt(luck(i * 7 + 1));
      const spot = (b: number): Point => [TREE.x + Math.cos(b) * 132 * r, TREE.y + 26 + Math.sin(b) * 66 * r];
      const k = luck(i * 11) * 0.7 + r * 0.3;
      brushed(g, [spot(a - 0.09), spot(a), spot(a + 0.09)], css(nth(DUST, Math.floor(k * 3.99)), 0.55), 3 + luck(i) * 4, 0.8);
    }
  });
  halo(g, TREE.x, TREE.y + 8, 110, '#050718', 0.5);
  // Flat stones in half a circle, as in front of something sacred.
  for (let i = 0; i < 15; i++) {
    const a = (i / 14) * Math.PI;
    const [x, y, r] = [TREE.x + Math.cos(a) * 112, TREE.y + 32 + Math.sin(a) * 50, 9.5 + luck(i) * 3];
    const slab = form(Array.from({ length: 6 }, (_, n): readonly [number, number, boolean] => { const b = (n / 6) * TAU + luck(i) * 2; const d = 0.88 + luck(i * 7 + n) * 0.24; return [x + Math.cos(b) * r * d, y + Math.sin(b) * r * 0.5 * d, true]; }));
    at(g, [0.8, 2.6], 0, () => { g.fillStyle = '#070a1e'; g.fill(slab.path); });
    g.fillStyle = blendOf(g, [x - r, y - r * 0.5, x + r, y + r * 0.5], [mix('#c8dcfa', '#9db2dc', luck(i)), '#6678ac', '#36427a']); g.fill(slab.path);
    inside(g, slab, () => { stroke(g, [[x - r, y - 2], [x - 1, y + luck(i) * 2], [x + r, y - 1]], css('#10163c', 0.6), 0.9, false); });
  }
  // Grass grows over the edges.
  for (const way of ways) way.forEach(([x, y], i) => { if (i % 2 === 0 && Math.hypot((x - TREE.x) / 146, (y - TREE.y - 26) / 82) > 1) for (const side of [-1, 1]) { const k = luck(i * 5 + side + 3); const [gx, gy] = [x + side * (i % 3) * 3, y + side * 12 + 2]; brushed(g, [[gx, gy], [gx + 1, gy - 4], [gx + 2 + k * 3, gy - 7 - k * 3]], css(nth(['#152c58', '#1b3f6c', '#4a93bb'], i % 3), 0.9), 2.3, 0.7); } });
  moonlight(g);
  atNight(g, (layer) => { for (const { what, x, y, size, kind } of [...FURNITURE].sort((a, b) => a.y - b.y)) at(layer, [x, y], 0, () => { THINGS[what](layer, kind); }, size); });
}
