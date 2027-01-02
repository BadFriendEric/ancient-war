// Small creatures and flags that make the village look lived in. Nobody may take them for a part of the game, so they are
// small and dull, and nothing of them glows. All look to the right. Four units are one game pixel.
import { bone } from './home';
import { furry, ink, light, M, type Material, part } from './kit';
import { angle, at, brushed, css, curve, form, type G, halo, luck, nth, oval, type Point, ribbon, stroke, TAU } from './paint';
import { type Night, onStage } from './stage';

export const CREATURE_SCALE = 0.25;
const MOON: Night = { ambient: ['#c4d0f6', '#8492cc'], lights: [] };
const AREA = [80, 130, 110, 40] as const;
const DUSK: Material = { hi: '#e4cfae', base: '#a88a72', low: '#6c5558', deep: '#241a2a' };
const WOOL: Material = { hi: '#f4ead6', base: '#c0b0a4', low: '#7d7280', deep: '#2c2638' };
const HOOF: Material = { hi: '#a8887c', base: '#5f4a4c', low: '#3a2c36', deep: '#140e1a' };
const GREY: Material = { hi: '#b4bcd8', base: '#646c90', low: '#3c4268', deep: '#141830' };
const SILVER: Material = { hi: '#e8f6ff', base: '#7fa6c4', low: '#486c94', deep: '#142848' };
const FLAG: readonly Material[] = [
  { hi: '#8fb4cc', base: '#4f7a98', low: '#34546e', deep: '#14243a' },
  { hi: '#e6d4b0', base: '#b49c80', low: '#7a6864', deep: '#2c2430' },
  { hi: '#c88a74', base: '#8c5650', low: '#5c3840', deep: '#241420' },
];

const shade = (g: G, wide: number): void => { at(g, [0, 2], 0, () => { halo(g, 0, 0, wide, '#050816', 0.75); }, 1, 0.26); };
const eye = (g: G, x: number, y: number, shut: boolean): void => {
  if (shut) { stroke(g, [[x - 4, y], [x, y + 1.6], [x + 4, y]], '#140c18', 2); return; }
  g.fillStyle = '#0c0812'; g.fill(oval(x, y, 4, 4.8).path); g.fillStyle = '#e8f0ff'; g.fill(oval(x + 1.2, y - 1.8, 1.4, 1.6).path);
};
/** Short strokes of fur that follow a direction. */
function pelt(g: G, [x0, y0, x1, y1]: readonly [number, number, number, number], m: Material, many: number, turn: number, long: number, seed: number): void {
  for (let i = 0; i < many; i++) { const [x, y] = [x0 + luck(i * 3 + seed) * (x1 - x0), y0 + luck(i * 7 + seed) * (y1 - y0)]; const a = turn + (luck(i * 5) - 0.5) * 0.7; brushed(g, [[x, y], [x + Math.cos(a) * long * 0.5, y + Math.sin(a) * long * 0.5 - 1], [x + Math.cos(a) * long, y + Math.sin(a) * long]], ink([m.hi, m.low, m.base][i % 3] ?? m.hi, 0.7), 3, 0.8); }
}

/** A hare with ears like leaves. `hop` is how far it is through a jump, or null while it sits. */
export function leafEar(g: G, hop: number | null, blinks: boolean): void {
  const air = hop === null ? 0 : Math.sin(hop * Math.PI);
  light.color = '#c8d8ff';
  shade(g, 36 - air * 9);
  onStage(g, (s) => { at(s, [0, -air * 28], hop === null ? 0 : (hop - 0.5) * 0.7, () => {
    const stretch = air * 9;
    const paw = (x: number, y: number, turn: number, long: number, far: boolean): void => { at(s, [x, y], turn, () => { part(s, form([[-long * 0.3, -5], [long * 0.5, -5], [long, -1], [long, 4], [-long * 0.3, 4]]), far ? { ...DUSK, base: DUSK.low } : DUSK, { drop: 1, size: 0.3 }); }); };
    paw(17 + stretch, -5, air * 0.9, 13, true); paw(-16 - stretch, -5, -air * 0.9, 21, true);
    part(s, oval(-31 - stretch * 0.4, -22, 9, 8), WOOL, { drop: 1, size: 0.35 });
    furry(s, [[-37, -27], [-40, -21], [-36, -15]], () => Math.PI, WOOL, { long: 6, wide: 3 });
    part(s, form([[-30 - stretch, -12], [-31 - stretch, -32], [-14, -45 + stretch * 0.6], [8, -41], [22 + stretch * 0.5, -31], [25 + stretch * 0.5, -13], [10, -3], [-16, -2]]), DUSK, { drop: 0, size: 0.8, paint: () => { pelt(s, [-32, -42, 20, -8], DUSK, 34, Math.PI - 0.5, 11, 2); } });
    part(s, form([[-31 - stretch, -6], [-29 - stretch, -24], [-14 - stretch * 0.5, -30], [-2, -19], [-6, -4]]), DUSK, { drop: 2, size: 0.55, paint: () => { pelt(s, [-30, -26, -6, -8], DUSK, 12, Math.PI - 0.9, 9, 9); } });
    paw(-15 - stretch, -3, -air * 1.1, 23, false); paw(13 + stretch, -3, air * 1.1, 14, false);
    // Ears with the veins of a leaf.
    for (const [x, turn, far] of [[14, -0.62, true], [20, -0.22, false]] as const) at(s, [x + stretch * 0.5, -46], turn - air * 0.7, () => { part(s, form([[-4, 4], [-10, -18], [-6, -36], [1, -50, true], [8, -34], [10, -16], [4, 4]]), { hi: '#a4b878', base: far ? '#4f6644' : '#6a8250', low: '#3c5240', deep: '#16241f' }, { drop: 1, size: 0.45, paint: () => { brushed(s, [[0, 2], [0, -22], [1, -46]], ink('#d4dca4', 0.9), 2, 0.5); for (const y of [-10, -20, -30]) for (const k of [-1, 1]) stroke(s, [[0, y], [k * 7, y - 8]], ink('#d4dca4', 0.6), 1.1); } }); });
    part(s, form([[8, -34], [12, -49], [25, -53], [37, -45], [41, -35], [33, -27], [18, -26]]), DUSK, { drop: 2, size: 0.55, paint: () => { brushed(s, [[20, -28], [30, -30], [40, -35]], ink(WOOL.hi, 0.8), 6, 0.5); } });
    eye(s, 28, -42, blinks); s.fillStyle = '#3a2028'; s.fill(oval(40.5, -37, 2, 1.7).path);
  }); }, AREA, MOON);
}

/** A mountain goat with long wool and moss on its back. `phase` is one meal: down to the grass, and up again. */
export function mossGoat(g: G, phase: number): void {
  const eats = Math.max(0, Math.sin(phase * TAU)) ** 0.5;
  const chew = Math.sin(phase * TAU * 12) * eats;
  light.color = '#c8d8ff';
  shade(g, 66);
  onStage(g, (s) => {
    const foot = (x: number, far: boolean, bend: number): void => { const m = far ? { ...HOOF, hi: HOOF.base } : HOOF; part(s, ribbon([[x, -34], [x + bend, -17], [x, -3]], [10, 6.5, 6]), m, { drop: 0, size: 0.35 }); part(s, form([[x - 5, -5], [x + 4, -5], [x + 6, 1, true], [x - 5, 1, true]]), M.COAL, { drop: 1, size: 0.2 }); };
    foot(-22, true, -4); foot(27, true, 2);
    foot(-32, false, -5); foot(18, false, 2);
    brushed(s, [[-45, -60], [-55, -58], [-57, -46]], ink(WOOL.low), 11, 0.5); brushed(s, [[-45, -62], [-54, -60], [-56, -50]], ink(WOOL.hi), 6, 0.6);
    const [hx, hy] = [52 + eats * 4, -66 + eats * 46 + chew * 1.5];
    part(s, ribbon([[30, -56], [44, (hy - 56) * 0.5 - 4], [hx, hy]], [27, 20, 14]), WOOL, { drop: 0, size: 0.6 });
    part(s, form([[-46, -32], [-48, -58], [-34, -73], [0, -74], [30, -72], [44, -56], [42, -34], [26, -24], [-28, -23]]), WOOL, { drop: 2, size: 1.1, paint: () => { pelt(s, [-46, -68, 40, -30], WOOL, 60, 1.75, 15, 4); } });
    // Long wool that hangs down.
    furry(s, Array.from({ length: 22 }, (_, i): Point => [-44 + i * 4, -28 + Math.sin(i * 0.9) * 2]), (_, i) => 1.57 + (i % 3 - 1) * 0.16, WOOL, { long: 13, wide: 3.6 });
    const green: Material = { hi: '#a8bc78', base: '#5f7a50', low: '#3c5444', deep: '#16241f' };
    for (let pass = 0; pass < 3; pass++) for (let i = 0; i < 17; i++) { const x = -40 + i * 4.3 + luck(i * 9 + pass) * 5; const y = -71 - Math.sin((i / 16) * Math.PI) * 5 + pass * 2.5 + luck(i * 5 + pass) * 5; brushed(s, [[x, y - 5], [x + 1, y], [x + (luck(i + pass) - 0.5) * 7, y + 9 + luck(i * 3) * 8 - pass * 3]], ink([green.low, green.base, green.hi][pass] ?? green.hi, 0.95), 6 - pass * 1.3, 0.7); }
    at(s, [hx, hy], 0.25 + eats * 0.5, () => {
      part(s, form([[-13, -7], [-3, -13], [10, -9], [24, -1], [25, 6], [12, 10], [-8, 9]]), HOOF, { drop: 2, size: 0.5, paint: () => { brushed(s, [[-4, -9], [10, -5], [23, 2]], ink(WOOL.hi, 0.8), 4.4, 0.5); } });
      for (const k of [0, 1]) brushed(s, [[9 + k * 4, 8], [7 + k * 4, 16], [5 + k * 3 + chew, 22]], ink(WOOL.hi), 4, 0.6);
      part(s, form([[-9, -5], [-21, -4], [-27, 3, true], [-17, 5], [-8, 1]]), HOOF, { drop: 1, size: 0.3 });
      bone(s, [[-4, -11], [-10, -25], [-23, -29], [-32, -20]], [7.5, 6.5, 4.6, 1]);
      eye(s, 4, -4, eats > 0.9);
    });
  }, AREA, MOON);
}

/** A pale moth. `phase` is one beat of its wings. */
export function moth(g: G, phase: number): void {
  const open = 0.3 + 0.7 * Math.abs(Math.cos(phase * Math.PI));
  const wing: Material = { hi: '#f4ead2', base: '#b8a88e', low: '#7a6c70', deep: '#2c2430' };
  light.color = '#c8d8ff';
  onStage(g, (s) => {
    for (const k of [-1, 1]) at(s, [0, 0], 0, () => {
      part(s, form([[1, 0], [13, 3], [17, 13], [9, 19, true], [2, 9]]), wing, { drop: 0, size: 0.35 });
      part(s, form([[1, -3], [11, -19], [25, -23, true], [24, -8], [15, 3], [2, 3]]), wing, { drop: 1, size: 0.4, paint: () => { brushed(s, [[20, -24], [21, -10], [13, 3]], ink('#6a5468', 0.8), 3, 0.3); s.fillStyle = '#4a3450'; s.fill(oval(14, -10, 3, 3.4).path); } });
    }, k * open, 1);
    part(s, ribbon([[0, -9], [0, 0], [0, 12]], [5, 6.5, 2]), wing, { drop: 1, size: 0.25 });
    for (const k of [-1, 1]) brushed(s, [[k, -9], [k * 5, -16], [k * 9, -17]], ink(wing.hi), 1.6, 0.4);
  }, AREA, MOON);
}

/** A heron far above, with a faint shadow on the land. `phase` is one beat of its wings. */
export function heron(g: G, phase: number): void {
  at(g, [64, 368], 0, () => { halo(g, 0, 0, 34, '#050816', 0.4); }, 1, 0.3);
  // Down with force, and up more slowly with bent wings.
  const a = phase * TAU; const lift = Math.sin(a); const fold = Math.max(0, Math.cos(a));
  light.color = '#c8d8ff';
  onStage(g, (s) => {
    const wing = (far: boolean): void => {
      const m = far ? { ...GREY, hi: GREY.base, base: GREY.low } : GREY;
      const [ex, ey] = [-6 - fold * 6, -5 - lift * 22]; const [tx, ty] = [-26 - fold * 6, ey - lift * 26 + fold * 15];
      part(s, form([[13, -3], [ex + 11, ey - 2], [tx + 12, ty - 3], [tx - 9, ty + 1, true], [tx - 7, ty + 8, true], [tx - 11, ty + 12, true], [ex - 13, ey + 13, true], [ex - 12, ey + 18, true], [-12, 4]]), m, { drop: 0, size: 0.6, paint: () => { for (let i = 0; i < 6; i++) { const k = i / 5; brushed(s, [[11 - k * 10, -2], [ex + 6 - k * 14, ey + 4 + k * 5], [tx - 2 - k * 10, ty + 4 + k * 8]], ink(i % 2 === 0 ? GREY.deep : GREY.hi, 0.6), 2, 0.5); } } });
    };
    at(s, [far(phase), -lift * 3], 0, () => {
      wing(true);
      brushed(s, [[-18, 2], [-36, 5], [-53, 4]], ink('#2c2638'), 4, 0.3);
      part(s, ribbon([[-24, 2], [-8, 1], [10, -1], [20, -3], [27, -9], [33, -10]], [3, 12, 13, 9, 7, 7]), GREY, { drop: 1, size: 0.45 });
      part(s, form([[34, -13, true], [55, -8, true], [34, -6, true]]), M.BEAK, { drop: 1, size: 0.25 });
      brushed(s, [[35, -12], [26, -15], [15, -14]], '#1c1a30', 3, 0.6);
      s.fillStyle = '#0c0812'; s.fill(oval(34.5, -10.5, 1.5).path);
      wing(false);
    });
  }, AREA, MOON);
}
const far = (phase: number): number => Math.sin(phase * TAU) * 2;

/** A whole jump out of the water, from left to right. Then the rings spread. */
export function fish(g: G, phase: number): void {
  const jump = phase * 2;
  const drops = (x: number, t: number): void => { for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.2; const r = (2 + luck(i) * 2.6) * (1 - t); g.fillStyle = css(i % 2 === 0 ? '#dff6ff' : '#5f9cd0', 1 - t); g.fill(oval(x + Math.sin(a) * 40 * t, -Math.cos(a) * (40 + luck(i * 3) * 30) * 2.4 * t * (1 - t), r, r * 1.3).path); } };
  const rings = (x: number, t: number): void => { for (const back of [0, 0.25]) { const k = t - back; if (k <= 0 || k > 1) continue; g.strokeStyle = css('#cfeaff', (1 - k) * 0.85); g.lineWidth = 2.6 * (1 - k) + 0.8; g.stroke(oval(x, 0, 14 + k * 62, 5 + k * 18).path); } };
  rings(-50, jump * 0.75);
  if (jump < 0.5) drops(-50, jump * 2);
  if (jump >= 1) { rings(50, jump - 1); if (jump < 1.5) drops(50, (jump - 1) * 2); return; }
  light.color = '#c8e6ff';
  onStage(g, (s) => { at(s, [-52 + jump * 104, -Math.sin(jump * Math.PI) * 90], (jump - 0.5) * 2.4, () => {
    const bend = Math.sin(jump * 14) * 5;
    part(s, form([[-25, bend * 0.5], [-46, -15 + bend, true], [-40, bend], [-45, 14 + bend, true]]), SILVER, { drop: 0, size: 0.35, paint: () => { for (const y of [-10, 0, 10]) brushed(s, [[-26, 0], [-44, y + bend]], ink(SILVER.deep, 0.6), 1.5); } });
    part(s, form([[-6, -12], [6, -23, true], [13, -11]]), SILVER, { drop: 0, size: 0.3 });
    part(s, form([[-29, bend * 0.5], [-10, -12], [13, -14], [32, -3], [33, 2], [14, 12], [-10, 11]]), SILVER, { drop: 1, size: 0.6, paint: () => { brushed(s, [[-26, 4], [4, 10], [30, 4]], '#f4fcff', 8, 0.5); for (let i = 0; i < 12; i++) { const x = -18 + (i % 6) * 6; const y = i < 6 ? -6 : 0; stroke(s, [[x - 2, y - 3], [x + 1.4, y], [x - 2, y + 3]], ink(SILVER.deep, 0.5), 1.2); } } });
    part(s, form([[8, 4], [-5, 17, true], [14, 9]]), SILVER, { drop: 1, size: 0.25 });
    eye(s, 23, -4, false);
  }); }, AREA, MOON);
}

/** A pole with a line of small flags, which goes up to the right behind the tree. */
export function flags(g: G, phase: number): void {
  const wave = (k: number): number => Math.sin(phase * TAU + k);
  light.color = '#c8d8ff';
  shade(g, 26);
  onStage(g, (s) => {
    const line = curve([[0, -176], [120, -112 + wave(1) * 3], [228, -64 + wave(2) * 4], [350, -76 + wave(3) * 3], [456, -112]], 7);
    stroke(s, line, '#171019', 6, false); stroke(s, line, ink(M.ROPE.low), 3.4, false);
    for (let i = 2, n = 0; i < line.length - 1; i += 2, n++) {
      const p = nth(line, i); const m = nth(FLAG, n % 3); const w = wave(i * 0.8);
      at(s, p, angle(p, nth(line, i + 1)) * 0.6, () => { part(s, form([[-14, 0, true], [14, 0, true], [9 + w * 3, 17], [w * 8, 38 + wave(i) * 2, true], [-9 + w * 3, 18]]), m, { drop: 2, size: 0.45, paint: () => { brushed(s, [[-4, 2], [-2 + w * 3, 15], [w * 7, 34]], ink(m.deep, 0.5), 5, 0.6); brushed(s, [[-13, 7], [0, 9], [13, 7]], ink(m.hi, 0.8), 2.4, 0.2); } }); });
    }
    part(s, ribbon([[0, 4], [-2, -90], [0, -190]], [14, 12, 9]), M.WOOD, { drop: 2, size: 0.45, turn: 1.5, grain: 1 });
    for (const y of [-170, -176, -182]) part(s, oval(0, y, 7.4, 2.8), M.ROPE, { drop: 1, size: 0.2, grain: 0 });
  }, [30, 215, 480, 25], MOON);
}
