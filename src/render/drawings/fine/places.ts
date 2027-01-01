// The places that every village has, in version 2: strongholds, the champion's lodge, the great lodge where gatherers
// evolve, the altar and an empty plot. Each stands where version 1 does. Everything repeats every two seconds.
import type { ElementType } from '../../../sim';
import { FOUR, GOLD, type Tribe } from '../drawFigure';
import type { Brewing } from '../evolving';
import { drawIcon } from '../icons';
import { blob, BONE, both, Brush, CLOTHS, curve, cycle, DARK, disc, furry, type Glow, mix, OLD_BONE, type Point, poly, TAU, tube, wave, WOOD } from './brush';
import { beastHead } from './figures';
import { doorway, stitches, tent, TRIBE_CLOTH, tribeSign } from './lodges';
import { boulder, funnel, motes, STONE } from './parts';

const { earth: EARTH } = CLOTHS;
const swaying = (time: number) => (k: number) => Math.sin(time * Math.PI + k) * 4;

/** Bone with light from above. */
const bony = (brush: Brush, path: Path2D, top: number, bottom: number, inside?: () => void) => {
  brush.fill(path, BONE, { to: OLD_BONE, axis: [0, top, 0, bottom], shade: 0.34, ...(inside === undefined ? {} : { inside }) });
};

// ---------- Strongholds ----------

/** Your stronghold or the enemy's. About 420 wide. */
export function drawFineStronghold(g: CanvasRenderingContext2D, tribe: Tribe, time: number): void {
  const brush = new Brush(g);
  const sway = swaying(time);
  const c = TRIBE_CLOTH[tribe];
  brush.ground(222, 32, 12);
  // Towers of lashed logs, with banners and fires.
  both((side) => {
    const x = side * 172;
    for (const dx of [-21, 21, 0]) brush.fill(tube([[x + dx, 14], [x + dx * 0.9, -110], [x + dx * 0.8, -236]], [23, 21, 19]), dx === 0 ? '#a06a42' : '#7c4d30', { to: '#4a2d28', axis: [0, -236, 0, 14] });
    for (const y of [-20, -34, -62]) brush.fill(tube([[x - 33, y], [x, y + 5], [x + 33, y]], [8, 8, 8]), '#c99a63', { size: 0.4 });
    // A platform of bone.
    bony(brush, poly([[x - 42, -234], [x + 42, -234], [x + 32, -262], [x - 32, -262]]), -262, -232, () => { for (const dx of [-24, -8, 8, 24]) brush.stroke([[x + dx, -264], [x + dx * 1.2, -230]], '#a87c52', 2.4, 0.7); });
    for (const dx of [-30, -10, 10, 30]) brush.fang(x + dx, -236, 6, 17, 0);
    const s = sway(side);
    brush.fill(poly([[x - 28, -214], [x + 28, -214], [x + 26 + s, -96], [x + 13 + s, -84], [x + s, -70], [x - 13 + s, -84], [x - 26 + s, -96]]), c.main, {
      to: c.dark, axis: [0, -214, 0, -70],
      inside: () => {
        brush.light(poly([[x - 40, -216], [x + 40, -216], [x + 40, -200], [x - 40, -200]]), c.light);
        for (let i = 0; i < 5; i++) brush.light(poly([[x - 30 + i * 12, -200], [x - 24 + i * 12, -188], [x - 18 + i * 12, -200]]), c.light);
        brush.stroke([[x - 30 + s, -112], [x + s, -88], [x + 30 + s, -112]], c.light, 5);
      },
    });
    brush.fill(tube([[x - 34, -214], [x + 34, -214]], [8, 8]), WOOD, { size: 0.4 });
    tribeSign(brush, [x + s * 0.5, -148], 17, tribe);
    brush.fire(x, -256, 44, 66, time + (side > 0 ? 0.5 : 0), s, { light: 0.4 });
  });
  // The great hall.
  for (const [x, lean] of [[-78, -30], [78, 30]] as const) brush.horn([[x, -120], [x * 1.12, -230], [x * 0.7 - lean * 0.4, -316]], [18, 15, 2.5], { rings: 0, dark: '#b8926a' });
  brush.fill(blob([[-160, 14], [-152, -110], [-88, -224], [0, -264], [88, -224], [152, -110], [160, 14]], 7), c.main, {
    to: c.dark, axis: [40, -250, -30, 14],
    inside: () => {
      brush.light(blob([[-170, 20], [-160, -110], [-92, -232], [-70, -190], [-92, -90], [-100, 20]], 8), c.mid, c.deep, [-90, -220, -130, 14]);
      brush.light(blob([[92, -232], [160, -110], [170, 20], [108, 20], [98, -90], [72, -190]], 8), c.light, c.main, [90, -220, 130, 14]);
      brush.light(blob([[-44, -200], [0, -270], [44, -200], [58, -76], [-58, -76]], 8), c.dark, c.deep, [0, -260, 0, -80]);
      brush.light(poly([[-128, -100], [-86, -124], [-70, -76], [-112, -56]]), '#c98a55');
      for (const line of [[[-128, -100], [-86, -124]], [[-70, -76], [-112, -56]]] as Point[][]) stitches(brush, line, c.deep);
      stitches(brush, [[-76, -196], [-92, -90], [-100, 10]], c.light);
      stitches(brush, [[76, -196], [98, -90], [108, 10]], c.deep);
      // A painted hem.
      brush.light(poly([[-180, 16], [-180, -26], [180, -26], [180, 16]]), '#f0c96a', '#a8713a', [0, -26, 0, 14]);
      for (let i = 0; i < 16; i++) brush.light(poly([[-176 + i * 23, 14], [-164 + i * 23, -16], [-152 + i * 23, 14]]), i % 2 ? '#fdf3dc' : c.dark);
      brush.stroke([[-180, -26], [180, -26]], '#fff0b8', 4);
    },
  });
  for (const [x, top] of [[-144, -212], [-106, -280], [106, -280], [144, -212]] as const) {
    brush.horn([[x, 16], [x * 1.14, top * 0.5], [x * 0.9, top * 0.92], [x * 0.5, top * 1.1]], [23, 20, 15, 2.5], { rings: 1 });
    for (const y of [-30, -40]) brush.fill(tube([[x * 1.06 - 12, y], [x * 1.06 + 12, y - 2]], [7, 7]), '#8a5638', { size: 0.35 });
  }
  brush.light(poly([[-62, 16], [-56, -72], [0, -100], [56, -72], [62, 16]]), DARK);
  doorway(brush, 52, 88, time, GOLD, '#8a4a1c');
  // Steps to the gate.
  for (const [w, y, color] of [[66, 16, '#b7ad9c'], [82, 24, '#968d80']] as const) brush.fill(poly([[-w, y + 8], [-w + 4, y], [w - 4, y], [w, y + 8]]), color, { size: 0.35 });
  // An invented beast watches the gate.
  both((side) => {
    brush.horn([[side * 46, -178], [side * 114, -196], [side * 140, -258], [side * 114, -304]], [36, 28, 16, 2.5], { rings: 3 });
    brush.fill(tube([[side * 62, -186], [side * 76, -189]], [36, 34]), c.light, { size: 0.5 });
  });
  bony(brush, poly([[-68, -178], [-50, -228], [0, -248], [50, -228], [68, -178], [40, -138], [24, -98], [0, -88], [-24, -98], [-40, -138]]), -248, -88, () => {
    brush.light(poly([[-14, -250], [14, -250], [16, -180], [8, -92], [-8, -92], [-16, -180]]), '#fffaf0');
    both((side) => {
      brush.light(poly([[side * 70, -176], [side * 48, -164], [side * 42, -138], [side * 26, -98], [side * 60, -120]]), '#c79d6c');
      brush.stroke([[side * 44, -230], [side * 34, -212], [side * 42, -202]], '#a87c52', 2.6, 0.8);
      brush.stroke([[side * 30, -148], [side * 24, -130], [side * 28, -120]], '#a87c52', 2.6, 0.8);
    });
  });
  both((side) => {
    brush.fang(side * 28, -118, 9, 46, side * -0.3);
    brush.light(poly([[side * 52, -192], [side * 14, -172], [side * 19, -146], [side * 44, -154]]), DARK);
    brush.halo(side * 32, -168, 26, 0.7, '#ffb02c');
    brush.light(poly([[side * 44, -182], [side * 20, -169], [side * 23, -154], [side * 38, -160]]), GOLD[2]);
    brush.light(poly([[side * 38, -176], [side * 25, -168], [side * 27, -159], [side * 34, -163]]), GOLD[1]);
    bony(brush, poly([[side * 6, -184], [side * 26, -198], [side * 60, -206], [side * 56, -194], [side * 28, -184], [side * 10, -174]]), -206, -174);
    brush.light(poly([[side * 5, -122], [side * 14, -110], [side * 4, -101]]), DARK);
  });
  brush.crack(tribe === 0 ? curve([[-26, -226], [-14, -212], [0, -206], [14, -212], [26, -226]]) : [[-28, -228], [-16, -210], [-8, -222], [0, -204], [8, -222], [16, -210], [28, -228]], 9, c.glow);
  // A fence of sharpened stakes.
  for (const x of [-220, -201, -138, -118, 118, 138, 201, 220]) {
    const high = 48 + (Math.abs(x) % 3) * 6;
    brush.fill(poly([[x - 9, 22], [x - 8, -high + 22], [x + 1, -high], [x + 9, -high + 22], [x + 9, 22]]), '#c79a6a', { to: '#6b4430', axis: [0, -high, 0, 22], size: 0.5, inside: () => { brush.light(poly([[x - 12, -high - 4], [x + 12, -high - 4], [x + 12, -high + 18], [x - 12, -high + 18]]), '#ecd2a4'); } });
  }
  both((side) => { brush.fill(tube([[side * 108, -4], [side * 128, 0], [side * 148, -4]], [7, 7, 7]), '#8a5638', { size: 0.35 }); brush.fill(tube([[side * 192, -4], [side * 210, 0], [side * 229, -4]], [7, 7, 7]), '#8a5638', { size: 0.35 }); });
}

// ---------- The champion's lodge ----------

/** The beast itself looks out over the door, and there is a banner for each element. */
export function drawFineChampionLodge(g: CanvasRenderingContext2D, time: number): void {
  const brush = new Brush(g);
  const sway = swaying(time);
  brush.ground(196, 26);
  FOUR.forEach((name, i) => {
    const x = [-178, -146, 146, 178][i] ?? 0;
    const side = Math.sign(x);
    const c = CLOTHS[name];
    const high = Math.abs(x) > 160 ? 128 : 152;
    brush.fill(tube([[x, 14], [x, -70], [x, -high - 6]], [10, 9, 7]), WOOD, { size: 0.5 });
    const p: Point[] = [[x, -high], [x + side * 36, -high + 6 + sway(i)], [x + side * 30 + sway(i), -high + 74], [x + side * 14, -high + 60 + sway(i + 1)], [x, -high + 74]];
    brush.fill(poly(p), c.main, { to: c.dark, axis: [0, -high, 0, -high + 74], size: 0.6, inside: () => { brush.stroke([[x, -high + 8], [x + side * 40, -high + 14 + sway(i)]], c.light, 5); } });
    brush.at([x + side * 16 + sway(i) * 0.4, -high + 36], 0, () => { drawIcon(g, name); }, 0.9);
    brush.fang(x, -high - 2, 6, -20, 0);
  });
  tent(brush, time, {
    hides: ['#6a4180', '#452a58', '#8a5c9c'], low: ['#38214a', '#27153a', '#583670'], patch: '#c98a55', seams: ['#ffd27a', '#1f1030'],
    hem: { ...EARTH, main: '#e0a53c', light: '#fff0b8', dark: '#8a5420' }, teeth: ['#fdf3dc', '#452a58'], awning: ['#4a2d60', '#2a1840'], glow: GOLD, size: 1.1,
  });
  // Fur over the door.
  brush.fill(furry([[-72, -58], [-56, -92], [0, -108], [56, -92], [74, -56], [40, -66], [0, -72], [-40, -66]], 13, [0, 0.7], 3), '#6d4680', { to: '#331d47', axis: [0, -104, 0, -50], size: 0.8 });
  // Champion and beast are one, so its head is the same on both sides of the river, but golden.
  brush.at([-26, -72], 0, () => { beastHead(brush, { action: 'idle', phase: 0 }, sway, GOLDEN, [0, 0]); }, 1.42);
  motes(brush, time, 5, 180, -40, 130, [GOLD[1], GOLD[2]], 4);
}
/** Your own light, because only you see your champion's lodge. */
const GOLDEN: Tribe = 0;

// ---------- An empty plot ----------

export function drawFinePlot(g: CanvasRenderingContext2D): void {
  const brush = new Brush(g);
  brush.light(disc(0, -28, 156, 66), '#5a4632');
  brush.light(disc(0, -30, 146, 58), '#8a6a48');
  brush.light(disc(0, -26, 128, 48), '#b58d60', '#9a744c', [0, -74, 0, 22]);
  // Trodden earth, tufts of grass, and the marks of a lodge that could stand here.
  const { g: canvas } = brush;
  canvas.setLineDash([16, 13]);
  canvas.lineWidth = 5;
  canvas.strokeStyle = '#ecd2a4';
  canvas.stroke(disc(0, -27, 98, 35));
  canvas.setLineDash([]);
  for (const [x, y, w] of [[-52, -44, 24], [44, -10, 28], [18, -52, 18], [-24, -14, 20]] as const) brush.light(disc(x, y, w, w * 0.28), '#a27c52');
  brush.stroke([[-24, -30], [24, -26]], '#7c5a3a', 7);
  brush.stroke([[-20, -20], [20, -36]], '#8f6a44', 7);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU + 0.1;
    if (Math.abs(Math.sin(a) - 1) < 0.08) continue;
    boulder(brush, [Math.cos(a) * 146, -30 + Math.sin(a) * 58], 13 + (i % 3) * 3, { moss: i % 2 === 0 });
  }
  both((side) => {
    const x = side * 120;
    brush.fill(tube([[x, 0], [x + side * 2, -50], [x, -96]], [13, 11, 9]), WOOD, { size: 0.5 });
    for (const y of [-22, -30]) brush.fill(tube([[x - 7, y], [x + 8, y - 1]], [6, 6]), '#c99a63', { size: 0.3 });
    brush.fill(poly([[x, -94], [x - side * 36, -80], [x - side * 24, -76], [x - side * 34, -64], [x, -62]]), '#ffd25c', { to: '#d5862a', axis: [x, 0, x - side * 36, 0], size: 0.5 });
    brush.fang(x, -92, 6, -18, 0);
  });
  brush.stroke(curve([[-118, -66], [-60, -84], [0, -90], [60, -84], [118, -66]]), '#c99a63', 3.4, 0.9);
  for (const x of [-78, -42, 0, 42, 78]) { const y = -89 + (x / 118) ** 2 * 22; brush.light(poly([[x - 6, y], [x + 6, y], [x, y + 14]]), x % 4 === 0 ? '#e4602f' : '#fdf3dc'); }
}

// ---------- The great lodge. The Spirit Tree replaced it, and only mockups still show it ----------

/** A sleeping beast, as wide as a lodge. Its eyes open while someone evolves inside. */
export function drawFineGreatLodge(g: CanvasRenderingContext2D, brewing: Brewing | null, time: number, roar = 0): void {
  const brush = new Brush(g);
  const glow: Glow = brewing === null ? GOLD : CLOTHS[brewing.learned[0]].glow;
  const other: Glow = brewing === null ? GOLD : CLOTHS[brewing.learned[1] ?? brewing.learned[0]].glow;
  const halo = brewing === null ? '#ffc060' : CLOTHS[brewing.learned[0]].halo;
  const power = brewing?.power ?? 0;
  brush.ground(194, 28);
  // A mossy back behind an enormous skull. It breathes in its sleep.
  const breath = Math.sin(time * Math.PI) * 3;
  brush.fill(furry([[-178, 12], [-184, -84], [-112, -178 - breath], [10, -208 - breath], [122, -172 - breath], [180, -82], [176, 12]], 13, [0, 0.6], 4), '#8a6a58', {
    to: '#4a3440', axis: [0, -200, 0, 12],
    inside: () => { for (const [x, y] of [[-150, -60], [-140, -30], [-158, -14], [146, -64], [154, -30], [138, -10]] as const) brush.stroke(curve([[x, y - 12], [x + 3, y], [x - 2, y + 13]]), '#3a2834', 4, 0.6); },
  });
  brush.fill(blob([[-186, -80], [-150, -140 - breath], [-110, -182 - breath], [10, -213 - breath], [120, -177 - breath], [160, -132], [178, -86], [150, -104], [130, -98], [104, -134], [70, -128], [30, -154], [-20, -136], [-60, -140], [-100, -112], [-130, -122], [-160, -88]], 7), EARTH.light, { to: EARTH.dark, axis: [0, -210, 0, -90] });
  for (const [x, y, c] of [[-134, -140, 0], [-60, -172, 1], [46, -180, 2], [136, -134, 0]] as const) for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; brush.light(disc(x + Math.cos(a) * 5, y - breath + Math.sin(a) * 4, 3.8), ['#fff3c4', '#ffb35c', '#ffd6e8'][c] ?? '#ffffff'); }
  const shake = power > 0.9 ? Math.sin(time * TAU * 6) * 3 : 0;
  brush.at([shake, 0], 0, () => {
    brush.light(poly([[-100, -108], [-106, 14], [106, 14], [100, -108]]), DARK);
    if (brewing !== null) {
      brush.halo(0, -20, 130, 0.35 + power * 0.4, halo);
      brush.light(poly([[-64, 14], [-58, -62], [0, -86], [58, -62], [64, 14]]), glow[2], mix(glow[2], DARK, 0.4), [0, 14, 0, -86]);
      brush.light(poly([[-46, 14], [-41, -46], [0, -66], [41, -46], [46, 14]]), glow[1]);
      brush.light(poly([[-30, 14], [-26, -30], [0, -46], [26, -30], [30, 14]]), other[1]);
      brush.light(poly([[-14, 14], [-12, -14], [0, -24], [12, -14], [14, 14]]), other[0]);
      motes(brush, time, 6, 90, 6, 70, [other[0], glow[1]], 7);
    } else {
      // Embers of the last fire.
      brush.halo(0, 0, 60, 0.4 + 0.1 * wave(time), '#ff9a2a');
      for (const [x, w] of [[-18, 16], [4, 20], [24, 14]] as const) brush.light(disc(x, 6, w * 0.5, 4), mix('#7c2a1c', '#ffb02c', 0.4 + 0.3 * wave(time, x)));
      for (const x of [-26, 26]) brush.fill(tube([[x, 12], [-x * 0.4, 0]], [8, 7]), '#5a3a2c', { size: 0.3 });
    }
    // Teeth from below, so that you walk through its jaws.
    for (const [x, long] of [[-92, 34], [-72, 24], [72, 24], [92, 34]] as const) brush.fang(x, 16, 11, -long, 0);
    brush.at([0, -34 * Math.min(1, Math.max(0, roar))], 0, () => {
      both((side) => {
        brush.horn([[side * 70, -164], [side * 152, -190], [side * 192, -256], [side * 150, -314]], [46, 38, 23, 3], { rings: 4 });
        brush.fill(tube([[side * 92, -170], [side * 108, -175]], [46, 43]), '#c98a55', { size: 0.6 });
        for (const k of [0, 1]) brush.stroke([[side * (94 + k * 10), -192], [side * (99 + k * 10), -152]], '#7c4a28', 3);
      });
      for (const [x, w, long] of [[-98, 15, 60], [-64, 14, 46], [64, 14, 46], [98, 15, 60], [-36, 9, 26], [36, 9, 26]] as const) brush.fang(x, -80 + (Math.abs(x) < 50 ? -4 : 0), w, long, x < 0 ? 0.15 : -0.15);
      bony(brush, blob([[-118, -76], [-128, -150], [-74, -222], [0, -242], [74, -222], [128, -150], [118, -76], [64, -60], [0, -92], [-64, -60]], 8), -240, -60, () => {
        brush.light(poly([[-20, -250], [20, -250], [28, -170], [16, -90], [-16, -90], [-28, -170]]), '#fffaf0');
        both((side) => {
          brush.light(blob([[side * 134, -140], [side * 98, -122], [side * 80, -100], [side * 60, -84], [side * 70, -54], [side * 126, -66]], 7), '#c79d6c');
          for (const p of [[[92, -206], [80, -186], [92, -176], [86, -166]], [[34, -110], [44, -98], [40, -86]], [[80, -186], [66, -188]]] as Point[][]) brush.stroke(p.map(([x, y]): Point => [side * x, y]), '#a87c52', 3, 0.8);
        });
      });
      both((side) => {
        brush.light(blob([[side * 22, -138], [side * 42, -174], [side * 88, -170], [side * 88, -130], [side * 52, -118]], 7), DARK);
        if (brewing === null) {
          // Closed.
          brush.fill(blob([[side * 26, -140], [side * 44, -170], [side * 86, -167], [side * 86, -140], [side * 56, -130]], 7), '#bfa88a', { size: 0.6 });
          brush.stroke(curve([[side * 30, -142], [side * 56, -131], [side * 84, -143]]), '#4a3440', 6);
          for (const x of [42, 57, 72]) brush.stroke([[side * x, -134], [side * (x + 2), -126]], '#4a3440', 3.4);
        } else {
          const r = 11 + power * 8 + Math.sin(time * TAU) * 2;
          const [hot, warm, deep] = side < 0 ? glow : other;
          brush.halo(side * 57, -146, r * 3.4, 0.7, deep);
          brush.light(disc(side * 57, -146, r * 1.35), deep);
          brush.light(disc(side * 57, -146, r), warm);
          brush.light(disc(side * 57, -146, r * 0.56), hot);
          brush.light(disc(side * 57 - 4, -150, r * 0.2), '#ffffff');
        }
        bony(brush, poly([[side * 12, -156], [side * 38, -186], [side * 98, -190], [side * 94, -174], [side * 46, -170], [side * 20, -146]]), -190, -146);
        brush.light(poly([[side * 6, -114], [side * 21, -100], [side * 7, -91]]), DARK);
      });
      const mark: Point[] = [[-38, -218], [-18, -204], [0, -212], [18, -204], [38, -218]];
      if (brewing === null) brush.stroke(curve(mark), '#b5622f', 9);
      else brush.crack(curve(mark), 11, glow);
      brush.light(disc(0, -194, 6), brewing === null ? '#b5622f' : other[1]);
    });
  });
  if (brewing === null) {
    // It breathes out.
    const puff = cycle(time / 2);
    for (const side of [-1, 1]) brush.faint(0.5 * (1 - puff), () => { brush.light(disc(side * (22 + puff * 34), -96 + puff * 14, 7 + puff * 13, 5 + puff * 9), '#ffffff'); });
  }
}

// ---------- The altar ----------

/** A bowl of stone. `phase` runs from 0 to 1 in two seconds. Cold and empty without an element. */
export function drawFineAltar(g: CanvasRenderingContext2D, element: ElementType | null, phase: number): void {
  const brush = new Brush(g);
  const time = phase * 2;
  brush.ground(66, 15, 6);
  boulder(brush, [-46, 2], 11);
  boulder(brush, [48, 4], 9, { moss: false });
  const stone = { to: STONE.dark, size: 0.7 } as const;
  brush.fill(poly([[-34, 8], [-20, -48], [20, -48], [34, 8]]), STONE.main, { ...stone, axis: [0, -48, 0, 8], inside: () => { brush.light(poly([[-40, 8], [-24, -50], [-8, -50], [-14, 8]]), STONE.light, STONE.main, [0, -48, 0, 8]); } });
  const bowl = () => {
    brush.fill(blob([[-60, -78], [60, -78], [42, -40], [-42, -40]], 7), STONE.main, {
      ...stone, axis: [0, -84, 0, -38],
      inside: () => {
        brush.light(blob([[-66, -90], [-20, -90], [-24, -52], [-50, -46]], 7), STONE.light, STONE.main, [0, -80, 0, -44]);
        for (let i = 0; i < 7; i++) brush.light(poly([[-54 + i * 16, -64], [-46 + i * 16, -50], [-38 + i * 16, -64]]), element === null ? STONE.deep : CLOTHS[element].glow[i % 2 ? 1 : 2]);
      },
    });
    both((side) => { brush.horn([[side * 48, -58], [side * 74, -72], [side * 72, -102]], [13, 11, 2.5], { rings: 2 }); });
  };
  bowl();
  brush.fill(disc(0, -78, 59, 15), STONE.light, { size: 0.4 });
  if (element === null) {
    brush.light(disc(0, -78, 50, 11), '#2b2838');
    for (const x of [-18, 6, 22]) brush.light(disc(x, -76, 8, 3.4), '#4a4658');
    return;
  }
  const c = CLOTHS[element];
  const [hot, warm, deep] = c.glow;
  brush.light(disc(0, -78, 50, 11), deep);
  brush.light(disc(0, -77, 40, 7.6), warm);
  brush.halo(0, -112, 120, 0.6, c.halo);
  if (element === 'fire') brush.fire(0, -70, 84, 116, time, 0, { light: 0, sparks: 6 });
  else if (element === 'water') {
    // A spring that leaps and falls back into the bowl.
    const s = (k: number) => Math.sin(time * TAU + k) * 4;
    both((side) => { brush.stream([[side * 3, -150 + s(0)], [side * 22, -164 + s(1)], [side * 38, -134], [side * 40, -80]], [13, 15, 12, 7], time + (side > 0 ? 0.5 : 0), 3); });
    brush.stream([[0, -78], [2, -110], [-1, -140], [0, -168 + s(0)]], [28, 24, 22, 7], time, 3);
    brush.foam([[-8, -164 + s(0), 7], [8, -166 + s(1), 8], [0, -174 + s(2), 8], [-38, -80, 7], [40, -80, 7], [-28, -76, 5], [28, -76, 5]]);
  } else if (element === 'earth') {
    // Leaves and crystals grow out of it.
    for (const [x, turn, h] of [[-34, -0.7, 52], [34, 0.7, 52], [-20, -0.35, 66], [20, 0.35, 66]] as const) brush.at([x * 0.7, -74], turn + wave(time, x) * 0.04, () => { brush.fill(blob([[-3, 0], [-13, -h * 0.5], [0, -h], [13, -h * 0.5], [3, 0]], 7), EARTH.light, { to: EARTH.dark, axis: [0, -h, 0, 0], size: 0.5, inside: () => { brush.stroke([[0, 0], [0, -h]], EARTH.dark, 2.4, 0.7); } }); });
    const lit = 0.5 + 0.5 * wave(time);
    const y = -84 + wave(time, 1) * 2;
    for (const [x, h, w] of [[-15, 52, 20], [16, 60, 21], [0, 88, 30]] as const) {
      brush.fill(poly([[x - w * 0.4, y], [x - w * 0.5, y - h * 0.7], [x, y - h], [x + w * 0.5, y - h * 0.64], [x + w * 0.4, y]]), deep, { size: 0.4, shade: 0.2, inside: () => { brush.light(poly([[x - w * 0.5, y], [x - w * 0.5, y - h * 0.72], [x, y - h], [x - w * 0.04, y - h * 0.58], [x - w * 0.04, y]]), mix(warm, hot, lit * 0.7), deep, [0, y - h, 0, y]); } });
    }
    motes(brush, time, 5, 100, -84, 90, [hot, warm], 5);
  } else {
    // A small whirlwind.
    brush.at([0, -78], 0, () => { funnel(brush, 92, 9, 42, time, 6, 15); });
  }
  // The lip of the bowl in front.
  brush.fill(blob([[-60, -80], [-34, -68], [0, -64], [34, -68], [60, -80], [44, -62], [0, -56], [-44, -62]], 7), STONE.light, { size: 0.4 });
  brush.light(disc(0, -24, 17), mix(STONE.dark, DARK, 0.3));
  brush.at([0, -24], 0, () => { drawIcon(g, element); }, 1);
}

