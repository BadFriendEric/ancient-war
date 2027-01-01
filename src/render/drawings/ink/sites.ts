// Where gatherers work: a sleeping giant of each element, with half closed eyes that glow. The faces are high up, because
// gatherers stand in front of them. Everything repeats every two seconds.
import type { ElementType } from '../../../sim';
import { bone, fang, flame, LAMPS, type Lamp, MOONLIT, type Now, nowAt, turf } from './home';
import { ink, light, M, type Material, part } from './kit';
import { crystal } from './lodges';
import { at, blendOf, brushed, type Corner, css, curve, form, type G, halo, inside, luck, oval, type Point, shine, sprite, stroke, TAU } from './paint';
import { type Night, onStage } from './stage';
import { rock } from './stoneBearer';

const SIDES = [-1, 1] as const;
const BOX = [-135, -215, 135, 50] as const;
const mirrored = (k: number, points: readonly Point[]): Point[] => points.map(([x, y]) => [x * k, y]);
type Lights = Night['lights'];
interface Site { paint: (g: G, now: Now) => void; over?: (g: G, now: Now) => void; lights: (now: Now) => Lights; shine: string }

const ASH: Material = { hi: '#a890a4', base: '#5c4658', low: '#34243a', deep: '#120a18' };
const SLATE: Material = { hi: '#c4d4f0', base: '#7484a8', low: '#414f78', deep: '#141b38' };
const MUD: Material = { hi: '#c2c8a8', base: '#7c846c', low: '#4a5448', deep: '#171f1c' };
const DUNE: Material = { hi: '#cfe0e6', base: '#7f98a8', low: '#485e74', deep: '#141f30' };

/** A heavy lid, and light below it. */
function sleepy(g: G, x: number, y: number, k: number, size: number, lamp: Lamp, lid: Material, open: number): void {
  at(g, [x, y], 0, () => {
    g.fillStyle = '#04010a'; g.fill(form([[-20, 4], [-10, -11], [14, -15], [24, -4], [16, 10], [-4, 13]]).path);
    halo(g, 0, 3, 32, lamp.glow, 0.95);
    const h = 5 + open * 2;
    shine(g, form([[-14, 3, true], [0, 4 - h], [17, 1 - h, true], [13, 6], [0, 9]]), lamp.hot, lamp.glow, 9);
    g.fillStyle = lamp.core; g.fill(form([[-8, 4, true], [1, 5 - h * 0.7], [12, 2 - h * 0.7, true], [7, 5]]).path);
    part(g, form([[-24, 5, true], [-16, -10], [6, -22], [28, -20, true], [24, -7], [4, -4 - open], [-10, 2 - open]]), lid, { drop: 3, size: 0.55 });
  }, k * size, size);
}
const cracks = (g: G, lines: readonly (readonly Point[])[], lamp: Lamp, wide = 3): void => { for (const line of lines) { stroke(g, line, css(lamp.deep), wide * 2.4, false); g.save(); g.shadowColor = lamp.glow; g.shadowBlur = 7; stroke(g, line, lamp.glow, wide * 1.3, false); g.restore(); stroke(g, line, lamp.core, wide * 0.5, false); } };
const ground = (g: G, color: string): void => { at(g, [0, 10], 0, () => { halo(g, 0, 0, 140, '#03040e', 0.9); halo(g, 0, 0, 118, '#03040e', 0.8); halo(g, 0, 0, 128, color, 0.4); }, 1, 0.3); };

// ---------- Fire ----------

const fire: Site = {
  shine: '#ffb060',
  lights: (now) => [[0, 2, 130, '#ff8a3c', 1.1 + now.wave(1) * 0.08], [0, -120, 90, '#ff9a4a', 0.9], ...SIDES.map((k) => [k * 27, -56, 36, '#ffb060', 0.7] as const)],
  paint: (g, now) => {
    sprite(g, 'site-fire', BOX, (s) => {
      for (const [x, w, h] of [[-104, 24, 54], [-84, 26, 92], [-62, 26, 116], [106, 24, 60], [86, 26, 104], [64, 26, 124]] as const) rock(s, [[x - w / 2, 14], [x - w / 2 + 2, -h], [x - w * 0.1, -h - 12], [x + w / 2, -h + 4], [x + w / 2, 14]], ASH, 0.7);
      for (const k of SIDES) bone(s, mirrored(k, [[44, -78], [80, -94], [98, -130], [88, -170]]), [26, 22, 14, 1], false, 5);
      rock(s, [[-94, 18], [-80, -40], [-58, -78], [-42, -118], [-32, -128], [-16, -112], [6, -118], [22, -110], [36, -130], [48, -106], [62, -72], [82, -38], [96, 18]], ASH, 1.6, () => {
        s.save(); s.globalCompositeOperation = 'screen'; halo(s, 0, 0, 84, '#ff5a14', 0.7); halo(s, 2, -122, 46, '#ff7a1c', 0.9); s.restore();
      });
      cracks(s, [[[-76, 12], [-64, -16], [-72, -34], [-58, -52]], [[78, 12], [66, -12], [74, -32], [60, -50]], [[-6, -92], [2, -80], [-4, -70], [4, -58]], [[-64, -16], [-52, -10]], [[66, -12], [54, -4]]], LAMPS.fire, 2.6);
      // Its jaws.
      s.fillStyle = '#0b0208'; s.fill(form([[-46, 16, true], [-42, -22], [-22, -40], [22, -40], [42, -22], [48, 16, true]]).path);
      for (const [x, y, r] of [[-96, 28, 15], [-74, 34, 10], [98, 26, 16], [78, 34, 9]] as const) { rock(s, [[x - r, y], [x - r * 0.8, y - r * 0.9], [x + r * 0.2, y - r * 1.2], [x + r, y - r * 0.5], [x + r, y]], ASH, 0.5); cracks(s, [[[x - r * 0.4, y - 2], [x, y - r * 0.6], [x + r * 0.5, y - r * 0.5]]], LAMPS.fire, 1.4); }
    });
    const heat = now.wave(0.5) * 0.5 + 0.5;
    for (const k of SIDES) sleepy(g, k * 28, -58, k, 1, LAMPS.fire, ASH, heat);
    const lava = (points: readonly Point[], color: string, seed: number): void => { g.fillStyle = color; g.fill(form(points.map(([x, y]) => [x + (y > 10 ? now.wave(1, seed + x) * 2 : 0), y])).path); };
    halo(g, 0, 10, 80, '#ff6a18', 0.7);
    lava([[-32, 0], [-25, -24], [0, -32], [25, -24], [32, 0], [64, 20], [30, 36], [-26, 37], [-64, 21]], '#b81c14', 0);
    lava([[-22, 2], [-16, -21], [16, -21], [22, 2], [48, 18], [18, 30], [-22, 30], [-46, 18]], '#ff6a1c', 1);
    lava([[-10, 0], [-7, -15], [7, -15], [10, 0], [26, 15], [0, 22], [-24, 15]], '#ffd070', 2);
    for (let i = 0; i < 5; i++) { const [t] = now.cycle(0.5, i / 5); const x = (luck(i + 2) - 0.5) * 60 * t; brushed(g, [[x - 9, -18 + 44 * t], [x, -15 + 44 * t], [x + 9, -18 + 44 * t]], css('#fff3c4', Math.sin(t * Math.PI)), 4, 0.7); }
    for (const [x, long] of [[-32, 26], [-14, 15], [14, 15], [32, 26]] as const) fang(g, [x, -40], 0, long, 7);
    for (const [x, y, r] of [[-36, 23, 10], [32, 26, 8]] as const) { g.fillStyle = '#1a0810'; g.fill(oval(x, y + now.wave(0.5, x) * 1.5, r, r * 0.45).path); }
  },
  over: (g, now) => { flame(g, [-10, -112], 1.5, now, 3); flame(g, [20, -106], 1.1, now, 8); },
};

// ---------- Water ----------

const water: Site = {
  shine: '#b8ecff',
  lights: (now) => [[0, 8, 130, '#5fb8ff', 1 + now.wave(0.5) * 0.06], [0, -140, 80, '#5ab0ff', 0.7], ...SIDES.map((k) => [k * 42, -70, 38, '#9fe0ff', 0.8] as const)],
  paint: (g, now) => {
    for (const [i, [x, h]] of ([[-66, 52], [66, 52], [-36, 84], [36, 84], [0, 112]] as const).entries()) { halo(g, x * 1.2, -96 - h * 0.5, 40, LAMPS.water.glow, 0.3 + 0.15 * now.wave(0.5, i)); crystal(g, [x, -84], h, LAMPS.water, x * 0.006); }
    sprite(g, 'site-water', BOX, (s) => {
      for (const k of SIDES) {
        for (const [y, far] of [[-52, 124], [-26, 118]] as const) part(s, form([[k * 78, y + 10], [k * far, y - 16, true], [k * (far - 12), y + 4], [k * (far + 2), y + 16, true], [k * 82, y + 24]]), M.TIDE, { drop: 2, size: 0.5, paint: () => { brushed(s, [[k * 80, y + 16], [k * far, y]], '#bdf2ff', 2.4, 0.4); } });
      }
      rock(s, [[-90, 14], [-96, -48], [-76, -96], [-32, -122], [32, -122], [76, -96], [96, -48], [90, 14]], SLATE, 1.6, () => {
        for (const k of SIDES) for (const d of [0, 1, 2]) brushed(s, mirrored(k, [[58 + d * 10, 12], [66 + d * 9, -14], [56 + d * 10, -36]]), ink('#0f1838', 0.8), 3, 0.4);
        s.save(); s.globalCompositeOperation = 'screen'; halo(s, 0, 4, 86, '#2f8fff', 0.75); s.restore();
      });
      part(s, form([[-34, -116], [0, -124], [34, -116], [18, -80], [0, -62], [-18, -80]]), SLATE, { drop: 3, size: 0.8 });
      for (const k of SIDES) turf(s, mirrored(k, [[88, -62], [82, -80], [72, -96], [56, -108], [40, -116]]), 10, k + 5);
      cracks(s, [[[-14, -108], [0, -94], [14, -108]], [[-7, -84], [0, -77], [7, -84]]], LAMPS.water, 2.6);
      s.fillStyle = '#03061a'; s.fill(form([[-52, 10, true], [-46, -42], [0, -60], [46, -42], [52, 10, true]]).path);
    });
    for (const k of SIDES) sleepy(g, k * 42, -74, k, 1, LAMPS.water, SLATE, 0.5 + 0.5 * now.wave(0.5));
    // The spring pours out of its mouth.
    const fall = form([[-32, -46, true], [32, -46, true], [42 + now.wave(1) * 2, 14, true], [-42 + now.wave(1, 1) * 2, 14, true]]);
    g.fillStyle = blendOf(g, [0, -46, 0, 14], ['#0f3f96', '#2f86e0', '#9fe4ff']); g.fill(fall.path);
    inside(g, fall, () => { for (let i = 0; i < 16; i++) { const [t] = now.cycle(1, luck(i)); const x = -30 + i * 4; const y = -60 + t * 74; brushed(g, [[x, y - 14], [x * 1.1, y], [x * 1.24, y + 16]], css(i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#7fd4ff' : '#0f3f96', 0.9), 4, 0.7); } });
    for (const [x, long] of [[-38, 27], [-17, 15], [17, 15], [38, 27]] as const) fang(g, [x, -52], 0, long, 7.5);
    // The pool, with rings and foam.
    const pool = oval(0, 16, 106, 25);
    g.fillStyle = blendOf(g, [0, -8, 0, 40], ['#9fe4ff', '#2f86e0', '#123f8c']); g.fill(pool.path);
    inside(g, pool, () => {
      for (let i = 0; i < 4; i++) { const [t] = now.cycle(0.5, i / 4); g.strokeStyle = css(i % 2 === 0 ? '#eafaff' : '#4fb0f4', 1 - t); g.lineWidth = 4 * (1 - t) + 0.6; g.stroke(oval(0, 12, 24 + t * 84, (24 + t * 84) * 0.24).path); }
      for (let i = 0; i < 12; i++) { const x = (luck(i * 3) - 0.5) * 190; const y = 6 + luck(i * 5) * 28 + now.wave(0.5, i); brushed(g, [[x - 10, y], [x, y - 1], [x + 10, y]], css('#dff6ff', 0.55), 1.6, 0.7); }
    });
    for (let i = 0; i < 11; i++) { const [t] = now.cycle(1, i / 11); const r = 7.5 - t * 4; g.fillStyle = css('#f4fcff', 0.95 - t * 0.4); g.fill(oval((i - 5) * 9.4, 8 - Math.sin(t * Math.PI) * 13, r, r * 0.85).path); }
    sprite(g, 'site-water-front', BOX, (s) => { for (const [x, y, r] of [[-104, 24, 17], [-84, 38, 12], [88, 36, 14], [110, 22, 15]] as const) rock(s, [[x - r, y], [x - r * 0.7, y - r * 0.9], [x + r * 0.2, y - r * 1.1], [x + r, y - r * 0.4], [x + r * 0.9, y]], SLATE, 0.5); });
  },
};

// ---------- Earth ----------

const earth: Site = {
  shine: '#eaffb0',
  lights: (now) => [[0, -10, 130, '#b8e85a', 0.55 + now.wave(0.5) * 0.06], [0, -130, 90, '#c8f46a', 0.8], ...SIDES.flatMap((k) => [[k * 34, -46, 42, '#d8ff8a', 0.8], [k * 98, 0, 50, '#b8e85a', 0.7]] as const)],
  paint: (g, now) => {
    for (const [i, [x, y, h, lean]] of ([[-62, -72, 66, -0.6], [62, -72, 70, 0.6], [-32, -92, 80, -0.25], [34, -92, 76, 0.28], [0, -94, 98, 0]] as const).entries()) { halo(g, x * 1.3, y - h * 0.6, 42, LAMPS.earth.glow, 0.3 + 0.15 * now.wave(0.5, i)); crystal(g, [x, y], h, LAMPS.earth, lean); }
    sprite(g, 'site-earth', BOX, (s) => {
      rock(s, [[-84, 20], [-96, -38], [-82, -86], [-38, -112], [38, -112], [82, -86], [98, -38], [86, 20]], MUD, 1.6, () => {
        for (const k of SIDES) for (const line of [[[88, -14], [64, -18], [50, -10]], [[86, 6], [62, 2], [52, 10]], [[40, -24], [48, -10], [40, 2], [50, 14]]] as Point[][]) stroke(s, mirrored(k, line), ink('#131a14', 0.85), 2.8, false);
      });
      // Hair of moss, with flowers that open at night.
      for (let row = 0; row < 3; row++) turf(s, Array.from({ length: 9 }, (_, i): Point => { const a = Math.PI * (1.02 + (i / 8) * 0.96); return [Math.cos(a) * (92 - row * 9), -52 + Math.sin(a) * (60 - row * 13)]; }), 13, row * 9);
      for (const [x, y, c] of [[-78, -78, 0], [-50, -102, 1], [-12, -106, 2], [26, -104, 0], [58, -94, 1], [82, -70, 2]] as const) for (let n = 0; n < 6; n++) { const a = (n / 6) * TAU; s.fillStyle = n === 5 ? '#ffb84a' : ['#eaf2ff', '#b8a8ff', '#ffe0a0'][c] ?? '#ffffff'; s.fill(oval(x + (n === 5 ? 0 : Math.cos(a) * 4), y + (n === 5 ? 0 : Math.sin(a) * 3.3), 2.9).path); }
      cracks(s, SIDES.map((k) => mirrored(k, [[80, -40], [66, -27], [78, -14], [62, -1]])), LAMPS.earth, 2.6);
      rock(s, [[-15, -58], [0, -64], [15, -56], [24, -14], [0, -2], [-24, -14]], MUD, 0.8);
      for (const k of SIDES) { s.fillStyle = '#070c08'; s.fill(form(mirrored(k, [[16, -16], [4, -12], [9, -7]]).map(([x, y]): Corner => [x, y, true])).path); }
      s.fillStyle = '#050805'; s.fill(form([[-46, 16, true], [-36, 2], [36, 2], [46, 16, true], [30, 22], [-30, 22]]).path);
      for (const [x, long] of [[-26, 26], [26, 26], [-8, 13], [8, 13]] as const) fang(s, [x, 21], Math.PI, long, 7);
      for (const k of SIDES) for (let i = 0; i < 5; i++) { const a = -1.57 + (i - 2) * 0.38; const [x, y] = [k * 76, 36]; brushed(s, [[x, y], [x + Math.cos(a) * 13, y + Math.sin(a) * 17], [x + Math.cos(a) * 30, y + Math.sin(a) * 27 + 6]], i % 2 === 0 ? ink(M.MOSS.base) : ink(M.MOSS.hi), 6, 0.7); }
      for (const [x, y, z] of [[-54, 40, 1], [52, 42, 1.1], [66, 38, 0.7]] as const) { halo(s, x, y - 14 * z, 17 * z, '#5fe0ff', 0.6); part(s, form([[x - 3 * z, y], [x - 2 * z, y - 11 * z], [x + 2 * z, y - 11 * z], [x + 3 * z, y]]), M.BONE, { drop: 1, size: 0.2 }); part(s, form([[x - 11 * z, y - 9 * z], [x - 6 * z, y - 19 * z], [x + 6 * z, y - 19 * z], [x + 11 * z, y - 9 * z], [x, y - 7 * z]]), M.TIDE, { drop: 1, size: 0.3 }); for (const [dx, dy] of [[-4, -14], [3, -16], [6, -11]] as const) { s.fillStyle = '#e6fbff'; s.fill(oval(x + dx * z, y + dy * z, 1.5 * z).path); } }
    });
    for (const k of SIDES) sleepy(g, k * 36, -46, k, 1.05, LAMPS.earth, MUD, 0.5 + 0.5 * now.wave(0.5));
    for (const [x, y, h, lean] of [[-106, 22, 48, -0.24], [-90, 32, 30, 0.2], [108, 20, 52, 0.22], [92, 32, 26, -0.15]] as const) crystal(g, [x, y], h, LAMPS.earth, lean);
  },
  over: (g, now) => { for (let i = 0; i < 9; i++) { const [t, n] = now.cycle(0.5, i / 9); const x = (luck(i * 3 + n) - 0.5) * 220; shine(g, oval(x + now.wave(0.5, i) * 6, 10 - t * 150, 2.4 * Math.sin(t * Math.PI)), '#f2ffb0', '#8ee02c', 7); } },
};

// ---------- Air ----------

const air: Site = {
  shine: '#dffff6',
  lights: (now) => [[now.wave(0.5) * 6, -90, 120, '#8ff5e2', 0.9], [0, 0, 110, '#6fd8d0', 0.45]],
  paint: (g, now) => {
    for (const r of [60, 86, 112]) { g.strokeStyle = css('#a8dce4', 0.35); g.lineWidth = 3; g.stroke(oval(0, 12, r, r * 0.27).path); }
    sprite(g, 'site-air', BOX, (s) => {
      for (const k of SIDES) {
        rock(s, mirrored(k, [[38, 26], [50, -8], [72, -36], [100, -30], [120, 4], [116, 28]]), DUNE, 1);
        bone(s, mirrored(k, [[70, 8], [112, -56], [110, -132], [54, -194]]), [46, 40, 26, 1], false, 9);
        cracks(s, [mirrored(k, [[84, -24], [96, -30], [108, -24]]), mirrored(k, [[98, -66], [110, -72], [122, -66]]), mirrored(k, [[94, -108], [106, -114], [116, -108]])], LAMPS.air, 2.4);
        for (let i = 0; i < 3; i++) part(s, oval(k * (110 - i), -122 - i * 6, 18, 4, k * -0.1), k < 0 ? M.TIP : M.CLOUD, { drop: 1, size: 0.25 });
      }
    });
    for (const k of SIDES) { const s = (n: number): number => now.wave(0.5, n + k) * 7; const line: Point[] = [[k * 108, -122], [k * 108 + 14, -104 + s(0)], [k * 108 + 22, -80 + s(1.3)], [k * 108 + 16, -48 + s(2.6)]]; brushed(g, line, '#05060f', 19, 0.5); brushed(g, line, ink(k < 0 ? M.TIP.base : M.CLOUD.base), 15, 0.5); brushed(g, line.map(([x, y]): Point => [x - 3, y]), ink(k < 0 ? M.TIP.hi : M.CLOUD.hi), 4, 0.6); }
    whirl(g, now, 146, 18, 62);
    const x = now.wave(0.5, 1) * 6;
    for (const k of SIDES) sleepy(g, k * 22 + x, -100, k, 1, { ...LAMPS.air, core: '#ffffff', hot: '#ffe8a0', glow: '#ffb040' }, M.CLOUD, 0.5 + 0.5 * now.wave(0.5));
    stroke(g, curve([[-13 + x, -75], [-4 + x, -70], [6 + x, -71], [14 + x, -77]]), '#0c2c3a', 4);
    for (let i = 0; i < 7; i++) {
      const a = now.phase * TAU + (i / 7) * TAU;
      if (Math.sin(a) < -0.5) continue;
      const p: Point = [Math.cos(a) * (62 + (i % 3) * 9), -28 - i * 21 + Math.sin(a) * 13];
      at(g, p, a, () => { if (i % 2 === 0) { const r = 6 + (i % 3) * 2; part(g, form([[-r, r * 0.5, true], [-r * 0.6, -r, true], [r * 0.7, -r * 0.8, true], [r, r * 0.6, true]]), DUNE, { drop: 1, size: 0.25 }); } else brushed(g, [[-10, 0], [0, -3], [11, 0]], i % 3 === 0 ? '#ff9a4a' : '#b4f0a0', 8, 0.8); });
    }
  },
};
/** A whirlwind that stands on 0,0: bands of a brush that run around it, the ones in front over the ones behind. */
export function whirl(g: G, now: Now, high: number, low: number, top: number): void {
  halo(g, 0, -high * 0.6, top * 1.9, '#2fb8b0', 0.45);
  const rows = 22;
  const ring = (i: number): [number, number, number] => { const k = i / (rows - 1); return [now.wave(0.5, k * 3) * 6 * k, -k * high, low + (top - low) * k ** 1.15]; };
  const edge = Array.from({ length: rows }, (_, i) => ring(i));
  const body = form([...edge.map(([x, y, r]): Corner => [x - r, y]), ...[...edge].reverse().map(([x, y, r]): Corner => [x + r, y])]);
  g.fillStyle = blendOf(g, [-top, 0, top, 0], [css('#a6f2e6', 0.75), css('#2f8c94', 0.8), css('#0a2c3a', 0.85)]); g.fill(body.path);
  for (const front of [false, true]) for (let i = 0; i < rows; i++) {
    const [x, y, r] = ring(i);
    for (let n = 0; n < 4; n++) {
      const from = (n / 4) * TAU + i * 0.9 + now.phase * TAU * (i % 2 === 0 ? 2 : 1);
      const line = Array.from({ length: 7 }, (_, q): Point => { const a = from + (q / 6) * 2.1; return [x + Math.cos(a) * r, y + Math.sin(a) * r * 0.3]; });
      if (Math.sin(from + 1.05) > 0 !== front) continue;
      const color = front ? (['#0f4452', '#3fb0b4', '#a6f2e6', '#f6fffd'][(i + n) % 4] ?? '#ffffff') : (['#0a2c3a', '#1f6a78'][n % 2] ?? '#0a2c3a');
      brushed(g, line, css(color, front ? 0.92 : 0.85), (front ? 7 : 8) * (0.55 + (r / top) * 0.6) * ((i + n) % 4 === 3 ? 0.45 : 1), 0.8);
    }
  }
}

const SITES: Record<ElementType, Site> = { fire, water, earth, air };
export function site(g: G, element: ElementType, phase: number): void {
  const now = nowAt(phase);
  const { paint, over, lights, shine: front } = SITES[element];
  light.color = front;
  ground(g, LAMPS[element].glow);
  onStage(g, (body) => { paint(body, now); }, [145, 220, 145, 50], { ambient: MOONLIT, lights: lights(now) });
  over?.(g, now);
}
