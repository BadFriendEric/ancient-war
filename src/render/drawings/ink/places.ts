// The champion's lodge, an empty plot and the altar. Each stands on 0,0 and repeats every two seconds.
import type { ElementType } from '../../../sim';
import { drawIcon } from '../icons';
import { banner, bed, bone, bound, doorway, flame, GOLD, hem, hides, LAMPS, MOONLIT, type Now, nowAt, post, turf } from './home';
import { furry, ink, light, M, type Material, part } from './kit';
import { crystal } from './lodges';
import { at, blendOf, brushed, type Corner, css, curve, form, type G, halo, inside, luck, oval, type Point, shine, sprite, stroke, TAU } from './paint';
import { whirl } from './sites';
import { onStage } from './stage';
import { rock } from './stoneBearer';

const SIDES = [-1, 1] as const;
const mirrored = (k: number, points: readonly Point[]): Point[] => points.map(([x, y]) => [x * k, y]);
const CLOTH: Record<ElementType, Material> = { fire: M.HIDE, water: M.TIDE, earth: M.MOSS, air: M.CLOUD };
const ELEMENTS_LEFT_TO_RIGHT = ['earth', 'water', 'fire', 'air'] as const;
const PELT: Material = { hi: '#c89af0', base: '#6c3f98', low: '#3f2466', deep: '#150a2c' };

// ---------- The champion's lodge ----------

/** A skull with antlers that looks out to the right, like the champion itself. Its chin is at 0,0 and it is 110 wide. */
function antlered(s: G): void {
  for (const [far, dx] of [[true, 12], [false, 0]] as const) {
    bone(s, [[-8 + dx, -72], [-26 + dx, -104], [-22 + dx, -142], [-44 + dx, -176]], [17, 14, 10, 1], far, far ? 0 : 5);
    bone(s, [[-24 + dx, -112], [-48 + dx, -122], [-62 + dx, -148]], [11, 8, 1], far);
    bone(s, [[-22 + dx, -140], [0 + dx, -158], [4 + dx, -184]], [10, 7, 1], far);
    bone(s, [[-16 + dx, -90], [8 + dx, -106], [18 + dx, -130]], [10, 7, 1], far);
  }
  for (const [x, y, l, w] of [[22, -16, 10, 3.6], [33, -20, 13, 4], [45, -20, 11, 4], [57, -20, 14, 4], [69, -20, 12, 4], [86, -20, 28, 5.4]] as const) part(s, form([[x - w, y, true], [x + w, y, true], [x + w * 0.4, y + l * 0.6], [x - 3, y + l, true], [x - w * 0.8, y + l * 0.5]]), M.BONE, { drop: 2, size: 0.3 });
  part(s, form([[-38, -30], [-40, -54], [-28, -72], [-4, -78], [18, -70], [36, -58], [66, -50], [96, -38], [103, -26], [94, -17], [66, -18], [36, -19], [20, -12], [0, -8], [-18, -16]]), M.BONE, { drop: 5, size: 1.2, grain: 1, turn: -0.3, paint: () => {
    brushed(s, [[-34, -24], [6, -20], [50, -25], [94, -24]], ink('#7a4c44', 0.65), 12, 0.6);
    brushed(s, [[-22, -68], [4, -72], [34, -56], [86, -40]], '#fffdf0', 7, 0.6);
    for (const line of [[[-4, -82], [0, -70], [-8, -62], [-2, -52]], [[44, -55], [48, -44], [42, -34]]] as Point[][]) { stroke(s, line, ink('#3a1c1e', 0.9), 1.8, false); stroke(s, line.map(([x, y]): Point => [x + 1.2, y + 1]), '#ffffff', 0.9, false); }
    for (let i = 0; i < 14; i++) brushed(s, [[-20 + i * 6, -14], [-18 + i * 6, -20], [-15 + i * 6, -25 - luck(i) * 5]], css('#2a1a2c', 0.5), 1.6);
    brushed(s, [[14, -76], [20, -62], [18, -48]], ink('#e8a62c'), 5, 0.3);
  } });
  s.fillStyle = '#05010a'; s.fill(form([[-10, -42], [0, -53], [16, -56], [28, -48], [18, -41], [2, -38]]).path);
  part(s, form([[-16, -46], [-2, -62], [20, -66], [40, -52, true], [32, -49], [16, -55], [2, -51], [-9, -40]]), M.BONE, { drop: 3, size: 0.5 });
  s.fillStyle = '#1c0812'; s.fill(form([[84, -38], [95, -33], [93, -27], [85, -30]]).path);
}

/** The largest lodge, in the pelt of the beast, with a banner for each element. */
export function championLodge(g: G, phase: number): void {
  const now = nowAt(phase);
  const flicker = 1 + now.wave(1.5) * 0.05 + now.wave(4, 2) * 0.03;
  light.color = '#ffd08a';
  bed(g, 180, GOLD, 0.8 * flicker);
  onStage(g, (body) => {
    ELEMENTS_LEFT_TO_RIGHT.forEach((element, i) => {
      const x = [-182, -146, 146, 182][i] ?? 0;
      const high = i === 0 || i === 3 ? 122 : 158;
      post(body, [[x, 18], [x, -60], [x, -high - 12]], [9, 8, 6]);
      bone(body, [[x - 9, -high - 8], [x, -high - 15], [x + 9, -high - 8], [x + 11, -high - 24]], [5, 7, 5, 1]);
      banner(body, [x, -high], 17, 84, CLOTH[element], now.wave(0.5, i) * 6, (shift) => { at(body, [x + shift * 0.5, -high + 36], 0, () => { drawIcon(body, element); }, 0.95); });
    });
    sprite(body, 'champion-lodge', [-200, -250, 200, 45], (s) => {
      for (const k of SIDES) bone(s, mirrored(k, [[54, -140], [66, -192], [40, -232], [10, -244]]), [16, 14, 9, 1], true);
      const half: readonly Corner[] = [[0, -188], [-40, -184], [-88, -156], [-122, -104], [-138, -44], [-144, 14, true], [0, 22]];
      hides(s, {
        m: PELT, lamp: { ...GOLD, glow: '#c85aff' }, light: [0, -40, 190, 0.7],
        outline: [...half, ...[...half].slice(1, -1).reverse().map(([x, y, sharp]): Corner => (sharp === true ? [-x, y, true] : [-x, y]))],
        ribs: SIDES.flatMap((k) => [mirrored(k, [[110, 12], [106, -80], [66, -152], [18, -182]]), mirrored(k, [[68, 12], [64, -96], [32, -168]])]),
        paint: () => {
          for (let row = 0; row < 9; row++) for (let i = 0; i < 22; i++) { const [x, y] = [-146 + i * 14 + (row % 2) * 7, -190 + row * 20]; brushed(s, [[x, y], [x + 1, y + 11], [x - 3 + luck(i + row) * 5, y + 23]], ink(luck(row * 22 + i) > 0.55 ? PELT.hi : PELT.low, 0.5), 6.5, 0.8); }
          hem(s, 148, 1, 22, [PELT.deep as string, '#ffe0a0', '#e8a62c']);
        },
      });
      for (const k of SIDES) { bone(s, mirrored(k, [[134, 18], [146, -66], [118, -142], [64, -196], [18, -232]]), [23, 21, 17, 11, 1]); bound(s, [k * 143, -36], 1.5, 13, 4, M.PLUME); }
      // Fur hangs over the door.
      const edge: Point[] = [[-74, -46], [-50, -56], [-24, -62], [0, -64], [24, -62], [50, -56], [74, -46]];
      furry(s, curve(edge, 4), () => Math.PI / 2, PELT, { long: 19, wide: 5.5, rows: 3 });
      part(s, form([[-76, -44], [-62, -88], [0, -112], [62, -88], [76, -44], [50, -56], [24, -62], [0, -64], [-24, -62], [-50, -56]]), PELT, { drop: 4, size: 0.9, grain: 1 });
    });
    doorway(body, 0, 17, 46, 82, GOLD, flicker);
    sprite(body, 'champion-skull', [-120, -290, 130, 20], (s) => { at(s, [-32, -76], 0, () => { antlered(s); }, 1.12); });
    const eye: Point = [-22, -130];
    halo(body, ...eye, 30, GOLD.glow, 0.95 + now.wave(0.5) * 0.1); shine(body, form([[-34, -127, true], [-23, -134], [-9, -134, true], [-18, -126]]), GOLD.hot, GOLD.glow, 12); body.fillStyle = GOLD.core; body.fill(form([[-29, -128, true], [-22, -132], [-13, -133, true], [-19, -128]]).path);
  }, [215, 320, 215, 50], { ambient: MOONLIT, lights: [[0, 4, 170, GOLD.hot, 0.85 * flicker], ...[-182, -146, 146, 182].map((x, i) => [x, i % 3 === 0 ? -84 : -120, 50, '#dfe8ff', 0.55] as const), [0, -130, 110, '#ffe8d0', 0.55], [-22, -130, 46, GOLD.hot, 0.7]] });
  // A light for each element floats between the antlers.
  ELEMENTS_LEFT_TO_RIGHT.forEach((element, i) => { const p: Point = [-62 + i * 28 + now.wave(0.5, i) * 3, -296 + Math.abs(i - 1.5) * 18 + now.wave(0.5, i * 2 + 1) * 4]; const { core, glow } = LAMPS[element]; halo(g, ...p, 20, glow, 0.8); shine(g, oval(...p, 5), core, glow, 9); });
}

// ---------- An empty plot ----------

/** Trodden sand in a ring of stones, lit by the moon. */
export function plot(g: G): void {
  light.color = '#dcebff';
  at(g, [0, -26], 0, () => { halo(g, 0, 0, 180, '#03040e', 0.9); }, 1, 0.45);
  onStage(g, (body) => {
    const floor = oval(0, -28, 146, 58);
    body.fillStyle = '#131b44'; body.fill(oval(0, -24, 150, 60).path);
    body.fillStyle = blendOf(body, [-100, -80, 90, 30], ['#cfc8c4', '#a69fa8', '#77728c']); body.fill(floor.path);
    inside(body, floor, () => {
      for (let i = 0; i < 260; i++) { const a = luck(i * 3) * TAU; const r = Math.sqrt(luck(i * 7)); const p = (b: number): Point => [Math.cos(b) * 142 * r, -28 + Math.sin(b) * 56 * r]; brushed(body, [p(a - 0.1), p(a), p(a + 0.1)], css(['#77728c', '#a69fa8', '#cfc8c4', '#ebe4d8'][i % 4] ?? '#a69fa8', 0.5), 4 + luck(i) * 4, 0.8); }
      halo(body, 0, -28, 60, '#2a2440', 0.5);
      // Old ashes, and the marks of a lodge that could stand here.
      for (let i = 0; i < 22; i++) { const [a, b] = [(i / 22) * TAU, ((i + 0.55) / 22) * TAU]; stroke(body, [[Math.cos(a) * 98, -27 + Math.sin(a) * 36], [Math.cos(b) * 98, -27 + Math.sin(b) * 36]], '#e6f0ff', 4.6); }
    });
    for (let i = 0; i < 17; i++) { const a = (i / 17) * TAU + 0.1; const [x, y, r] = [Math.cos(a) * 146, -26 + Math.sin(a) * 58, 13 + luck(i) * 7]; rock(body, [[x - r, y + 5], [x - r * 0.8, y - r * 0.6], [x + r * 0.1, y - r * 0.95], [x + r * 0.9, y - r * 0.4], [x + r, y + 5]], M.STONE, 0.5); if (i % 4 === 1) turf(body, [[x - r * 0.4, y - r * 0.7], [x + r * 0.2, y - r * 0.8]], 5, i); }
    for (const k of SIDES) {
      bone(body, mirrored(k, [[126, 6], [140, -40], [126, -84], [92, -106]]), [17, 15, 10, 1], false, 4); bound(body, [k * 138, -32], 1.5, 11);
      part(body, form(mirrored(k, [[130, -78], [96, -70], [106, -58], [94, -44], [132, -46]]).map(([x, y]): Corner => [x, y, true])), M.TIP, { drop: 2, size: 0.4 });
    }
  }, [180, 125, 180, 50], { ambient: ['#c4cff4', '#a3afdc'], lights: [] });
}

// ---------- The altar ----------

/** What burns in it: nothing, or the element that a champion brought back. */
const OFFERED: Record<ElementType, (g: G, now: Now) => void> = {
  fire: (g, now) => { flame(g, [-10, -76], 1.7, now, 2); flame(g, [14, -76], 1.4, now, 7); flame(g, [2, -78], 2.1, now, 12); },
  water: (g, now) => {
    for (let i = 0; i < 9; i++) { const a = (i - 4) / 4; const s = now.wave(0.5, i) * 3; const line: Point[] = [[a * 6, -78], [a * 10, -128 - (1 - Math.abs(a)) * 36 + s], [a * 30, -150 - (1 - Math.abs(a)) * 26 + s], [a * 44, -110], [a * 48, -78]]; brushed(g, line, css(i % 2 === 0 ? '#1f6fd0' : '#4fb8ff', 0.9), 11, 0.5); brushed(g, line, '#e6faff', 3, 0.7); }
    for (let i = 0; i < 12; i++) { const [t, n] = now.cycle(1, i / 12); const a = (luck(i + n * 3) - 0.5) * 2; shine(g, oval(a * 52 * t, -160 + (t * t * 110 - t * 50), 3.4 * (1 - t * 0.5), 4.6 * (1 - t * 0.5)), css('#dff8ff', 1 - t * 0.5), '#38b6ff', 5); }
  },
  earth: (g) => { for (const [x, h, lean] of [[-34, 46, -0.4], [34, 50, 0.4], [-18, 74, -0.16], [20, 80, 0.18], [0, 104, 0]] as const) crystal(g, [x, -76], h, LAMPS.earth, lean); turf(g, [[-40, -78], [-14, -74], [14, -74], [40, -78]], 9, 3); },
  air: (g, now) => { at(g, [0, -78], 0, () => { whirl(g, now, 104, 10, 44); }); },
};

/** A bowl of stone. Cold and empty without an element. */
export function altar(g: G, element: ElementType | null, phase: number): void {
  const now = nowAt(phase);
  const lamp = element === null ? null : LAMPS[element];
  light.color = lamp?.hot ?? '#cfe0ff';
  bed(g, 78, lamp, 0.8);
  onStage(g, (body) => {
    sprite(body, `altar-${element ?? 'cold'}`, [-90, -120, 90, 24], (s) => {
      rock(s, [[-62, 14], [-58, 0], [-44, -8], [-32, 2], [-32, 14]], M.STONE, 0.4); rock(s, [[36, 15], [38, 4], [50, -2], [62, 6], [62, 15]], M.STONE, 0.4);
      rock(s, [[-36, 14], [-22, -50], [22, -50], [36, 14]], M.STONE, 0.9);
      for (const k of SIDES) bone(s, mirrored(k, [[40, -52], [74, -66], [82, -92], [70, -114]]), [17, 15, 9, 1], false, 4);
      part(s, form([[-62, -82, true], [62, -82, true], [46, -50], [24, -38], [-24, -38], [-46, -50]]), M.STONE, { drop: 3, size: 1, paint: () => { stroke(s, Array.from({ length: 13 }, (_, i): Point => [-60 + i * 10, -66 + (i % 2) * 11]), lamp?.glow ?? '#2a3050', 4, false); } });
      part(s, oval(0, -80, 63, 15), M.STONE, { drop: 1, size: 0.4 });
      s.fillStyle = lamp?.deep ?? '#0c1030'; s.fill(oval(0, -79, 52, 10.5).path);
      if (lamp === null) { for (const x of [-20, 4, 24]) rock(s, [[x - 9, -75], [x - 4, -82], [x + 6, -81], [x + 10, -75]], M.COAL, 0.3); } else { s.fillStyle = lamp.hot; s.fill(oval(0, -78, 42, 7).path); }
    });
    if (element !== null) OFFERED[element](body, now);
    sprite(body, `altar-lip-${element ?? 'cold'}`, [-90, -120, 90, 24], (s) => {
      part(s, form([[-64, -82, true], [-34, -69], [0, -65], [34, -69], [64, -82, true], [50, -64], [0, -55], [-50, -64]]), M.STONE, { drop: 1, size: 0.4 });
      if (element !== null) { s.fillStyle = '#0c1030'; s.fill(oval(0, -18, 18).path); at(s, [0, -18], 0, () => { drawIcon(s, element); }, 1); }
    });
  }, [120, 260, 120, 30], { ambient: MOONLIT, lights: lamp === null ? [] : [[0, -90, 150, lamp.hot, 1]] });
}
