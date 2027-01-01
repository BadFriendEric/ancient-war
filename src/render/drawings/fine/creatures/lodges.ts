// The lodges of the special units and the Stormcaller. None of them is a tent: each looks like whoever lives there. The
// doorstep is at 0,0, they are about as wide as other lodges, and everything repeats every two seconds.
import type { SpecialType } from '../../../../sim';
import { beakedSkull, boulder, cloud, monolith } from '../parts';
import { blob, BONE, both, Brush, CLOTHS, curve, cycle, DARK, disc, luck, mix, OLD_BONE, type Point, tube, wave, WOOD } from '../brush';
import { bolt } from '../figures';
import { doorway, tent, torch } from '../lodges';
import { drop, lily, spiral } from './flora';
import { houndHead } from './hound';
import { hookedSkull, PLUME, wing } from './parts';

const { fire: FIRE, water: WATER, earth: EARTH, air: AIR } = CLOTHS;
type Lodge = (brush: Brush, time: number) => void;
const sway = (time: number, k: number) => Math.sin(time * Math.PI + k) * 4;

// ---------- Ash Hounds ----------

const SOOT = { light: '#8f868d', main: '#5d525d', dark: '#2c222e' };

/** A hole in the ash with eyes in it. */
function den(brush: Brush, x: number, w: number, h: number, time: number, k: number): void {
  const hole = (size: number) => blob([[x - w * size, 10], [x - w * 0.9 * size, -h * 0.62 * size], [x, -h * size], [x + w * 0.9 * size, -h * 0.62 * size], [x + w * size, 10]], 7);
  brush.fill(hole(1.24), SOOT.light, { to: SOOT.dark, axis: [x, -h, x, 10], size: 0.5 });
  brush.light(hole(1), '#140c16');
  brush.light(disc(x, 8, w * 0.8, 9), FIRE.glow[2], '#140c16', [x, 12, x, -4]);
  // Blinks once in every round, each den at its own moment.
  if (cycle(time / 2, k) > 0.05) brush.eyes([[x - w * 0.28, -h * 0.42, 8], [x + w * 0.3, -h * 0.42, -8]], 9, 1, FIRE.glow, FIRE.halo);
}

/** A heap of ash and burnt ribs that still glows inside, with three dens. */
const kennel: Lodge = (brush, time) => {
  brush.ground(170, 26);
  for (const [x, top, lean] of [[-122, -128, 34], [-74, -186, 30], [78, -186, -30], [126, -128, -34]] as const) {
    const rib: Point[] = [[x, 8], [x * 1.16, top * 0.5], [x * 1.02, top * 0.88], [x + lean * 1.5, top * 1.12]];
    brush.fill(tube(rib, [25, 22, 16, 2.5]), '#3a2a34', { size: 0.7 });
    brush.crack(curve(rib, 3).slice(1, 7), 4.5, FIRE.glow);
  }
  ([[-46, -126, 60, 66], [42, -128, 62, 70], [0, -148, 78, 104]] as const).forEach(([x, y, w, h], i) => { brush.fire(x, y, w, h, time + i * 0.33, 0, { light: 0.3, sparks: 3 }); });
  brush.fill(blob([[-164, 10], [-146, -48], [-100, -104], [-44, -140], [6, -152], [60, -136], [110, -98], [150, -44], [166, 10]], 7), SOOT.main, {
    to: SOOT.dark, axis: [30, -150, -20, 10],
    inside: () => {
      // Layers of ash that slid down.
      for (const [y, color] of [[-112, SOOT.light], [-78, '#746974'], [-40, '#665b66']] as const) brush.light(blob([[-170, y - 46], [170, y - 46], [176, y + 6], [110, y - 12], [66, y + 10], [20, y - 8], [-24, y + 12], [-74, y - 8], [-120, y + 10], [-176, y]], 7), color, SOOT.main, [0, y - 30, 0, y + 12]);
      for (const p of [[[-132, -28], [-112, -58], [-92, -62], [-74, -92]], [[128, -30], [112, -60], [90, -70], [84, -96]], [[-36, -136], [-30, -112], [-44, -98]], [[40, -138], [46, -116], [34, -104]]] as Point[][]) brush.crack(p, 7, FIRE.glow);
    },
  });
  den(brush, -100, 27, 50, time, 0.35);
  den(brush, 104, 27, 50, time, 0.72);
  doorway(brush, 44, 84, time, FIRE.glow, '#3a1218');
  // The pack's oldest skull hangs over the door, and its jaw moves with the heat.
  brush.at([-20, -106], 0, () => { houndHead(brush, { gape: 3 + wave(time) * 2, time, fire: 1 }); }, 1.42);
  for (const [x, y, turn, long] of [[-62, 14, 0.2, 34], [-30, 20, -0.4, 26], [64, 16, -0.15, 36]] as const) brush.at([x, y], turn, () => { brush.fill(tube([[-long / 2, 0], [long / 2, 0]], [6, 6]), BONE, { to: OLD_BONE, axis: [0, -5, 0, 5], size: 0.3 }); for (const end of [-1, 1]) for (const dy of [-4, 4]) brush.light(disc((end * long) / 2, dy, 5), BONE); });
  // Ash in the wind.
  for (let i = 0; i < 8; i++) { const up = cycle(time / 2, i / 8); brush.faint(Math.sin(up * Math.PI) * 0.7, () => { brush.light(disc((luck(i) - 0.5) * 190 - up * 46, -130 - up * 120, 4 + luck(i + 4) * 4), i % 3 ? '#b8afb5' : FIRE.glow[1]); }); }
};

// ---------- The Spirit Healer ----------

const leafAt = (brush: Brush, at: Point, turn: number, long: number, wide: number, light: number): void => {
  brush.at(at, turn, () => {
    brush.fill(blob([[0, 0], [long * 0.35, -wide], [long * 0.78, -wide * 0.6], [long, 0], [long * 0.72, wide * 0.7], [long * 0.3, wide]], 7), mix(EARTH.main, '#c4e86a', light), {
      to: EARTH.dark, axis: [long, 0, 0, 0], size: 0.6,
      inside: () => { brush.stroke([[0, 0], [long * 0.94, 0]], EARTH.deep, 3, 0.5); for (const k of [0.3, 0.5, 0.7]) for (const s of [-1, 1]) brush.stroke([[long * k, 0], [long * (k + 0.16), s * wide * 0.7]], EARTH.deep, 2, 0.35); },
    });
  });
};

/** A house of leaves over a spring, under a fern that holds a great drop. */
const springHouse: Lodge = (brush, time) => {
  brush.light(disc(0, 8, 172, 27), '#175fc4');
  brush.light(disc(0, 7, 162, 22), WATER.glow[2]);
  for (const k of [0, 0.5]) { const grow = cycle(time / 2, k); brush.faint(1 - grow, () => { brush.g.lineWidth = 3.4; brush.g.strokeStyle = '#d8f7ff'; brush.g.stroke(disc(0, 8, 70 + grow * 88, 10 + grow * 13)); }); }
  // The stem of the fern comes out of the back of the house, and rolls up above the door.
  const tip: Point = [24 + sway(time, 1) * 0.6, -262 + sway(time, 0) * 0.5];
  const roll = spiral(tip, 46, 1.2, Math.PI, 1, 14);
  const stem: Point[] = [[-96, -30], [-84, -140], [-46, -222], ...roll];
  for (const [x, y, turn, long] of [[-88, -112, 2.9, 44], [-74, -166, 2.6, 46], [-52, -214, 2.3, 40], [-80, -140, 0.2, 34], [-62, -192, -0.3, 34]] as const) leafAt(brush, [x, y], turn + sway(time, x) * 0.012, long, 11, 0.5);
  brush.fill(tube(stem, stem.map((_, i) => 24 - i * 1.15)), '#c4e86a', { to: EARTH.mid, axis: [30, -300, -90, -40], size: 0.6 });
  for (const [side, long] of [[-1, 138], [1, 138]] as const) for (const [k, light] of [[0.15, 0.1], [0.55, 0.3]] as const) leafAt(brush, [side * 30, 8], side < 0 ? Math.PI + 0.35 + k : -0.35 - k, long, 30, light);
  // Leaves lie over each other like the tiles of a roof.
  brush.fill(blob([[-122, 8], [-116, -60], [-76, -122], [0, -152], [78, -122], [118, -60], [126, 8]], 7), EARTH.mid, { to: EARTH.deep, axis: [0, -150, 0, 8] });
  const rows = [[7, 118, -26, 44], [6, 100, -62, 46], [5, 74, -96, 46], [3, 36, -128, 44]] as const;
  rows.forEach(([count, r, y, long], row) => { for (let i = 0; i < count; i++) { const q = i / (count - 1) - 0.5; leafAt(brush, [q * 2 * r, y - (1 - Math.abs(q) * 2) * 16], Math.PI / 2 - q * 0.7 + sway(time, i + row) * 0.008, long, 19, (i + row) % 3 === 0 ? 0.75 : 0.2 + 0.1 * (i % 2)); } });
  // Water runs down both sides of the door.
  both((side) => { brush.stream([[side * 64, -102], [side * 74, -60], [side * 70, -24], [side * 78, 8]], [9, 13, 15, 20], time + (side > 0 ? 0.5 : 0), 3); brush.foam([[side * 68, 10, 7], [side * 82, 11, 8], [side * 92, 9, 5]]); });
  doorway(brush, 44, 82, time, ['#f4fffb', '#8ff0d0', '#2f9fd0'], '#123a5c');
  for (const s of [-1, 1]) { const arch = spiral([s * 60, -70], 15, 1.1, s < 0 ? 0 : Math.PI, s, 10); brush.fill(tube([[s * 50, 10], [s * 52, -40], ...arch], [12, 11, ...arch.map((_, i) => 10 - i * 0.6)]), BONE, { to: OLD_BONE, axis: [0, -90, 0, 10], size: 0.4 }); }
  lily(brush, [0, -88], 1.15, 0.85);
  const hang = roll.at(-1) ?? tip;
  brush.stroke([hang, [hang[0], hang[1] + 20]], '#c8f2ff', 3);
  drop(brush, [hang[0], hang[1] + 46], 27, time);
  for (const [x, y, size] of [[-132, 14, 0.82], [128, 16, 0.94], [-98, 24, 0.6]] as const) { brush.light(disc(x, y + 1, 24 * size, 7 * size), EARTH.light); lily(brush, [x, y], size, 0.8 + wave(time, x) * 0.1); }
};

// ---------- Hawk Riders ----------

/** A rock that stands alone, with a nest on top, and a hawk in it that looks around. */
const eyrie: Lodge = (brush, time) => {
  brush.ground(150, 24);
  monolith(brush, [-74, 4], 76, 128, 14, { dark: 0.24 });
  monolith(brush, [82, 4], 74, 110, -14, { dark: 0.3 });
  monolith(brush, [4, 8], 132, 214, 4, { dark: 0.08 });
  // Ropes and ladders for those who can't fly.
  for (const s of [-1, 1]) brush.stroke([[70 + s * 10, 8], [60 + s * 9, -168]], '#c98a4a', 4.5);
  for (let i = 0; i < 9; i++) brush.stroke([[59 - i * 1.1, -4 - i * 19], [80 - i * 1.1, -4 - i * 19]], WOOD, 5.5);
  // Long streamers show where the wind blows.
  for (const [x, y, color, to, k] of [[-66, -186, FIRE.main, FIRE.dark, 0], [84, -184, AIR.main, AIR.dark, 1]] as const) { const s = x < 0 ? -1 : 1; brush.fill(tube([[x, y], [x + s * 30, y + 8 + sway(time, k)], [x + s * 62, y + 4 + sway(time, k + 1.3) * 1.4], [x + s * 92, y + 15 + sway(time, k + 2.6) * 2]], [13, 15, 12, 2]), color, { to, axis: [x, y, x + s * 90, y], size: 0.4 }); }
  // The far side of the nest, the hawk, and the near side.
  const twig = (i: number, y: number, color: string) => { const q = (i / 10 - 0.5) * 2; const long = 46 + luck(i + y) * 26; brush.at([q * 82, y - q * q * 15], q * 0.55 + (luck(i * 3 + y) - 0.5) * 0.9, () => { brush.fill(tube([[-long / 2, 0], [long / 2, 0]], [9, 5]), color, { size: 0.35 }); }); };
  for (let i = 0; i < 11; i++) twig(i, -214, '#5a3a2c');
  const look = Math.sin(time * Math.PI) * 0.1;
  wing(brush, [-12, -236], [-74, -42], [-34, 40], { wide: 20, count: 8 });
  brush.fill(tube([[-16, -206], [-8, -244], [8, -270]], [66, 54, 44]), PLUME.main, { to: PLUME.mid, axis: [8, -270, -10, -206] });
  for (const [x, y] of [[-26, -232], [-8, -226], [10, -232], [-16, -250], [4, -250]] as const) brush.light(blob([[x - 9, y - 6], [x + 9, y - 6], [x + 7, y + 7], [x, y + 13], [x - 7, y + 7]], 7), x === -8 ? FIRE.main : PLUME.light);
  brush.at([6, -274], look, () => { for (const [a, long] of [[-2.5, 52], [-2.8, 60], [-3.1, 50]] as const) brush.feather([-10, 0], [-10 + Math.cos(a) * long, Math.sin(a) * long + sway(time, a) * 0.5], 17, a === -2.8 ? FIRE.main : PLUME.main, a === -2.8 ? FIRE.dark : PLUME.mid, a === -2.8 ? PLUME.hot : undefined); brush.at([-6, 46], 0, () => { hookedSkull(brush, 2 + Math.max(0, Math.sin(time * Math.PI - 1)) * 6); }); });
  for (let i = 0; i < 11; i++) twig(i, -190, '#7a4e34');
  for (let i = 0; i < 11; i++) twig(i, -202, i % 3 ? '#9a6844' : '#c99a63');
  for (let i = 0; i < 11; i++) twig(i, -176, i % 2 ? '#6b4530' : '#8f5a34');
  for (const [x, y, a] of [[-70, -184, 2.3], [-44, -172, 1.9], [44, -172, 1.3], [76, -186, 0.8]] as const) brush.feather([x, y], [x + Math.cos(a) * 42 + sway(time, x) * 0.6, y + Math.sin(a) * 42], 14, x < 0 ? PLUME.main : FIRE.main, x < 0 ? PLUME.dark : FIRE.dark, PLUME.tip);
  doorway(brush, 42, 78, time, FIRE.glow);
  brush.fill(blob([[-60, -52], [-44, -84], [0, -98], [46, -84], [64, -50], [34, -62], [0, -70], [-32, -62]], 9), AIR.mid, { to: AIR.deep, axis: [0, -96, 0, -50], size: 0.6 });
  [-50, -30, -9, 13, 34, 54].forEach((x, i) => { brush.feather([x, -66 + Math.abs(x) * 0.2], [x * 1.08 + sway(time, i) * 0.5, -36 + Math.abs(x) * 0.12], 14, i % 2 ? AIR.light : FIRE.light, i % 2 ? AIR.mid : FIRE.mid); });
  for (const [x, y, r] of [[-120, 8, 18], [-50, 15, 11], [118, 8, 19]] as const) boulder(brush, [x, y], r);
  torch(brush, -94, time, 0.2, 58, 20, 34);
};

// ---------- The Moss Ram ----------

/** A hill with moss in curls. Two great horns guard the way into it. */
const ramHill: Lodge = (brush, time) => {
  brush.ground(178, 28);
  for (const [x, y, w, h, lean] of [[-58, -112, 42, 84, -10], [6, -138, 50, 112, 2], [66, -112, 44, 78, 14]] as const) monolith(brush, [x, y], w, h, lean, { crack: FIRE.glow, dark: 0.12 });
  brush.fill(blob([[-166, 12], [-154, -56], [-104, -124], [-30, -156], [38, -156], [110, -122], [156, -54], [168, 12]], 7), EARTH.mid, { to: EARTH.deep, axis: [20, -150, -20, 12] });
  const breath = wave(time) * 1.4;
  const rows = [[7, 138, -12, 31, 0], [7, 126, -46, 31, 0.3], [6, 102, -82, 31, 0.6], [4, 64, -118, 31, 0.95]] as const;
  rows.forEach(([count, r, y, size, light], row) => {
    for (let i = 0; i < count; i++) {
      const q = (i / (count - 1) - 0.5) * 2;
      const at: Point = [q * r, y - (1 - q * q) * 20 - breath * row * 0.5];
      const color = mix(EARTH.mid, '#b9dd62', light * 0.8 + (i % 2) * 0.14);
      brush.at(at, (i % 3) * 0.3 - 0.3, () => {
        brush.fill(blob([[-size, 0], [-size * 0.66, -size * 0.8], [0, -size], [size * 0.76, -size * 0.7], [size, 0], [size * 0.7, size * 0.76], [0, size * 1.06], [-size * 0.8, size * 0.7]], 6), color, { to: mix(color, EARTH.deep, 0.5), axis: [0, -size, 0, size], size: 0.7 });
        brush.stroke(spiral([0, 2], size * 0.62, 1.25, 0.6, i % 2 ? 1 : -1, 12), mix(color, EARTH.deep, 0.62), 4, 0.75);
      });
    }
  });
  for (const [x, y] of [[-112, -62], [-76, -102], [84, -100], [118, -58], [-134, -22], [138, -18]] as const) { brush.halo(x, y, 22, 0.35 + wave(time, x) * 0.12, FIRE.halo); brush.crack(curve([[x - 12, y - 4], [x - 3, y + 4], [x + 4, y - 2], [x + 13, y + 4]], 3), 6, FIRE.glow); }
  for (const [x, y, size] of [[-92, -126, 0.42], [30, -160, 0.46], [102, -122, 0.4]] as const) lily(brush, [x, y], size, 0.9);
  doorway(brush, 50, 88, time, FIRE.glow, '#2a1a1e');
  both((side) => {
    const roll = spiral([side * 88, -48], 46, 1.15, side < 0 ? -0.5 : Math.PI + 0.5, side < 0 ? -1 : 1, 16);
    brush.horn([[side * 26, -98], [side * 50, -106], ...roll], [20, 28, ...roll.map((_, i) => 32 - i * 1.75)], { rings: 9 });
  });
  // The hill is its face: a brow of bone, and two eyes over the door.
  brush.fill(blob([[-48, -92], [-62, -120], [-40, -148], [0, -158], [42, -148], [64, -120], [50, -92], [24, -100], [0, -96], [-24, -100]], 7), BONE, { to: OLD_BONE, axis: [0, -158, 0, -92], size: 0.8, inside: () => { brush.crack([[4, -160], [-4, -142], [6, -128], [-2, -108]], 6.5, FIRE.glow); brush.stroke([[-20, -152], [-14, -138], [-22, -128]], '#a87c52', 2.4, 0.8); } });
  both((side) => { brush.light(blob([[side * 14, -112], [side * 28, -128], [side * 48, -126], [side * 50, -114], [side * 34, -106]], 7), DARK); });
  brush.eyes([[-32, -117, 11], [34, -117, -11]], 11 + wave(time) * 1.5, 1, FIRE.glow, FIRE.halo);
  for (const [x, y, r] of [[-152, 12, 18], [-62, 20, 12], [66, 20, 13], [154, 12, 19]] as const) boulder(brush, [x, y], r);
};

// ---------- The Stormcaller ----------

/** Its tent floats on a thundercloud, held by ropes. Lightning feeds the rods below. */
const stormLodge: Lodge = (brush, time) => {
  const float = wave(time) * 5;
  const up = -104 + float;
  brush.ground(150, 22);
  brush.light(disc(0, 8, 104, 14), '#0c0a18');
  for (const [x, h] of [[-112, 74], [-44, 46], [48, 46], [114, 74]] as const) {
    boulder(brush, [x, 4], 17, { dark: 0.3, moss: false, crack: FIRE.glow });
    brush.horn([[x, 2], [x * 1.03, -h * 0.5], [x, -h]], [11, 9, 2.5], { rings: 2, dark: '#a9835c' });
    const beat = Math.sin(time * Math.PI * 2 + x);
    brush.halo(x, -h, 15 + beat * 3, 0.5, '#ffd76a');
    brush.light(disc(x, -h, 5), '#fff3b8');
  }
  // One at a time, and never as a flash: each stays for a quarter of a second.
  const step = Math.floor(time * 4) % 8;
  const strike = ([[-112, -74], null, [48, -46], null, [114, -74], null, [-44, -46], null] as const)[step];
  if (strike) bolt(brush, [strike[0] * 0.72, up + 26], strike, 7, step);
  for (const [x, tx] of [[-146, -104], [146, 108]] as const) { brush.stroke(curve([[x, 10], [(x + tx) / 2 + sway(time, x) * 0.5, up * 0.45 + 8], [tx, up - 2]]), '#c98a4a', 5); brush.fill(tube([[x, 16], [x - Math.sign(x) * 5, -10]], [11, 9]), WOOD, { size: 0.4 }); }
  brush.at([0, up], 0, () => {
    cloud(brush, [0, 10], 1.72, time, 0.62);
    brush.at([0, -24], 0, () => {
      tent(brush, time, { hides: ['#a9bfd4', '#66809c', '#d3e3ee'], low: ['#566f8c', '#3a4f6c', '#7f9ab4'], patch: '#ffb35c', seams: ['#ffe08a', '#33435f'], hem: { ...FIRE, main: '#33435f', dark: '#222c44', light: '#ffb02c' }, teeth: ['#ffe08a', '#e4482a'], awning: ['#3f5674', '#26364e'], glow: FIRE.glow });
      brush.at([-22, -58], 0, () => { for (const [x, y, hot] of [[-28, -106, 0], [-54, -94, 1], [-68, -72, 0], [-66, -46, 1]] as const) brush.feather([-8, -52], [x * 0.9 + sway(time, x) * 0.5, y * 0.9], 18, hot ? FIRE.main : AIR.light, hot ? FIRE.dark : AIR.mid, hot ? undefined : FIRE.light); beakedSkull(brush, { lit: FIRE.glow[1], marks: FIRE.glow }); }, 1.3);
    }, 0.76);
    cloud(brush, [-58, 20], 0.86, time + 0.5, 0.5);
    cloud(brush, [66, 22], 0.8, time + 1.2, 0.56);
  });
};

const LODGES: Record<SpecialType | 'stormcaller', Lodge> = { ashHound: kennel, spiritHealer: springHouse, hawkRider: eyrie, ramBearer: ramHill, stormcaller: stormLodge };

export function drawSpecialLodge(g: CanvasRenderingContext2D, type: SpecialType | 'stormcaller', time: number): void {
  LODGES[type](new Brush(g), time);
}
