// Where the special units live. Each lodge looks as if the animal itself had built it, and keeps the outline of version 2.
import type { SpecialType } from '../../../sim';
import { houndHead } from './ashHound';
import { bone, bound, brazier, cracks, doorway, flame, GOLD, hem, hides, LAMPS, type Lamp, post, turf, worn } from './home';
import { drop, fern, leaf, lily, spiral } from './flora';
import { hawkHead, wing } from './hawkRider';
import { ink, M, type Material, part } from './kit';
import { fall, foam, type Level, pool, raise } from './lodgeLevels';
import { curl, HORN } from './mossRam';
import { at, between, brushed, type Corner, css, form, type G, halo, luck, nth, oval, type Point, ribbon, shine, sprite, stroke } from './paint';
import { healerHead } from './spiritHealer';
import { callerHead, cloud, fork } from './stormcaller';
import { rock } from './stoneBearer';
import { feather } from './windSlinger';

const SIDES = [-1, 1] as const;
const mirrored = (k: number, points: readonly Point[]): Point[] => points.map(([x, y]) => [x * k, y]);
/** An outline that is the same on both sides, from the middle of the top to the middle of the bottom. */
const even = (half: readonly Corner[]): Corner[] => [...half, ...half.slice(1, -1).reverse().map(([x, y, sharp]): Corner => (sharp === true ? [-x, y, true] : [-x, y]))];
const BOX = [-200, -330, 200, 50] as const;
const AREA = [215, 345, 215, 55] as const;

// ---------- Ash Hound: a den in a mound of ash, in the ribs of something huge ----------

const ASH: Material = { hi: '#b9aeb8', base: '#655b6a', low: '#3a3244', deep: '#130e1a' };
const den: Level = {
  lamp: LAMPS.fire, wide: 190,
  under: (g, now) => { halo(g, 6, -178, 130, '#ff5a14', 0.45); for (const [x, y, size, seed] of [[10, -158, 2.9, 4], [-34, -150, 2, 1], [52, -148, 2.2, 7], [88, -122, 1.4, 2], [-76, -126, 1.4, 9]] as const) flame(g, [x, y], size, now, seed); },
  paint: (g, now, flicker) => {
    sprite(g, 'lodge-hound', BOX, (s) => {
      for (const k of SIDES) bone(s, mirrored(k, [[120, 10], [146, -70], [128, -142], [88, -186]]), [20, 18, 12, 1], true);
      hides(s, {
        m: ASH, lamp: LAMPS.fire, light: [0, -30, 190, 0.75], outline: even([[0, -166], [-48, -160], [-98, -128], [-138, -70], [-180, 14, true], [0, 24]]),
        ribs: SIDES.flatMap((k) => [mirrored(k, [[126, 10], [110, -72], [66, -136], [24, -160]])]),
        paint: () => { for (let i = 0; i < 90; i++) { const [x, y] = [-176 + luck(i) * 352, -156 + luck(i * 3) * 164]; brushed(s, [[x, y], [x + Math.sign(x) * 5, y + 8], [x + Math.sign(x) * 8, y + 17]], ink(i % 2 === 0 ? ASH.hi : ASH.low, 0.45), 5, 0.8); } },
      });
      cracks(s, SIDES.flatMap((k) => [mirrored(k, [[62, -138], [76, -112], [68, -92], [88, -66]]), mirrored(k, [[76, -112], [96, -104]]), mirrored(k, [[138, -52], [150, -28], [144, -6]])]), LAMPS.fire, 2.8);
      // Two more holes, where the others sleep.
      for (const k of SIDES) { part(s, form([[k * 78, 20, true], [k * 80, -26], [k * 108, -46], [k * 138, -24], [k * 142, 20, true]]), M.COAL, { drop: 4, size: 0.7 }); s.fillStyle = '#05020a'; s.fill(form([[k * 87, 20, true], [k * 90, -18], [k * 109, -34], [k * 130, -16], [k * 133, 20, true]]).path); halo(s, k * 110, 18, 30, '#ff5a14', 0.7); }
      for (const k of SIDES) { bone(s, mirrored(k, [[164, 20], [176, -66], [140, -138], [84, -174], [36, -196]]), [20, 19, 15, 9, 1]); bound(s, [k * 173, -34], 1.5, 12); }
      for (const k of SIDES) bone(s, mirrored(k, [[58, 18], [64, -44], [40, -84]]), [15, 14, 7]);
      // What is left of their last meal.
      for (const [x, y, a] of [[-66, 32, 0.3], [74, 34, -0.2], [104, 30, 0.5], [-116, 30, -0.1]] as const) at(s, [x, y], a, () => { bone(s, [[-16, 0], [0, -1], [16, 0]], [5, 5, 5]); for (const k of SIDES) for (const q of SIDES) part(s, oval(k * 17, q * 2.8, 4), M.BONE, { drop: 1, size: 0.2 }); });
    });
    doorway(g, 0, 16, 46, 74, LAMPS.fire, flicker);
    houndHead(g, [-34, -96], 1.42, now);
    // Someone is awake in there, and blinks.
    for (const k of SIDES) { const [t] = now.cycle(0.5, k > 0 ? 0.3 : 0.8); if (t < 0.06) continue; for (const q of SIDES) { shine(g, form([[k * 110 + q * 4, -7, true], [k * 110 + q * 13, -11, true], [k * 110 + q * 11, -5]]), '#ffc04a', '#ff6a14', 6); } }
  },
  lights: (f) => [[0, 4, 165, '#ffae3c', 0.95 * f], [0, -190, 150, '#ff8a3c', 1.1 * f], [10, -100, 110, '#fff0d8', 0.65], ...SIDES.map((k) => [k * 110, 10, 70, '#ff8a3c', 0.9 * f] as const)],
};

// ---------- Spirit Healer: a spring under a hill of leaves, and a fern that carries its light ----------

const STEM: readonly Point[] = [[-86, -20], [-98, -110], [-84, -196], [-44, -256], ...spiral([10, -246], 50, 0.62, Math.PI + 0.5, 1, 11)];
const POND: Lamp = { core: '#f4ffff', hot: '#9ff6f0', glow: '#2fb4e0', deep: '#0c3a74' };
const spring: Level = {
  lamp: POND, wide: 190,
  under: (g, now) => { pool(g, now, 184); },
  paint: (g, now, flicker) => {
    sprite(g, 'lodge-healer', BOX, (s) => {
      hides(s, { m: M.MOSS, lamp: POND, light: [0, -30, 170, 0.6], outline: even([[0, -176], [-52, -166], [-98, -128], [-126, -66], [-134, 12, true], [0, 22]]), ribs: [] });
      for (let row = 7; row >= 0; row--) for (let i = 0; i < 12; i++) {
        const y = -168 + row * 23; const w = 134 * Math.sqrt(Math.max(0, 1 - ((-y - 4) / 178) ** 2)) + 6;
        const q = ((i + (row % 2) * 0.5) / 11.5) * 2 - 1; const x = q * w;
        if (Math.abs(x) < 50 && y > -94) continue;
        leaf(s, [x, y - Math.cos(q * 1.5) * 8], Math.PI / 2 - q * 0.9, 1.35 + luck(row * 12 + i) * 0.3, [1, 0, 2, 0, 1][(i * 3 + row) % 5]);
      }
      // Posts of old wood that roll up like ferns.
      for (const k of SIDES) post(s, [...mirrored(k, [[54, 18], [58, -36], [50, -74]]), ...spiral([k * 36, -84], 16, 0.9, k > 0 ? 0.4 : Math.PI - 0.4, k > 0 ? -1 : 1, 9)], [13, 12, 11, 10, 10, 9, 9, 8, 7, 6, 5, 4, 3]);
    });
    fern(g, STEM.map(([x, y], i): Point => [x + now.wave(0.5, 0) * 3 * (i / 12), y]), STEM.map((_, i) => 27 - i * 1.5), '#3fe0b8');
    for (const [x, y, a, size, tone] of [[-98, -76, 2.7, 1.5, 1], [-94, -124, -0.5, 1.4, 0], [-88, -172, 2.9, 1.3, 1], [-58, -240, -2.2, 1.2, 0], [-20, -284, -1.2, 1.1, 1]] as const) leaf(g, [x, y], a + now.wave(0.5, x) * 0.05, size, tone);
    for (const k of SIDES) fall(g, now, mirrored(k, [[74, -112], [84, -76], [82, -36], [84, 8]]), 15, k + 3);
    doorway(g, 0, 16, 44, 78, POND, flicker);
    worn(g, [-36, -58], 1.24, now, healerHead);
    foam(g, now, SIDES.flatMap((k) => [[k * 84, 14, 8], [k * 100, 18, 6]] as const));
    for (const [x, y, size, open] of [[-136, 26, 0.85, 0.9], [124, 28, 1, 1], [-104, 36, 0.6, 0.6], [150, 16, 0.6, 0.8]] as const) lily(g, [x, y + now.wave(0.5, x) * 1.2], size, open);
  },
  over: (g, now) => {
    const sway = now.wave(0.5) * 2.6;
    brushed(g, [[13, -230], [17 + sway * 0.5, -212], [22 + sway, -198]], '#c8f2ff', 3.4, 0.3);
    drop(g, [22 + sway, -174], 26, now);
    for (let i = 0; i < 9; i++) { const [t, n] = now.cycle(0.5, i / 9); const [x, y] = [(luck(i * 3 + n) - 0.5) * 320, -20 - t * 150]; halo(g, x, y, 11 * Math.sin(t * Math.PI), '#7ff6e0', 0.8); g.fillStyle = '#f2fffa'; g.fill(oval(x, y, 2.2 * Math.sin(t * Math.PI)).path); }
  },
  lights: (f) => [[0, 4, 160, '#9ff6f0', 0.9 * f], [36, -172, 180, '#8fdcff', 1.05], [0, -90, 110, '#fff0d8', 0.6], ...SIDES.map((k) => [k * 120, 0, 90, '#8fdcff', 0.7] as const)],
};

// ---------- Hawk Rider: an eyrie on a rock, with a Great Hawk on its nest ----------

function crag(s: G): void {
  for (const [k, x, w, h] of [[-1, -92, 74, 122], [1, 100, 72, 112]] as const) { rock(s, [[x - w * 0.6, 24], [x - w * 0.55, -h * 0.6], [x - w * 0.1, -h], [x + w * 0.4, -h * 0.8], [x + w * 0.6, 24]], M.CLIFF, 1.1); turf(s, [[x - w * 0.45, -h * 0.7], [x - w * 0.1, -h * 0.95], [x + w * 0.35, -h * 0.78]], 9, k + 5); }
  rock(s, [[-98, 22], [-84, -80], [-66, -150], [-58, -188], [56, -190], [68, -146], [86, -70], [98, 22]], M.STONE, 1.8, () => { for (const line of [[[-60, -180], [-44, -140], [-62, -110]], [[40, -186], [50, -150], [38, -120], [60, -84]], [[-80, -60], [-62, -40], [-70, -10]]] as Point[][]) { stroke(s, line, ink('#1e2034'), 3, false); stroke(s, line.map(([x, y]): Point => [x + 2, y + 1]), ink(M.STONE.hi, 0.7), 1.2, false); } });
  turf(s, [[-70, -172], [-36, -184], [6, -186], [48, -184], [66, -160]], 14, 8);
  // A ladder of wood and rope.
  for (const x of [62, 84]) post(s, [[x + 10, 24], [x + 2, -70], [x - 8, -166]], [6, 6, 5]);
  for (let i = 0; i < 9; i++) { const y = 10 - i * 20; const x = 72 - i * 1.9; post(s, [[x - 13, y], [x, y + 1], [x + 15, y]], [5, 5, 5], M.ROPE); }
  for (const k of SIDES) { rock(s, mirrored(k, [[106, 28], [110, 4], [128, -6], [146, 8], [146, 30]]), M.CLIFF, 0.5); turf(s, mirrored(k, [[114, 0], [136, -2]]), 6, k + 9); }
}
function nest(s: G): void {
  for (let i = 0; i < 46; i++) {
    const q = luck(i * 3) * 2 - 1; const y = -196 + (luck(i * 5) - 0.5) * 32 - (1 - q * q) * -6; const a = (luck(i * 7) - 0.5) * 0.75 - q * 0.25; const long = 46 + luck(i * 11) * 32;
    at(s, [q * 74, y], a, () => { part(s, ribbon([[-long * 0.6, 0], [0, -2], [long * 0.6, 1]], [3, 7, 3]), i % 4 === 0 ? M.SHAG : M.WOOD, { drop: 2, size: 0.3, turn: 0, grain: 1 }); });
  }
  for (const [x, a, c] of [[-82, 1.7, 0], [-58, 1.5, 1], [66, 1.4, 1], [90, 1.2, 0]] as const) feather(s, [x, -184], a, 44, 15, c === 0 ? M.CLOUD : M.PLUME, M.TIP);
}
const eyrie: Level = {
  lamp: GOLD, wide: 180,
  paint: (g, now, flicker) => {
    const sway = now.wave(0.5) * 0.06; const beat = now.wave(0.5, 1);
    // Half open, as if it were about to fly.
    wing(g, [20, -232], [26, -74 - beat * 5], [96, 20], true, 0, now);
    sprite(g, 'lodge-hawk', BOX, crag);
    part(g, form([[-44, -198], [-36, -250], [-4, -272], [34, -258], [46, -198]]), M.CLOUD, { drop: 0, size: 1 });
    for (let row = 3; row >= 0; row--) for (let i = 0; i < 6; i++) feather(g, [-32 + i * 13 + (row % 2) * 5, -262 + row * 15 + Math.abs(i - 2.5) * 3], Math.PI / 2 + (2.5 - i) * 0.12, 30, 17, (i + row) % 3 === 0 ? M.PLUME : M.CLOUD, row === 3 ? M.TIP : null);
    wing(g, [-22, -236], [-96, -44 - beat * 8], [-38, 62], false, 0, now);
    sprite(g, 'lodge-nest', BOX, nest);
    hawkHead(g, { pitch: 0, turn: 0.05 + sway, gape: 3 + beat * 2 }, [24, -282]);
    doorway(g, -8, 16, 42, 76, GOLD, flicker);
    // An awning of hide with feathers.
    part(g, form([[-66, -58, true], [-56, -84], [-8, -102], [40, -84], [52, -58, true], [22, -66], [-8, -68], [-38, -66]]), M.CLOUD, { drop: 4, size: 0.7, paint: () => { brushed(g, [[-62, -70], [-8, -84], [48, -70]], ink(M.TIP.base), 4, 0.2); } });
    for (let i = 0; i < 7; i++) feather(g, [-58 + i * 17, -62 - (3 - Math.abs(i - 3)) * 2], Math.PI / 2 + now.wave(1, i) * 0.06, 28, 13, i % 2 === 0 ? M.PLUME : M.TIP, i % 2 === 0 ? M.TIP : null);
    for (const k of SIDES) { const s = now.wave(1, k) * 5; part(g, ribbon([[k * 90, -196], [k * 118, -186 + s * 0.4], [k * 146, -196 + s], [k * 172, -188 + s * 1.4]], [14, 15, 11, 1]), M.TIP, { drop: 2, size: 0.4 }); }
    brazier(g, [-118, -10], 0.7, now, 4);
  },
  lights: (f) => [[-8, 4, 150, '#ffc858', 0.9 * f], [10, -262, 150, '#fff0d8', 0.85], [-118, -20, 90, '#ffae3c', 0.9 * f], [0, -120, 110, '#8fb4e6', 0.4]],
};

// ---------- Moss Ram: a hill with the face of a ram ----------

/** The skull from the front, with its two rolled horns. */
function face(s: G): void {
  for (const k of SIDES) at(s, [k * 66, -98], 0, () => {
    part(s, ribbon(HORN, HORN.map((_, i) => (i === 0 ? 17 : 36 - i * 1.85)), 5), M.BONE, { drop: 5, size: 1, grain: 1, turn: 0.8, paint: () => { for (let i = 1; i < HORN.length - 2; i++) { const o = nth(HORN, i); const c: Point = [-16, 2]; brushed(s, [between(o, c, -0.34), o, between(o, c, 0.34)], ink('#5a3a30', 0.85), 3, 0.5); } } });
    cracks(s, [-1.9, -2.8, -3.6, -4.4].map((a): Point[] => { const o = (r: number, q: number): Point => [-16 + Math.cos(a + q) * r, 2 + Math.sin(a + q) * r]; return [o(62, 0), o(53, 0.11), o(47, -0.05), o(37, 0.07)]; }), LAMPS.fire, 2.4);
  }, -k * 1.12, 1.12);
  part(s, form(even([[0, -158], [-36, -154], [-60, -128], [-56, -100], [-36, -84], [-26, -62], [-12, -52], [0, -50]])), M.BONE, { drop: 5, size: 1.3, grain: 1, turn: 0.8, paint: () => {
    for (const k of SIDES) { brushed(s, mirrored(k, [[56, -124], [40, -92], [22, -60]]), ink('#7a4c44', 0.6), 9, 0.6); for (let i = 0; i < 6; i++) brushed(s, mirrored(k, [[20 + i * 5, -70 - i * 4], [18 + i * 5, -78 - i * 4], [14 + i * 5, -84 - i * 4]]), css('#2a1a2c', 0.45), 1.5); }
    brushed(s, [[-30, -146], [0, -151], [30, -146]], '#ffffff', 5, 0.6);
  } });
  for (const k of SIDES) { s.fillStyle = '#05010a'; s.fill(form([[k * 14, -106, true], [k * 30, -116], [k * 50, -118, true], [k * 44, -98], [k * 26, -94]]).path); halo(s, k * 32, -106, 26, '#ff7a1c', 0.95); shine(s, form([[k * 22, -104, true], [k * 44, -112, true], [k * 36, -100]]), '#ffc04a', '#ff6a14', 7); part(s, form([[k * 8, -112], [k * 30, -126], [k * 56, -126, true], [k * 32, -116]]), M.BONE, { drop: 3, size: 0.4 }); s.fillStyle = '#12040c'; s.fill(oval(k * 7, -60, 3, 5, k * 0.3).path); }
  cracks(s, [[[-4, -157], [6, -142], [-5, -128], [5, -112], [-2, -98]], [[6, -142], [20, -136]]], LAMPS.fire, 2.8);
}
const ramHill: Level = {
  lamp: { ...GOLD, glow: '#ff7a24' }, wide: 195,
  paint: (g, now, flicker) => {
    sprite(g, 'lodge-ram', BOX, (s) => {
      for (const [x, w, h, lean] of [[-84, 42, 190, -0.13], [6, 54, 252, 0.02], [92, 44, 196, 0.15]] as const) at(s, [x, 0], lean, () => { rock(s, [[-w * 0.6, 10], [-w * 0.6, -h * 0.6], [-w * 0.35, -h * 0.94], [w * 0.1, -h], [w * 0.5, -h * 0.86], [w * 0.6, -h * 0.5], [w * 0.6, 10]], M.STONE, 1.2); cracks(s, [[[0, -h * 0.94], [w * 0.14, -h * 0.84], [-w * 0.1, -h * 0.76], [w * 0.1, -h * 0.66]]], LAMPS.fire, 3); turf(s, [[-w * 0.4, -h * 0.9], [0, -h * 0.98]], 5, x); });
      part(s, form(even([[0, -150], [-60, -148], [-120, -110], [-160, -50], [-186, 16, true], [0, 26]])), { hi: '#6f9440', base: '#3a5c30', low: '#213a28', deep: '#0c1a16' }, { drop: 0, size: 1.6 });
      for (let row = 0; row < 6; row++) for (let i = 0; i < 9; i++) {
        const y = 4 - row * 27; const w = 186 * Math.sqrt(Math.max(0, 1 - ((-y + 6) / 176) ** 2)) - 14; const q = ((i + (row % 2) * 0.5) / 8.5) * 2 - 1;
        if (Math.abs(q * w) < 52 && y > -70) continue;
        curl(s, [q * w, y - Math.cos(q * 1.5) * 9], 26 + luck(row * 9 + i) * 5, Math.min(3, Math.floor(row * 0.6) + (i % 2)), i % 2 === 0 ? 1 : -1, q * 0.5);
      }
      for (const [x, y] of [[-118, -22], [122, -30], [-88, -70], [96, -76], [-150, 2], [154, 0]] as const) { halo(s, x, y, 24, '#ff7a1c', 0.8); cracks(s, [[[x - 12, y - 3], [x - 3, y + 4], [x + 4, y - 3], [x + 13, y + 4]]], LAMPS.fire, 2.3); }
      face(s);
      for (const k of SIDES) rock(s, mirrored(k, [[48, 20], [50, -20], [62, -34], [76, -18], [76, 22]]), M.STONE, 0.6);
    });
    doorway(g, 0, 18, 40, 62, { ...GOLD, glow: '#ff7a24' }, flicker);
    for (const [x, y, size] of [[-60, -164, 0.62], [70, -160, 0.66], [-134, -74, 0.5], [140, -64, 0.55], [-168, 26, 0.6], [164, 28, 0.55]] as const) lily(g, [x, y], size, 0.85 + 0.08 * now.wave(0.5, x));
  },
  lights: (f) => [[0, 6, 150, '#ffae3c', 0.95 * f], [0, -112, 130, '#fff0d8', 0.8], [0, -230, 110, '#ffae5c', 0.6], ...SIDES.map((k) => [k * 120, -30, 90, '#ff9a3c', 0.6 + 0.1 * f] as const)],
};

// ---------- Stormcaller: a tent that its own thundercloud carries away ----------

const SKIN: Material = { hi: '#8f8fd8', base: '#40427f', low: '#272852', deep: '#0d0c26' };
const stormTent: Level = {
  lamp: GOLD, wide: 160,
  under: (g, now) => {
    for (const [x, o] of [[-62, 0], [70, 0.5], [6, 0.25]] as const) { const [t, n] = now.cycle(1, o); if (t > 0.3) continue; const to = x + (luck(n + o * 9) - 0.5) * 30; fork(g, [[x, -66], [(x + to) / 2 + 8, -30], [to, 14]], n * 5 + o * 10, 2.6, 1 - t / 0.3); halo(g, to, 14, 30, '#ffcf4a', 0.9 * (1 - t / 0.3)); }
  },
  paint: (g, now, flicker) => {
    // Ropes and stones keep it from flying away.
    for (const k of SIDES) { const s = now.wave(0.5, k) * 2; stroke(g, [[k * 84, -74], [k * 112 + s, -30], [k * 128, 12]], ink(M.ROPE.low), 6); stroke(g, [[k * 84, -75], [k * 112 + s, -31], [k * 128, 11]], ink(M.ROPE.hi), 2.6); rock(g, mirrored(k, [[106, 28], [110, 6], [128, -4], [148, 10], [148, 30]]), M.CLIFF, 0.6); cracks(g, [mirrored(k, [[116, 16], [126, 8], [134, 18]])], LAMPS.fire, 2); }
    const lift = now.wave(0.5) * 3;
    at(g, [0, lift], 0, () => {
      at(g, [0, -22], 0, () => { cloud(g, now, false, 0.2); }, 1.9, 1.05);
      at(g, [0, -78], 0, () => { sprite(g, 'lodge-storm', [-160, -250, 160, 40], (s) => {
        for (const k of SIDES) { // Wings of skin, half open.
          part(s, form([[k * 40, -140, true], [k * 92, -172], [k * 138, -196, true], [k * 128, -140], [k * 144, -92, true], [k * 116, -84], [k * 112, -40, true], [k * 78, -40]]), SKIN, { drop: 0, size: 1, paint: () => { for (const [x, y] of [[138, -196], [144, -92], [112, -40]] as const) { halo(s, k * (x - 24), y + 20, 34, '#ff7a2c', 0.45); } fork(s, [[k * 60, -130], [k * 96, -130], [k * 124, -118]], 5, 1.5); fork(s, [[k * 80, -140], [k * 104, -160]], 9, 1.2); } });
          for (const line of [[[40, -138], [90, -170], [138, -196]], [[44, -132], [96, -114], [144, -92]], [[46, -120], [84, -78], [112, -40]]] as const) bone(s, mirrored(k, line), [9, 8, 2]);
        }
        hides(s, {
          m: SKIN, lamp: GOLD, light: [0, -34, 160, 0.85], outline: even([[0, -176, true], [-28, -158], [-66, -122], [-88, -70], [-104, 12, true], [0, 20]]),
          ribs: SIDES.flatMap((k) => [mirrored(k, [[78, 12], [70, -70], [40, -134], [12, -164]])]), seams: SIDES.map((k) => mirrored(k, [[20, -150], [54, -88], [66, 6]])),
          paint: () => { hem(s, 108, 1, 20, [SKIN.deep as string, '#ffd05a', '#e8622c']); },
        });
        for (const k of SIDES) { fork(s, mirrored(k, [[84, -20], [64, -62], [74, -96]]), 7 + k, 1.7); bone(s, mirrored(k, [[98, 18], [104, -60], [70, -136], [26, -186], [4, -204]]), [18, 16, 12, 7, 1]); bound(s, [k * 102, -30], 1.5, 11, 3, M.TIP); }
      });
      doorway(g, 0, 14, 40, 70, GOLD, flicker);
      worn(g, [-28, -62], 1.14, now, callerHead); });
      for (const [x, y, k] of [[-66, -24, 1.05], [70, -26, 1], [0, -10, 1.35]] as const) at(g, [x, y], 0, () => { cloud(g, now, true, 0.15 + 0.15 * flicker); }, k, k * 0.82);
    });
  },
  lights: (f) => [[0, -66, 150, '#ffc858', 1 * f], [0, -170, 130, '#fff0d8', 0.7], ...SIDES.map((k) => [k * 90, -60, 110, '#b4c4ff', 0.6] as const)],
};

const SHINE: Record<SpecialType | 'stormcaller', readonly [Level, string]> = { ashHound: [den, '#ffb060'], spiritHealer: [spring, '#c8ffe8'], hawkRider: [eyrie, '#ffe0a8'], ramBearer: [ramHill, '#f2ffb0'], stormcaller: [stormTent, '#ffc47a'] };
const painted = (type: SpecialType | 'stormcaller') => (g: G, phase: number): void => { const [level, shine] = SHINE[type]; raise(g, level, phase, shine, AREA); };
export const SPECIAL_LODGES = { ashHound: painted('ashHound'), spiritHealer: painted('spiritHealer'), hawkRider: painted('hawkRider'), ramBearer: painted('ramBearer'), stormcaller: painted('stormcaller') };
