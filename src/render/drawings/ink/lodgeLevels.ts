// The lodges at every level. Level 2 is the lodge of level 1 after its element has broken into it. Of level 3 only a dark
// shell and ribs are left, and the element stands over it: a wheel of fire, a wave, a whirlwind or a mountain.
import type { Look } from '../levels';
import type { LevelledUnit } from '../levelUnits';
import { dancerHead } from './emberDancer';
import { bed, bone, bound, cracks, crystal, doorway, flame, GOLD, LAMPS, type Lamp, MOONLIT, type Now, nowAt, turf, worn } from './home';
import { ink, light, M, type Material, part } from './kit';
import { ember, type Lodge, stones, tide, wind } from './lodges';
import { at, between, blendOf, brushed, type Corner, css, curve, form, type G, halo, inside, luck, nth, oval, type Point, ribbon, stroke, TAU } from './paint';
import { whirl } from './sites';
import { type Night, onStage } from './stage';
import { bearerHead, rock } from './stoneBearer';
import { spearHead } from './tideSpear';
import { blade, feather, slingerHead } from './windSlinger';

const SIDES = [-1, 1] as const;
const mirrored = (k: number, points: readonly Point[]): Point[] => points.map(([x, y]) => [x * k, y]);
/** Something that glows: painted without a line around it. */
type Paint = (g: G, now: Now, flicker: number) => void;
interface Level { under?: Paint; paint: Paint; over?: Paint; lights: (flicker: number) => Night['lights']; lamp: Lamp; wide: number }

const CHAR: Material = { hi: '#a86a5c', base: '#4a2428', low: '#2a141e', deep: '#0c050c' };
const ABYSS: Material = { hi: '#5f9fd8', base: '#1f4a86', low: '#122c5c', deep: '#060f2a' };
const STORM: Material = { hi: '#7fb6c0', base: '#2f5c6c', low: '#1a3848', deep: '#08161f' };
const CLIFF: Material = { hi: '#b4bcc4', base: '#626a78', low: '#3a4154', deep: '#141828' };

/** What is left of the hides at level 3: hard, dark, and cracked from the heat inside. */
function shell(g: G, [w, h]: Point, m: Material, lamp: Lamp, lines: readonly (readonly Point[])[], paint?: () => void): void {
  part(g, form([[-w, 14, true], [-w * 0.94, -h * 0.42], [-w * 0.6, -h * 0.86], [0, -h], [w * 0.6, -h * 0.86], [w * 0.94, -h * 0.42], [w, 14, true], [0, 20]]), m, { drop: 3, size: 1.5, paint: () => {
    paint?.();
    g.save(); g.globalCompositeOperation = 'screen'; halo(g, 0, -20, 110, lamp.glow, 0.8); g.restore();
  } });
  cracks(g, SIDES.flatMap((k) => lines.map((line) => mirrored(k, line))), lamp, 2.8);
}
/** Flat water around a lodge, with rings that spread. */
function pool(g: G, now: Now, w: number): void {
  const flat = oval(0, 14, w, w * 0.15);
  g.fillStyle = blendOf(g, [0, -14, 0, 42], ['#0f3f8c', '#2f86e0', '#123f8c']); g.fill(flat.path);
  inside(g, flat, () => {
    for (let i = 0; i < 4; i++) { const [t] = now.cycle(0.5, i / 4); const r = w * (0.3 + t * 0.7); g.strokeStyle = css(i % 2 === 0 ? '#dff6ff' : '#4fb0f4', (1 - t) * 0.9); g.lineWidth = 4 * (1 - t) + 0.6; g.stroke(oval(0, 14, r, r * 0.15).path); }
    for (let i = 0; i < 18; i++) { const x = (luck(i * 3) - 0.5) * w * 1.9; const y = 2 + luck(i * 5) * 28; const s = now.wave(0.5, i) * 4; brushed(g, [[x - 12 + s, y], [x + s, y - 1], [x + 12 + s, y]], css('#dff6ff', 0.6), 1.8, 0.7); }
  });
}
/** Foam in many small drops, so that it doesn't look like balloons. */
function foam(g: G, now: Now, list: readonly (readonly [x: number, y: number, r: number])[]): void {
  const drops = list.flatMap(([x, y, r], i) => Array.from({ length: 7 }, (_, n): readonly [number, number, number] => {
    const k = i * 7 + n; const a = luck(k * 3) * TAU; const far = Math.sqrt(luck(k * 5)) * r * 1.15;
    return [x + Math.cos(a) * far + now.wave(0.5, k) * 1.4, y + Math.sin(a) * far * 0.8 + now.wave(1, k) * 1.2, r * (0.24 + luck(k * 7) * 0.4)];
  }));
  for (const [color, k, dx, dy] of [['#1d5cae', 1.35, 1, 2.4], ['#8fcfff', 1, 0, 0], ['#f8feff', 0.68, -0.8, -1.4]] as const) { g.fillStyle = color; for (const [x, y, r] of drops) g.fill(oval(x + dx, y + dy, r * k, r * k * 0.86).path); }
}
/** Water that falls along a line, and foam where it lands. */
function fall(g: G, now: Now, line: readonly Point[], wide: number, seed: number): void {
  const all = curve(line, 10);
  const n = all.length - 1;
  const widths = all.map((_, i) => wide * (0.72 + (i / n) * 0.4));
  g.fillStyle = '#0b2c72'; g.fill(ribbon(all, widths.map((w) => w * 1.2), 1).path);
  const body = ribbon(all, widths, 1);
  g.fillStyle = '#2f86e0'; g.fill(body.path);
  inside(g, body, () => { for (let i = 0; i < 15; i++) {
    const [t] = now.cycle(1, luck(i + seed)); const off = ((i % 5) / 4 - 0.5) * wide * 0.95;
    const from = Math.round(t * (n + 10)) - 10;
    const part = all.slice(Math.max(0, from), Math.max(0, from + 10)).map(([x, y]): Point => [x + off, y]);
    if (part.length > 2) brushed(g, part, css(['#ffffff', '#8fdcff', '#14489a'][i % 3] ?? '#ffffff', 0.9), 4.6, 0.7);
  } });
  const [x, y] = nth(all, n);
  foam(g, now, Array.from({ length: 5 }, (_, i) => { const [t] = now.cycle(1, i / 5); return [x + (i - 2) * wide * 0.36, y - Math.sin(t * Math.PI) * 11, 8.5 - t * 3] as const; }));
}
/** A strong wind along a line. */
function gust(g: G, now: Now, line: readonly Point[], wide: number, seed: number): void {
  const all = curve(line, 9); const n = all.length - 1;
  brushed(g, all, css('#0c3442', 0.6), wide * 1.3, 0.8); brushed(g, all, css('#5fc8c0', 0.75), wide, 0.85); brushed(g, all.map(([x, y]): Point => [x, y - wide * 0.14]), css('#d2fff4', 0.9), wide * 0.45, 0.9);
  for (let i = 0; i < 3; i++) { const [t] = now.cycle(1, (i + luck(seed)) / 3); const from = Math.round(t * n); const part = all.slice(from, from + 9).map(([x, y]): Point => [x, y + (i - 1) * wide * 0.5]); if (part.length > 2) brushed(g, part, css('#ffffff', Math.sin(t * Math.PI)), 3, 0.9); }
}

// ---------- Fire ----------

/** A ring of fire that turns. Every third tongue is long, so a sixth of a turn looks the same again. */
function wheel(g: G, [x, y]: Point, r: number, now: Now): void {
  halo(g, x, y, r * 1.9, '#ff5a14', 0.55);
  const turn = (now.phase * TAU) / 6;
  const many = 24;
  for (const [n, [color, wide, long]] of ([['#4a0a16', 1.25, 1.06], ['#b3161c', 1, 1], ['#ff5a14', 0.76, 0.84], ['#ffb43c', 0.44, 0.62], ['#fff3c4', 0.18, 0.4]] as const).entries()) {
    g.strokeStyle = color; g.lineWidth = 25 * wide; g.stroke(oval(x, y, r).path);
    g.fillStyle = color;
    for (let i = 0; i < many; i++) {
      const kind = i % 4;
      const a = (i / many) * TAU + turn;
      const far = ([58, 30, 42, 24][kind] ?? 30) * long * (1 + 0.14 * now.wave(1, kind * 2));
      const line = Array.from({ length: 7 }, (_, s): Point => { const q = s / 6; const at = a - q * q * 0.42; const d = r + 5 + q * far; return [x + Math.cos(at) * d, y + Math.sin(at) * d]; });
      g.fill(ribbon(line, line.map((_, s) => 19 * wide * (1 - s / 6) ** 0.8 + 0.1), 3).path);
    }
    if (n === 2) for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU + turn; brushed(g, Array.from({ length: 6 }, (_, s): Point => [x + Math.cos(a + s * 0.07) * (r + (i % 3) * 5 - 5), y + Math.sin(a + s * 0.07) * (r + (i % 3) * 5 - 5)]), i % 2 === 0 ? '#ffd070' : '#8c1220', 4, 0.9); }
  }
}

const ember2: Level = {
  lamp: LAMPS.fire, wide: 185,
  under: (g, now) => { halo(g, 0, -190, 130, '#ff5a14', 0.35); for (const [x, y, s, seed] of [[2, -184, 2.5, 7], [-36, -176, 1.9, 9], [42, -176, 2, 3], [-78, -140, 1.6, 1], [82, -140, 1.6, 5]] as const) flame(g, [x, y], s, now, seed); },
  paint: (g, now, flicker) => { at(g, [0, 0], 0, () => { ember(g, now, flicker, () => {
    cracks(g, SIDES.flatMap((k) => [mirrored(k, [[104, -4], [92, -34], [106, -62], [90, -88]]), mirrored(k, [[92, -34], [78, -46]]), mirrored(k, [[56, -128], [44, -144], [50, -160]])]), LAMPS.fire, 2.6);
  }); }, 1.12); },
  over: (g, now) => { cracks(g, [[[-16, -196], [-4, -184], [-10, -172], [4, -164]]], LAMPS.fire, 2); for (const [k, seed] of [[-1, 2], [1, 7]] as const) flame(g, [k * 114, -74], 1.35, now, seed); },
  lights: (f) => [[0, 4, 165, '#ffae3c', 0.9 * f], [0, -210, 130, '#ff8a3c', 1 * f], [0, -130, 100, '#fff0d8', 0.55], ...SIDES.map((k) => [k * 114, -70, 90, '#ffae3c', 1] as const)],
};

const ember3: Level = {
  lamp: LAMPS.fire, wide: 210,
  under: (g, now) => { wheel(g, [0, -206], 92, now); },
  paint: (g, now, flicker) => {
    for (const k of SIDES) part(g, ribbon(mirrored(k, [[70, 0], [112, -96], [98, -176], [40, -236]]), [24, 23, 16, 1], 10), CHAR, { drop: 3, size: 0.9 });
    shell(g, [138, 132], CHAR, LAMPS.fire, [[[112, 8], [98, -26], [112, -52], [92, -84]], [[98, -26], [76, -36]], [[62, 10], [72, -18], [60, -44]], [[92, -84], [66, -102], [50, -94]]]);
    for (const k of SIDES) {
      const rib = mirrored(k, [[138, 16], [164, -78], [142, -156], [84, -206]]);
      part(g, ribbon(rib, [32, 28, 20, 1], 10), CHAR, { drop: 3, size: 1 });
      cracks(g, [curve(rib, 3).slice(1, 9).map(([x, y], i): Point => [x + (i % 2 === 0 ? 4 : -4), y])], LAMPS.fire, 2.6);
      for (const [x, y, r] of [[172, 20, 21], [146, 30, 15], [112, 28, 11]] as const) { rock(g, mirrored(k, [[x - r, y], [x - r * 0.8, y - r], [x + r * 0.1, y - r * 1.3], [x + r, y - r * 0.5], [x + r, y]]), CHAR, 0.6); cracks(g, [mirrored(k, [[x - r * 0.5, y - 3], [x, y - r * 0.6], [x + r * 0.5, y - r * 0.6]])], LAMPS.fire, 1.6); }
    }
    doorway(g, 0, 16, 56, 92, LAMPS.fire, flicker);
    worn(g, [-36, -74], 1.34, now, dancerHead);
  },
  over: (g, now) => {
    cracks(g, [[[-26, -196], [-12, -182], [-18, -170], [-2, -160]]], LAMPS.fire, 2.2);
    flame(g, [-4, 10], 2.1, now, 4); flame(g, [-28, 14], 1.3, now, 8); flame(g, [26, 14], 1.4, now, 2);
  },
  lights: (f) => [[0, 0, 180, '#ff9a3c', 1.1 * f], [0, -206, 170, '#ff7a2c', 1.1 * f], [0, -130, 90, '#fff0d8', 0.6]],
};

// ---------- Water ----------

const tide2: Level = {
  lamp: LAMPS.water, wide: 200,
  under: (g, now) => { pool(g, now, 196); },
  paint: (g, now, flicker) => {
    // A spring has broken through the roof.
    for (const [color, k] of [['#0b2c72', 1.12], ['#2f86e0', 1], ['#8fdcff', 0.62], ['#f2fdff', 0.28]] as const) {
      const s = (n: number): number => now.wave(0.5, n) * 5;
      g.fillStyle = color; g.fill(form([[-64 * k, -164], [-46 * k, -176 - 34 * k + s(0)], [-20 * k, -176 - 52 * k + s(1)], [4, -176 - 86 * k + s(2)], [26 * k, -176 - 54 * k + s(3)], [50 * k, -176 - 32 * k + s(4)], [66 * k, -164], [0, -156]]).path);
    }
    foam(g, now, [[-46, -212, 9], [-22, -232, 10], [4, -264, 12], [26, -234, 10], [50, -210, 9]]);
    at(g, [0, 0], 0, () => { tide(g, now, flicker, () => {
      const spill = form([[-58, -172], [0, -182], [58, -172], [62, -146], [44, -128 + now.wave(0.5) * 3], [20, -138], [-2, -120 + now.wave(0.5, 2) * 3], [-26, -138], [-46, -126 + now.wave(0.5, 4) * 3], [-62, -146]]);
      g.fillStyle = blendOf(g, [0, -182, 0, -120], ['#2f86e0', '#2f86e0', '#1d5cae']); g.fill(spill.path);
      inside(g, spill, () => { for (let i = 0; i < 12; i++) { const [t] = now.cycle(1, luck(i)); const x = -55 + i * 10; const y = -196 + t * 76; brushed(g, [[x, y - 12], [x, y], [x * 1.08, y + 14]], css(['#ffffff', '#8fdcff', '#14489a'][i % 3] ?? '#ffffff', 0.9), 4.6, 0.7); } });
      for (const k of SIDES) fall(g, now, mirrored(k, [[34, -172], [74, -160], [106, -110], [112, -40], [114, 14]]), 32, k + 3);
      cracks(g, SIDES.map((k) => mirrored(k, [[62, 4], [70, -24], [58, -44], [68, -64]])), LAMPS.water, 2.4);
    }); }, 1.1);
  },
  over: (g) => { cracks(g, [[[-16, -184], [-6, -172], [-12, -162], [2, -154]]], LAMPS.water, 2); },
  lights: (f) => [[0, 4, 170, '#8fe0ff', 0.9 * f], [0, -210, 130, '#8fd4ff', 1], [0, -130, 100, '#fff0d8', 0.5], ...SIDES.map((k) => [k * 116, -50, 90, '#8fe0ff', 0.9] as const)],
};

/** A wave that stands over the lodge and never breaks. */
function greatWave(g: G, now: Now): void {
  const s = (n: number): number => now.wave(0.5, n) * 4;
  const outer = curve([[-206, 20], [-206, -90], [-176, -190 + s(0)], [-104, -268 + s(1)], [-6, -296 + s(2)], [84, -272 + s(3)], [132, -208 + s(4)]], 10);
  const inner = curve([[-40, 20], [-92, -50], [-104, -126], [-76, -186 + s(1)], [-14, -218 + s(2)], [62, -222 + s(3)], [128, -200 + s(4)]], 10);
  const n = outer.length - 1;
  const row = (k: number): Point[] => outer.map((p, i) => between(p, nth(inner, i), k));
  const corners = (points: readonly Point[]): Corner[] => points.map(([x, y]) => [x, y]);
  const body = form([...corners(outer), ...corners([...inner].reverse())]);
  g.fillStyle = blendOf(g, [-206, 0, 60, 0], ['#1c5cb4', '#2f86e0', '#123f8c', '#0a2660']); g.fill(body.path);
  inside(g, body, () => {
    for (let i = 0; i < 9; i++) brushed(g, row(0.05 + i * 0.115), css(['#0e347c', '#3f9cf0', '#1a55ac'][i % 3] ?? '#0e347c', 0.85), 15, 0.1);
    for (let i = 0; i < 34; i++) {
      const [t] = now.cycle(0.5, luck(i * 3)); const from = Math.round(t * (n + 14)) - 14;
      const line = row(luck(i * 7) * 0.96 + 0.02).slice(Math.max(0, from), Math.max(0, from + 15));
      if (line.length > 2) brushed(g, line, css(['#ffffff', '#9fe4ff', '#5fbcff', '#0b2c72'][i % 4] ?? '#ffffff', 0.9), 3 + (i % 3) * 1.6, 0.8);
    }
    brushed(g, row(0.97), '#071c4c', 14, 0.3);
  });
  brushed(g, row(0.02), '#bff0ff', 5, 0.5);
  // The crest breaks into foam all the time, and drops fall from it.
  foam(g, now, Array.from({ length: 15 }, (_, i) => { const [x, y] = nth(outer, Math.round(n * (0.4 + (i / 14) * 0.6))); return [x, y + 2, 8 + Math.sin((i / 14) * Math.PI) * 6 + luck(i) * 5] as const; }));
  foam(g, now, [[122, -196, 13], [134, -184, 10], [108, -206, 12], [140, -200, 9], [128, -172, 7]]);
  for (let i = 0; i < 12; i++) { const [t] = now.cycle(1, luck(i * 5)); const x = 40 + luck(i) * 110; const y = -206 + t * t * 150; const r = (1.6 + luck(i * 3) * 2.6) * (1 - t * 0.6); g.fillStyle = css('#dff6ff', 1 - t); g.fill(oval(x + t * 8, y, r, r * 1.5).path); }
}
const tide3: Level = {
  lamp: LAMPS.water, wide: 215,
  under: (g, now) => { pool(g, now, 212); halo(g, -40, -190, 190, '#2f9dff', 0.35); },
  paint: (g, now, flicker) => {
    greatWave(g, now);
    at(g, [26, 0], 0, () => {
      for (const k of SIDES) bone(g, mirrored(k, [[70, 0], [96, -76], [76, -140], [30, -170]]), [17, 15, 11, 1], true);
      shell(g, [112, 126], ABYSS, LAMPS.water, [[[90, 8], [80, -24], [94, -48], [76, -76]], [[80, -24], [62, -34]], [[76, -76], [54, -92]]], () => { for (let row = 0; row < 5; row++) for (let i = -6; i < 7; i++) { const [x, y] = [i * 19 + (row % 2) * 9.5, -106 + row * 22]; brushed(g, [[x - 9, y - 7], [x, y + 3], [x + 9, y - 7]], ink(ABYSS.hi, 0.5), 2.6, 0.5); } });
      for (const k of SIDES) { bone(g, mirrored(k, [[112, 18], [132, -66], [112, -130], [66, -172]]), [22, 19, 14, 1], false, 3); bound(g, [k * 122, -30], 1.5, 12); }
      doorway(g, 0, 16, 47, 82, LAMPS.water, flicker);
      worn(g, [-34, -62], 1.26, now, spearHead);
    });
    foam(g, now, [[-176, 20, 12], [-150, 26, 14], [-120, 24, 13], [-92, 28, 10], [150, 24, 12], [176, 18, 10]]);
  },
  over: (g) => { cracks(g, [[[20, -154], [30, -145], [23, -137], [34, -130]]], LAMPS.water, 2); },
  lights: (f) => [[26, 0, 170, '#8fe0ff', 1 * f], [-60, -210, 220, '#9fd8ff', 1.1], [30, -130, 90, '#fff0d8', 0.6]],
};

// ---------- Wind ----------

const wind2: Level = {
  lamp: GOLD, wide: 185,
  paint: (g, now, flicker) => {
    for (const k of SIDES) {
      // A second pair of sails, higher than the first.
      const s = now.wave(0.5, k + 2) * 5;
      part(g, form([[k * 34, -196, true], [k * 84, -222 + s], [k * 148, -262 + s, true], [k * 136, -206 + s], [k * 140, -172 + s, true], [k * 88, -166], [k * 52, -150, true]]), M.TIP, { drop: 0, size: 0.9, paint: () => { for (const y of [-262, -174]) brushed(g, [[k * 38, -184], [k * 90, (y - 184) / 2 + s], [k * 146, y + s]], ink(M.TIP.low, 0.85), 4, 0.5); } });
    }
    // Wind blows out of the roof, and pulls at the hides.
    for (const k of SIDES) { const s = (n: number): number => now.wave(0.5, n + k) * 7; gust(g, now, [[k * 10, -176], [k * 40, -226 + s(0)], [k * 96, -240 + s(1)], [k * 176, -226 + s(2)]], 15, k + 4); gust(g, now, [[k * 50, -150], [k * 110, -160 + s(1)], [k * 190, -146 + s(2)]], 12, k + 7); }
    at(g, [0, 0], 0, () => { wind(g, now, flicker, () => {
      for (let i = 0; i < 3; i++) { const s = now.wave(0.5, i * 2) * 5; brushed(g, [[-112, -18 - i * 32], [-50, -34 - i * 32 + s], [44, -18 - i * 32 - s], [112, -34 - i * 32]], css('#d2fff4', 0.6), 6, 0.9); }
      cracks(g, SIDES.map((k) => mirrored(k, [[84, 2], [76, -26], [90, -50], [74, -76]])), LAMPS.air, 2.2);
    }); }, 1.1);
    blade(g, [0, -250], (now.phase * TAU) / 3, 1.5);
  },
  over: (g) => { cracks(g, [[[-16, -176], [-4, -166], [-10, -156], [4, -148]]], LAMPS.air, 1.8); },
  lights: (f) => [[0, 4, 160, '#ffc858', 0.85 * f], [0, -200, 150, '#a8fff0', 0.9], [0, -130, 100, '#fff0d8', 0.5], ...SIDES.map((k) => [k * 130, -80, 80, '#a8fff0', 0.7] as const)],
};

const wind3: Level = {
  lamp: GOLD, wide: 200,
  under: (g, now) => { halo(g, 0, -190, 190, '#2fb8b0', 0.4); at(g, [0, -62], 0, () => { whirl(g, now, 250, 50, 134); });
    // Wind that tears away from its rim.
    for (const [k, y, far] of [[-1, -318, 196], [1, -308, 200], [1, -262, 186], [-1, -250, 184]] as const) { const s = (n: number): number => now.wave(0.5, n + y) * 6; gust(g, now, [[k * 40, y + 26], [k * 112, y + 16 + s(0)], [k * 160, y - 8 + s(1)], [k * far, y - 30 + s(2)]], 11, k + y); }
  },
  paint: (g, now, flicker) => {
    for (const k of SIDES) bone(g, mirrored(k, [[66, 0], [100, -76], [102, -150], [76, -206]]), [20, 18, 13, 1], true, 3);
    const orbit = (front: boolean): void => { for (let i = 0; i < 3; i++) { const a = ((now.phase + i) / 3) * TAU; if (Math.sin(a) > 0 === front) at(g, [0, 0], 0, () => { blade(g, [Math.cos(a) * 150, -238 + Math.sin(a) * 30], (now.phase * TAU) / 3 * 2, 0.95 + Math.sin(a) * 0.2); }); } };
    orbit(false);
    shell(g, [122, 100], STORM, { ...LAMPS.air, glow: '#2fb0ac' }, [[[96, 8], [86, -22], [100, -42], [80, -64]], [[86, -22], [68, -32]]]);
    for (const k of SIDES) {
      bone(g, mirrored(k, [[120, 18], [150, -76], [154, -160], [112, -236]]), [27, 23, 16, 1], false, 4); bound(g, [k * 138, -34], 1.5, 15);
      const s = (n: number): number => now.wave(0.5, n + k) * 7;
      const line: Point[] = [[k * 154, -146], [k * 166, -126 + s(0)], [k * 178, -102 + s(1.3)], [k * 174, -66 + s(2.6)]];
      brushed(g, line, ink(k < 0 ? M.TIP.deep : M.CLOUD.deep), 20, 0.5); brushed(g, line, ink(k < 0 ? M.TIP.base : M.CLOUD.base), 15, 0.5); brushed(g, line.map(([x, y]): Point => [x - 3, y]), ink(k < 0 ? M.TIP.hi : M.CLOUD.hi), 4, 0.6);
    }
    orbit(true);
    for (let i = 0; i < 9; i++) { const x = -56 + i * 14; feather(g, [x, -78 - (1 - Math.abs(x) / 56) * 14], Math.PI / 2 - x * 0.004 + now.wave(0.5, i) * 0.06, 32, 15, i % 2 === 0 ? M.PLUME : M.TIP, i % 2 === 0 ? M.TIP : null); }
    doorway(g, 0, 16, 44, 76, GOLD, flicker);
    worn(g, [-34, -66], 1.22, now, slingerHead);
  },
  over: (g) => { cracks(g, [[[-32, -167], [-22, -159], [-29, -151], [-20, -145]]], LAMPS.air, 1.8); },
  lights: (f) => [[0, 4, 150, '#ffc858', 0.9 * f], [0, -210, 200, '#a8fff0', 1], [0, -110, 90, '#fff0d8', 0.55]],
};

// ---------- Stone ----------

const GREEN: Lamp = { ...LAMPS.earth, hot: '#e8ff8a' };
/** A slab that leans, with moss on its top and light in its cracks. */
function slab(g: G, [x, y]: Point, w: number, h: number, lean: number, m: Material, seed: number, lit: boolean): void {
  at(g, [x, y], lean, () => {
    rock(g, [[-w / 2, 10], [-w * 0.48, -h * 0.72], [-w * 0.2, -h], [w * 0.26, -h * 0.9], [w * 0.5, -h * 0.58], [w / 2, 10]], m, Math.min(1.4, h / 110), () => {
      for (const [q, side] of [[0.3, -1], [0.55, 1], [0.74, -1]] as const) stroke(g, [[side * w * 0.5, -h * q], [side * w * 0.2, -h * (q + 0.06)], [side * w * 0.26, -h * (q + 0.14)]], ink(m.deep, 0.85), 2.6, false);
    });
    turf(g, [[-w * 0.42, -h * 0.76], [-w * 0.2, -h * 0.97], [w * 0.1, -h * 0.94], [w * 0.38, -h * 0.74]], 9, seed);
    if (lit) cracks(g, [[[-w * 0.1, -4], [w * 0.1, -h * 0.2], [-w * 0.12, -h * 0.34], [w * 0.06, -h * 0.52]], [[w * 0.1, -h * 0.2], [w * 0.3, -h * 0.28]]], LAMPS.earth, 2.8);
  });
}
const stone2: Level = {
  lamp: GREEN, wide: 200,
  paint: (g, now, flicker) => {
    for (const [i, [x, y, h, lean]] of ([[-74, -140, 62, -0.5], [-36, -160, 78, -0.2], [0, -160, 100, 0.02], [40, -160, 82, 0.22], [78, -140, 60, 0.5]] as const).entries()) { halo(g, x * 1.2, y - h * 0.5, 44, LAMPS.earth.glow, 0.35 + 0.12 * now.wave(0.5, i)); crystal(g, [x, y], h, LAMPS.earth, lean); }
    for (const k of SIDES) slab(g, [k * 128, 0], 66, k < 0 ? 196 : 184, k * -0.16, M.STONE, k + 3, false);
    at(g, [0, 0], 0, () => { stones(g, now, flicker, () => { cracks(g, SIDES.map((k) => mirrored(k, [[78, 2], [84, -26], [74, -48], [88, -74]])), LAMPS.earth, 2.4); }); }, 1.1);
    for (const k of SIDES) { slab(g, [k * 164, 20], 52, k < 0 ? 112 : 100, k * -0.14, M.STONE, k + 8, true); crystal(g, [k * 138, 26], 34, LAMPS.earth, k * 0.2); }
  },
  over: (g) => { cracks(g, [[[-4, -196], [5, -184], [-4, -174], [4, -162]]], LAMPS.earth, 2); },
  lights: (f) => [[0, 0, 165, '#e8ff8a', 0.8 * f], [0, -200, 120, '#cdf56a', 0.9], [0, -130, 110, '#fff0d8', 0.5], ...SIDES.map((k) => [k * 160, -30, 80, '#d8ff8a', 0.8] as const)],
};
const stone3: Level = {
  lamp: GREEN, wide: 215,
  paint: (g, now, flicker) => {
    // The lodge is inside a mountain now.
    // Gems grow out of its clefts. No water here: that would look like an infusion.
    for (const [i, [x, y, h, lean]] of ([[-58, -232, 62, -0.42], [-38, -250, 84, -0.2], [66, -240, 92, 0.24], [88, -222, 62, 0.5]] as const).entries()) { halo(g, x * 1.1, y - h * 0.5, 46, LAMPS.earth.glow, 0.4 + 0.14 * now.wave(0.5, i)); crystal(g, [x, y], h, LAMPS.earth, lean); }
    sprite3(g);
    for (const [i, [x, y, h, lean]] of ([[100, -128, 66, 0.3], [84, -134, 46, -0.05], [116, -112, 40, 0.62], [-102, -124, 52, -0.34], [-88, -134, 38, 0.02]] as const).entries()) { halo(g, x, y - h * 0.4, 40, LAMPS.earth.glow, 0.4 + 0.14 * now.wave(0.5, i * 2)); crystal(g, [x, y], h, LAMPS.earth, lean); }
    for (const k of SIDES) for (const [x, y, h, lean] of [[150, 24, 50, 0.24], [172, 28, 32, 0.4], [130, 30, 28, -0.1]] as const) crystal(g, [k * x, y], h, LAMPS.earth, k * lean);
    doorway(g, 0, 16, 48, 80, GREEN, flicker);
    worn(g, [-16, -82], 1.2, now, bearerHead);
  },
  over: (g, now) => {
    cracks(g, [[[-4, -192], [5, -180], [-4, -168], [4, -156]]], LAMPS.earth, 2.2);
    for (let i = 0; i < 9; i++) { const [t, n] = now.cycle(0.5, i / 9); const r = 2.6 * Math.sin(t * Math.PI); const [x, y] = [(luck(i * 3 + n) - 0.5) * 300, -40 - t * 190]; halo(g, x, y, 11 * Math.sin(t * Math.PI), '#8ee02c', 0.7); g.fillStyle = '#f2ffb0'; g.fill(oval(x, y, r).path); }
  },
  lights: (f) => [[0, 0, 165, '#e8ff8a', 0.9 * f], [0, -170, 110, '#fff0d8', 0.6], [-90, -190, 130, '#cdf56a', 0.6], [90, -190, 130, '#b8f0d0', 0.6], ...SIDES.map((k) => [k * 156, -10, 90, '#d8ff8a', 0.9] as const)],
};
function sprite3(g: G): void {
  slab(g, [-70, 0], 122, 276, -0.16, CLIFF, 2, false); slab(g, [84, 0], 124, 262, 0.18, CLIFF, 5, false); slab(g, [6, 0], 138, 350, 0.03, M.STONE, 9, false);
  slab(g, [-134, 8], 96, 196, -0.1, CLIFF, 12, true); slab(g, [138, 8], 96, 180, 0.1, CLIFF, 15, true);
  rock(g, [[-118, 16], [-112, -76], [-70, -132], [-20, -148], [30, -146], [78, -126], [114, -70], [118, 16]], CLIFF, 1.4);
  turf(g, [[-104, -92], [-76, -124], [-44, -142], [-8, -150], [30, -148], [66, -134], [98, -98]], 13, 4);
  for (const k of SIDES) { rock(g, mirrored(k, [[44, 18], [50, -46], [66, -60], [78, -38], [76, 20]]), M.STONE, 0.6); rock(g, mirrored(k, [[170, 24], [176, -34], [192, -46], [204, -20], [204, 26]]), M.STONE, 0.6); turf(g, mirrored(k, [[178, -36], [192, -44]]), 7, k + 20); }
  rock(g, [[-78, -54], [-68, -92], [0, -106], [68, -92], [78, -54], [46, -72], [0, -78], [-46, -72]], M.STONE, 0.7);
}

const FIRST: Record<LevelledUnit, { paint: Lodge; lamp: Lamp; shine: string }> = {
  melee: { paint: ember, lamp: LAMPS.fire, shine: '#ffb878' },
  antiArmor: { paint: tide, lamp: LAMPS.water, shine: '#a8e6ff' },
  ranged: { paint: wind, lamp: GOLD, shine: '#d0fff0' },
  armored: { paint: stones, lamp: LAMPS.earth, shine: '#eaffb0' },
};
const first = (type: LevelledUnit): Level => {
  const { paint, lamp } = FIRST[type];
  return { paint, lamp, wide: 150, lights: (f) => [[0, 4, 150, lamp.hot, 0.8 * f], [0, -40, 120, lamp.glow, 0.5], [0, -112, 92, '#fff0d8', 0.5], ...SIDES.map((k) => [k * 102, -60, 62, lamp.hot, 0.8] as const)] };
};
const LEVELS: Record<LevelledUnit, Record<Look, Level>> = {
  melee: { 1: first('melee'), 2: ember2, 3: ember3 },
  antiArmor: { 1: first('antiArmor'), 2: tide2, 3: tide3 },
  ranged: { 1: first('ranged'), 2: wind2, 3: wind3 },
  armored: { 1: first('armored'), 2: stone2, 3: stone3 },
};

export function lodge(g: G, type: LevelledUnit, level: Look, phase: number): void {
  const { under, paint, over, lights, lamp, wide } = LEVELS[type][level];
  const now = nowAt(phase);
  const flicker = 1 + now.wave(1.5) * 0.05 + now.wave(4, 2) * 0.03;
  light.color = FIRST[type].shine;
  bed(g, wide, lamp, 0.7 * flicker);
  under?.(g, now, flicker);
  onStage(g, (body) => { paint(body, now, flicker); }, level === 1 ? [175, 300, 175, 40] : [230, 390, 230, 50], { ambient: MOONLIT, lights: lights(flicker) });
  over?.(g, now, flicker);
}
