// The lodges: hides over the ribs of giants, each with the headwear of those who live there. The doorstep is at 0,0.
import type { Look } from '../levels';
import type { LevelledUnit } from '../levelUnits';
import { dancerHead } from './emberDancer';
import { ink, light, M, part } from './kit';
import { bed, bone, bound, brazier, doorway, GOLD, hem, hides, LAMPS, MOONLIT, type Lamp, type Now, nowAt, post, worn, turf } from './home';
import { at, brushed, type Corner, css, curve, form, type G, halo, inside, luck, nth, oval, type Point, sprite, stroke, TAU } from './paint';
import { onStage } from './stage';
import { bearerHead, rock } from './stoneBearer';
import { spearHead } from './tideSpear';
import { blade, feather, slingerHead } from './windSlinger';

const SIDES = [-1, 1] as const;
const BOX = [-170, -230, 170, 40] as const;
const even = (points: readonly Corner[]): Corner[] => [...points, ...[...points].reverse().filter(([x]) => x !== 0).map(([x, y, sharp]): Corner => (sharp === true ? [-x, y, true] : [-x, y]))];
const mirrored = (k: number, points: readonly Point[]): Point[] => points.map(([x, y]) => [x * k, y]);
type Lodge = (g: G, now: Now, flicker: number) => void;

// ---------- Ember Dancer ----------

/** Roofs like flames, with tusks that point at the sky. */
const ember: Lodge = (g, now, flicker) => {
  sprite(g, 'lodge-ember-1', BOX, (s) => {
    for (const k of SIDES) bone(s, mirrored(k, [[48, -130], [62, -176], [40, -214], [14, -226]]), [14, 12, 8, 1], true);
    hides(s, {
      m: M.HIDE, lamp: LAMPS.fire, light: [0, -34, 165, 0.95],
      outline: even([[0, -198, true], [-16, -168], [-46, -146], [-92, -112], [-112, -66], [-142, 12, true], [0, 20]]),
      ribs: SIDES.flatMap((k) => [mirrored(k, [[108, 12], [98, -66], [62, -124], [16, -170]]), mirrored(k, [[66, 12], [62, -76], [34, -136]])]),
      seams: SIDES.map((k) => mirrored(k, [[24, -152], [70, -86], [88, 6]])),
      paint: () => {
        for (let i = 0; i < 60; i++) { const [x, y] = [-130 + luck(i) * 260, -150 + luck(i * 3) * 150]; brushed(s, [[x, y], [x + 1, y + 7], [x - 2, y + 15]], ink(i % 2 === 0 ? M.HIDE.hi : M.HIDE.low, 0.5), 4.4, 0.8); }
        part(s, form([[-98, -64], [-66, -74], [-58, -42], [-92, -34]]), M.LEATHER, { drop: 2, size: 0.4 });
        hem(s, 146, 1, 20, ['#3a0f1a', '#ffe0a4', '#ff8a30']);
      },
    });
    for (const k of SIDES) { bone(s, mirrored(k, [[130, 16], [140, -58], [112, -126], [60, -168], [22, -214]]), [19, 18, 15, 10, 1]); bound(s, [k * 138, -30], 1.5, 11); bound(s, [k * 30, -196], 1, 6); }
    // A cloth over the door, cut like flames.
    part(s, form([[-66, -52, true], [-54, -92], [0, -108], [54, -92], [66, -52, true], [50, -66], [38, -48, true], [24, -66], [10, -50, true], [-6, -66], [-20, -50, true], [-34, -66], [-48, -48, true], [-56, -64]]), M.LINING, { drop: 4, size: 0.7 });
  });
  doorway(g, 0, 16, 44, 78, LAMPS.fire, flicker);
  worn(g, [-34, -60], 1.24, now, dancerHead);
  for (const [k, seed] of [[-1, 2], [1, 7]] as const) { post(g, [[k * 104, 20], [k * 103, -20], [k * 102, -52]], [8, 7, 7]); brazier(g, [k * 102, -58], 0.62, now, seed); }
};

// ---------- Tide Spear ----------

function lantern(g: G, [x, y]: Point, r: number, now: Now, seed: number): void {
  const { core, hot, glow, deep } = LAMPS.water;
  halo(g, x, y, r * 3.4, glow, 0.6);
  g.fillStyle = deep; g.fill(oval(x, y, r * 1.14).path);
  const ball = oval(x, y, r);
  g.fillStyle = glow; g.fill(ball.path);
  inside(g, ball, () => { const line = Array.from({ length: 7 }, (_, i): Point => [x - r * 1.2 + i * r * 0.4, y - r * 0.1 + now.wave(1, seed + i) * r * 0.16]); brushed(g, line.map(([px, py]): Point => [px, py + r * 0.7]), hot, r * 1.5, 0.1); brushed(g, line, core, r * 0.2, 0.5); });
  g.fillStyle = '#ffffff'; g.fill(oval(x - r * 0.34, y - r * 0.42, r * 0.24, r * 0.17).path);
  for (const k of SIDES) bone(g, [[x + k * r * 0.4, y + r * 1.5], [x + k * r * 1.25, y + r * 0.6], [x + k * r * 1.15, y - r * 0.6]], [5, 5, 1]);
}
/** Like a boat that was turned over on the beach, with both its tips in the air. */
const tide: Lodge = (g, now, flicker) => {
  sprite(g, 'lodge-tide-1', BOX, (s) => {
    for (const k of SIDES) bone(s, mirrored(k, [[52, -128], [72, -166], [64, -204]]), [13, 11, 1], true);
    hides(s, {
      m: M.TIDE, lamp: LAMPS.water, light: [0, -34, 170, 0.9],
      outline: even([[0, -154], [-52, -154], [-104, -160], [-156, -190, true], [-140, -138], [-130, -80], [-128, 12, true], [0, 20]]),
      ribs: SIDES.flatMap((k) => [mirrored(k, [[104, 12], [112, -70], [96, -146]]), mirrored(k, [[64, 12], [68, -80], [52, -150]])]),
      seams: [[[-148, -176], [-80, -138], [0, -134], [80, -138], [148, -176]]],
      paint: () => {
        for (let row = 0; row < 5; row++) for (let i = -7; i < 8; i++) { const [x, y] = [i * 19 + (row % 2) * 9.5, -112 + row * 22]; brushed(s, [[x - 9, y - 7], [x, y + 3], [x + 9, y - 7]], ink(row % 2 === 0 ? '#7fd4ff' : M.DEEP.hi, 0.5), 2.6, 0.5); }
        hem(s, 134, 1, 20, [M.DEEP.deep, '#e6fbff', '#3fa8ea']);
      },
    });
    // The keel, and ribs that hold it.
    bone(s, [[-162, -200], [-120, -166], [-56, -158], [0, -160], [56, -158], [120, -166], [162, -200]], [2, 11, 14, 15, 14, 11, 2]);
    for (const k of SIDES) { bone(s, mirrored(k, [[122, 18], [136, -58], [122, -130], [104, -174]]), [18, 17, 13, 1]); bound(s, [k * 128, -148], 1.3, 9); bound(s, [k * 132, -36], 1.5, 11); }
    part(s, form([[-64, -50, true], [-56, -90], [0, -104], [56, -90], [64, -50, true], [44, -62], [22, -52], [0, -62], [-22, -52], [-44, -62]]), M.DEEP, { drop: 4, size: 0.7, paint: () => { brushed(s, [[-62, -66], [0, -82], [62, -66]], '#dff8ff', 3, 0.3); } });
    for (const k of SIDES) post(s, mirrored(k, [[98, 20], [97, -14], [98, -34]]), [7, 6, 6]);
  });
  doorway(g, 0, 16, 44, 78, LAMPS.water, flicker);
  worn(g, [-34, -56], 1.12, now, spearHead);
  for (const k of SIDES) lantern(g, [k * 98, -52], 14, now, k);
};

// ---------- Wind Slinger ----------

/** Tall and light, with two sails that want to fly away. */
const wind: Lodge = (g, now, flicker) => {
  for (const k of SIDES) {
    const s = now.wave(0.5, k) * 4;
    part(g, form([[k * 60, -148, true], [k * 104, -158 + s], [k * 158, -186 + s, true], [k * 146, -128 + s], [k * 150, -84 + s, true], [k * 118, -74 + s], [k * 104, -36, true], [k * 84, -70]]), M.PLUME, { drop: 0, size: 0.9, paint: () => {
      for (const [x, y] of [[158, -186], [150, -84], [104, -36]] as const) brushed(g, [[k * 62, -140], [k * (62 + x) * 0.5, (y - 140) * 0.5 + s], [k * x, y + s]], ink(M.CLOUD.low, 0.85), 4, 0.5);
      brushed(g, [[k * 156, -176 + s], [k * 140, -130 + s], [k * 146, -90 + s]], ink(M.TIP.base), 9, 0.4);
    } });
  }
  sprite(g, 'lodge-wind-1', BOX, (s) => {
    for (const k of SIDES) bone(s, mirrored(k, [[30, -160], [34, -196], [10, -222]]), [12, 10, 1], true);
    hides(s, {
      m: M.CLOUD, lamp: { ...LAMPS.air, hot: '#ffe0a0', glow: '#2fb0ac' }, light: [0, -34, 170, 0.8],
      outline: even([[0, -190], [-34, -178], [-62, -144], [-86, -96], [-106, -44], [-122, 12, true], [0, 20]]),
      ribs: SIDES.flatMap((k) => [mirrored(k, [[92, 12], [80, -76], [46, -146], [14, -184]]), mirrored(k, [[56, 12], [48, -90], [20, -160]])]),
      seams: SIDES.map((k) => mirrored(k, [[22, -170], [62, -98], [80, 6]])),
      paint: () => { for (let i = 0; i < 5; i++) brushed(s, [[-120, -24 - i * 30], [-40, -36 - i * 30], [30, -22 - i * 30], [120, -36 - i * 30]], ink('#d8fff6', 0.3), 5, 0.8); hem(s, 126, 1, 20, [M.CLOUD.deep, '#f4fff8', M.TIP.base]); },
    });
    for (const k of SIDES) { bone(s, mirrored(k, [[112, 18], [110, -60], [76, -138], [30, -196], [-8, -216]]), [18, 16, 12, 7, 1]); bound(s, [k * 112, -32], 1.5, 11); }
    bound(s, [0, -206], 0, 8, 4, M.TIP);
    for (let i = 0; i < 9; i++) { const x = -56 + i * 14; feather(s, [x, -84 - (1 - Math.abs(x) / 56) * 14], Math.PI / 2 - x * 0.004, 34, 15, i % 2 === 0 ? M.PLUME : M.TIP, i % 2 === 0 ? M.TIP : null); }
    part(s, form([[-62, -74], [0, -98], [62, -74], [58, -88], [0, -112], [-58, -88]]), M.TIP, { drop: 3, size: 0.4 });
    for (const k of SIDES) post(s, mirrored(k, [[122, 20], [122, -30], [124, -66]]), [7, 6, 5]);
  });
  doorway(g, 0, 16, 42, 74, GOLD, flicker);
  worn(g, [-34, -64], 1.14, now, slingerHead);
  for (const k of SIDES) blade(g, [k * 124, -70], (k * now.phase * TAU) / 3 + 0.4, 0.82);
};

// ---------- Stone Bearer ----------

/** Low and heavy: as much hill as lodge. */
const stones: Lodge = (g, now, flicker) => {
  sprite(g, 'lodge-stone-1', BOX, (s) => {
    for (const k of SIDES) rock(s, mirrored(k, [[84, 10], [78, -110], [98, -152], [128, -134], [148, -40], [150, 14]]), M.STONE, 1, () => { stroke(s, mirrored(k, [[106, -140], [112, -100], [102, -70]]), ink('#1e2034'), 2.4, false); });
    hides(s, {
      m: M.MOSS, lamp: { ...LAMPS.earth, hot: '#e8ff8a' }, light: [0, -28, 160, 0.72],
      outline: even([[0, -150], [-50, -146], [-96, -118], [-124, -70], [-136, 12, true], [0, 20]]),
      ribs: SIDES.flatMap((k) => [mirrored(k, [[104, 12], [100, -60], [66, -126], [20, -148]]), mirrored(k, [[62, 12], [60, -80], [34, -138]])]),
      seams: SIDES.map((k) => mirrored(k, [[40, -134], [78, -80], [90, 6]])),
      paint: () => {
        for (let row = 0; row < 7; row++) for (let i = 0; i < 20; i++) { const [x, y] = [-134 + i * 14 + (row % 2) * 7, -150 + row * 20]; brushed(s, [[x, y], [x + 1, y + 10], [x - 3 + luck(i + row) * 5, y + 20]], ink(luck(row * 20 + i) > 0.5 ? M.MOSS.hi : M.MOSS.low, 0.5), 6, 0.8); }
        hem(s, 140, 1, 20, [M.MOSS.deep, '#f6e6b0', '#9fdc42']);
      },
    });
    for (const k of SIDES) { bone(s, mirrored(k, [[124, 18], [130, -50], [102, -116], [56, -150], [14, -166]]), [22, 20, 17, 12, 1]); bound(s, [k * 130, -32], 1.5, 12, 4); }
    turf(s, [[-92, -116], [-74, -132], [-50, -146], [-22, -154], [6, -156], [34, -150], [62, -138], [84, -122]], 13, 3);
    for (let i = 0; i < 9; i++) { const [x, y] = [-84 + i * 21, -142 - Math.sin((i / 8) * Math.PI) * 24]; for (let n = 0; n < 5; n++) { s.fillStyle = i % 2 === 0 ? '#dce8ff' : '#ffd88a'; s.fill(oval(x + Math.cos((n / 5) * TAU) * 2.6, y + Math.sin((n / 5) * TAU) * 2, 1.9).path); } }
    rock(s, [[-70, -50], [-62, -86], [0, -100], [62, -86], [70, -50], [40, -66], [0, -72], [-40, -66]], M.STONE, 0.7);
    for (const k of SIDES) { rock(s, mirrored(k, [[40, 18], [44, -40], [60, -56], [70, -36], [68, 20]]), M.STONE, 0.6); rock(s, mirrored(k, [[84, 22], [88, 0], [108, -6], [124, 6], [122, 24]]), M.STONE, 0.5); turf(s, mirrored(k, [[90, 0], [102, -5]]), 6, 4); }
  });
  doorway(g, 0, 16, 42, 72, { ...LAMPS.earth, hot: '#e8ff8a' }, flicker);
  worn(g, [-15, -70], 1.05, now, bearerHead);
  for (const k of SIDES) { const y = -14; halo(g, k * 106, y, 26, LAMPS.earth.glow, 0.5 + 0.1 * now.wave(0.5, k)); for (const [dx, h] of [[-7, 20], [5, 28], [13, 15]] as const) crystal(g, [k * 106 + dx, 4], h, LAMPS.earth, dx * 0.03); }
};
export function crystal(g: G, place: Point, high: number, lamp: Lamp, lean: number): void {
  at(g, place, lean, () => {
    const w = high * 0.24;
    const whole = form([[-w * 0.7, 2, true], [-w, -high * 0.66, true], [0, -high, true], [w, -high * 0.6, true], [w * 0.7, 2, true]]);
    g.save(); g.shadowColor = lamp.glow; g.shadowBlur = 8; g.fillStyle = lamp.deep; g.fill(whole.path); g.restore();
    g.fillStyle = lamp.glow; g.fill(form([[-w * 0.7, 2, true], [-w, -high * 0.66, true], [0, -high, true], [w * 0.1, -high * 0.55, true], [0, 2, true]]).path);
    g.fillStyle = lamp.hot; g.fill(form([[-w * 0.5, 0, true], [-w * 0.8, -high * 0.64, true], [-w * 0.1, -high * 0.9, true], [-w * 0.2, -high * 0.5, true]]).path);
    brushed(g, [[0, -high], [w * 0.1, -high * 0.55], [0, 0]], lamp.core, 1.4, 0.4);
  });
}

const LODGES: Record<LevelledUnit, { paint: Lodge; lamp: Lamp; shine: string }> = {
  melee: { paint: ember, lamp: LAMPS.fire, shine: '#ffb878' },
  antiArmor: { paint: tide, lamp: LAMPS.water, shine: '#a8e6ff' },
  ranged: { paint: wind, lamp: GOLD, shine: '#d0fff0' },
  armored: { paint: stones, lamp: LAMPS.earth, shine: '#eaffb0' },
};

export function lodge(g: G, type: LevelledUnit, _level: Look, phase: number): void {
  const { paint, lamp, shine } = LODGES[type];
  const now = nowAt(phase);
  const flicker = 1 + now.wave(1.5) * 0.05 + now.wave(4, 2) * 0.03;
  light.color = shine;
  bed(g, 150, lamp, 0.7 * flicker);
  onStage(g, (body) => { paint(body, now, flicker); }, [175, 300, 175, 40], { ambient: MOONLIT, lights: [
    [0, 4, 150, lamp.hot, 0.8 * flicker], [0, -40, 120, lamp.glow, 0.5], [0, -112, 92, '#fff0d8', 0.5], ...SIDES.map((k) => [k * 102, -60, 62, lamp.hot, 0.8] as const),
  ] });
}
export { css, curve, nth };
