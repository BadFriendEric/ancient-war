// The Watchfire, the Healing Pool, the War Drums and the Sky Sling.
import { clamp, lerp } from '../draw';
import { bump, mirrored, ripple, SIDES, span, spray, standard } from './hutKit';
import { bone, bound, cracks, fang, LAMPS, type Now, nowAt, post, type Tribe, turf } from './home';
import { leaf } from './flora';
import { ink, M, type Material, part } from './kit';
import { raise } from './lodgeLevels';
import { ease } from './motion';
import { angle, at, blendOf, brushed, type Corner, css, curve, form, type G, halo, inside, luck, nth, oval, type Point, ribbon, shine, sprite, stroke, TAU } from './paint';
import { rock } from './stoneBearer';
import { type Tongue, layered, TONES, tongues } from './tones';
import { stone } from './wild';
import { feather } from './windSlinger';

/** How large each of them is: what is painted to the left, above, to the right and below. */
const AREA = [230, 350, 230, 70] as const;
type Hut = (g: G, phase: number) => void;

// ---------- Watchfire ----------

/** A great cat of fire that looks to the right. */
const SKULL: readonly Corner[] = [[-46, 22], [-56, -14], [-46, -44], [-30, -84, true], [-16, -58], [4, -62], [30, -54], [44, -40], [72, -36], [90, -24], [88, -10, true], [60, -6], [36, 0], [10, 16], [-14, 34]];
const JAW: readonly Corner[] = [[-30, -2], [6, 0], [36, 2], [72, -2, true], [74, 9], [52, 18], [18, 24], [-22, 24]];
function fireHead(g: G, now: Now, gape: number): void {
  const a = now.phase * TAU * 2;
  halo(g, 0, -20, 130, '#ff5a14', 0.55);
  // Its mane is blown back and up.
  tongues(g, Array.from({ length: 9 }, (_, i): Tongue => ({ root: [-20 + Math.cos(2 + i * 0.33) * 26, -14 + Math.sin(2 + i * 0.33) * 40], turn: 2.75 + i * 0.2, long: 66 + (i % 3) * 20, wide: 32, bend: 0.5 - i * 0.05, sway: a + i * 1.7 })), TONES.fire);
  const layer = (points: readonly Corner[], [cx, cy]: Point, k: number, color: string) => { g.fillStyle = color; g.fill(form(points.map(([x, y, sharp]): Corner => { const p: Point = [cx + (x - cx) * k, cy + (y - cy) * k]; return sharp === true ? [...p, true] : p; })).path); };
  const swell = 1 + now.wave(1.5) * 0.015;
  const TONE = [['#1c0810', 1.06], ['#c11a1c', 1], ['#ff5014', 0.88], ['#ff9a2c', 0.68], ['#ffd35a', 0.44]] as const;
  at(g, [-8, 4], gape * 0.7, () => { for (const [color, k] of TONE) layer(JAW, [14, 12], k * swell, color); });
  // Its throat.
  if (gape > 0.1) halo(g, 40, 4, 50 * gape + 14, '#fff3c4', 0.9);
  for (const [x, long] of [[40, 15], [55, 13], [78, 20]] as const) { g.fillStyle = '#fffbe6'; g.fill(form([[x - 5, -9, true], [x + 5, -9, true], [x + 1, -9 + long, true]]).path); }
  for (const [color, k] of TONE) layer(SKULL, [0, -18], k * swell, color);
  // Strokes of hotter fire follow its cheek and its snout.
  for (const [line, w, color] of [[[[-34, 12], [-20, -6], [4, -6], [24, -14]], 6, '#fff3c4'], [[[28, -42], [54, -32], [80, -22]], 7, '#ffc04a'], [[[-40, -20], [-28, -40], [-26, -66]], 6, '#ffc04a'], [[[70, -28], [78, -24], [82, -18]], 4, '#a3131f']] as [Point[], number, string][]) brushed(g, line, color, w, 0.7);
  // A dark eye with a white spark, below a heavy brow.
  g.fillStyle = '#1c0408'; g.fill(form([[10, -46, true], [26, -42], [46, -28, true], [34, -24], [18, -28]]).path);
  shine(g, form([[18, -38, true], [36, -30, true], [28, -27], [21, -30]]), '#ffffff', '#ffe08a', 8);
  brushed(g, [[4, -54], [24, -48], [50, -32]], '#7a0f18', 8, 0.5);
}

const TUSK: readonly Point[] = [[-80, 16], [-98, -40], [-78, -124], [-44, -172], [-56, -214]];
const BOWL: readonly Corner[] = [[-72, -174, true], [72, -174, true], [58, -136], [26, -112], [0, -108], [-26, -112], [-58, -136]];
export const watchfire = (tribe: Tribe, throwing: boolean): Hut => (g, phase) => {
  const t = throwing ? phase : 0;
  // It draws itself in, lets go, and grows back.
  const swell = !throwing ? 1 : t < 0.3 ? lerp(1, 1.24, ease(t / 0.3)) : t < 0.42 ? lerp(1.24, 0.3, span(t, 0.3, 0.42)) : lerp(0.3, 1, ease(span(t, 0.5, 1)));
  const lean = !throwing ? 0 : t < 0.3 ? -14 * ease(t / 0.3) : 34 * (1 - span(t, 0.3, 0.6));
  raise(g, {
    lamp: LAMPS.fire, wide: 150,
    lights: (flicker) => [[0, -200, 190 * flicker * (0.6 + swell * 0.4), '#ffa050', 1.15], [0, 10, 130, '#ff7a30', 0.55]],
    paint: (body, now) => {
      sprite(body, 'hut-watchfire', [-130, -240, 130, 46], (s) => {
        bone(s, [[-14, 12], [16, -60], [6, -130]], [26, 22, 15], true); stone(s, [-14, 14], 1.7, 2, false);
        // A heap of coal between its feet. It also covers the plot.
        part(s, form([[-116, 22], [-112, -14], [-84, -50], [-40, -78], [6, -84], [52, -74], [90, -48], [116, -12], [120, 22], [0, 32]]), M.COAL, { drop: 3, size: 1.2 });
        for (let i = 0; i < 46; i++) { const q = luck(i * 3) * 2 - 1; const y = 22 - luck(i * 7) * (1 - q * q * 0.8) * 92; const r = 9 + luck(i * 5) * 8; rock(s, [[q * 108 - r, y + r * 0.5], [q * 108 - r * 0.7, y - r * 0.6], [q * 108 + r * 0.2, y - r * 0.8], [q * 108 + r, y - r * 0.1], [q * 108 + r * 0.5, y + r * 0.7]], M.COAL, 0.4); }
        cracks(s, [[[-84, 4], [-62, -14], [-66, -34], [-44, -50]], [[-62, -14], [-36, -6], [-20, -26]], [[-20, -26], [4, -18], [14, -44], [6, -66]], [[4, -18], [34, -2], [58, -20], [52, -44]], [[58, -20], [86, -8]]], LAMPS.fire, 2.6);
        for (const k of SIDES) { bone(s, mirrored(k, TUSK), [31, 28, 22, 16, 1], false, 4); bound(s, [k * 92, -24], 0.2, 17, 4); bound(s, [k * 73, -130], k * 0.5, 13, 3); }
        post(s, [[-76, -116], [0, -101], [76, -116]], [9, 11, 9]);
        for (let i = 0; i < 7; i++) fang(s, [-45 + i * 15, -106 + Math.abs(i - 3) * 1.6], 0, 18 + (i % 2) * 5, 4.6);
        part(s, form(BOWL), M.COAL, { drop: 5, size: 1.2, paint: () => { for (let i = 0; i < 24; i++) { const x = -66 + luck(i) * 132; brushed(s, [[x, -170], [x * 0.9, -150], [x * 0.7, -126]], ink('#8a4438', 0.35), 5, 0.8); } } });
        cracks(s, [[[-54, -166], [-40, -148], [-46, -134]], [[-40, -148], [-16, -140], [-20, -122]], [[-16, -140], [14, -150], [30, -136], [24, -120]], [[14, -150], [8, -170]], [[30, -136], [56, -148]]], LAMPS.fire, 2.6);
        part(s, ribbon([[-76, -175], [0, -168], [76, -175]], [9, 11, 9]), M.BONE, { drop: 3, size: 0.5 });
        for (let i = 0; i < 9; i++) bound(s, [-64 + i * 16, -171 + Math.abs(i - 4) * -0.9], 0, 8, 1);
        for (const [x, y, size, seed] of [[-106, 6, 1.9, 1], [-76, 18, 1.5, 2], [84, 18, 1.6, 4], [112, 6, 2, 0], [-38, 22, 1.2, 3], [44, 23, 1.3, 1]] as const) stone(s, [x, y], size, seed, false);
      });
      standard(body, now, -126, tribe, 104, 66);
    },
    over: (body, now, flicker) => {
      // Coals glow between the stones.
      for (let i = 0; i < 9; i++) { const x = -60 + i * 15; halo(body, x, 15 + (i % 3) * 4, 14, '#ff5a14', 0.7 + 0.3 * now.wave(1, i)); body.fillStyle = i % 2 === 0 ? '#ffc04a' : '#ff7a2c'; body.fill(oval(x, 15 + (i % 3) * 4, 3.6, 2.2).path); }
      halo(body, 0, -180, 130 * swell, '#ff6a1c', 0.55 * flicker);
      const a = now.phase * TAU * 2;
      const heat = 0.55 + swell * 0.45;
      tongues(body, Array.from({ length: 8 }, (_, i): Tongue => { const k = i / 3.5 - 1; return { root: [k * 52 + (luck(i) - 0.5) * 12, -174 + (1 - k * k) * 4], turn: -Math.PI / 2 - 0.16 + k * 0.1 + lean * 0.008, long: (44 + luck(i * 3) * 46 - Math.abs(k) * 18) * heat, wide: 26 + luck(i * 5) * 22, bend: -0.25, sway: a + i * 2.1 }; }), TONES.fire);
      if (swell > 0.45) at(body, [6 + lean * 0.5, -216 - (swell - 1) * 44], lean * 0.008, () => { fireHead(body, now, throwing ? bump(t, 0.04, 0.42) * 0.8 : 0.16 + now.wave(0.5) * 0.06); }, swell * 0.92);
      for (let i = 0; i < 14; i++) { const [k, n] = now.cycle(0.5, i / 14); const x = (luck(i * 3 + n) - 0.5) * 110 - k * 26 + now.wave(1, i) * 5; body.fillStyle = css(i % 3 === 0 ? '#fff3c4' : '#ff9a3a', 1 - k * k); body.fill(oval(x, -190 - k * 130, 3.2 * (1 - k * 0.6)).path); }
      spray(body, [30, -214], span(t, 0.34, 0.58), 130, 17, TONES.fire, -1.1, 0.4, 9);
    },
  }, phase, '#ffb878', AREA);
};

/** What it throws: the same head, which flies to the right around 0,0. It repeats every second. */
export const fireBolt: Hut = (g, phase) => {
  const now = nowAt(phase, 1);
  const a = phase * TAU;
  halo(g, 0, 0, 74, '#ff6a1c', 0.7);
  tongues(g, [[0, -22, 78], [0, 22, 84], [0, -8, 118], [0, 12, 126], [8, 2, 96]].map(([x = 0, y = 0, long = 0], i): Tongue => ({ root: [x - 6, y * 0.7], turn: Math.PI - y * 0.006, long, wide: 34, sway: a + i * 1.9 })), TONES.fire);
  at(g, [-2, 12], 0, () => { fireHead(g, now, 0.55 + now.wave(1) * 0.1); }, 0.66);
};

// ---------- Healing Pool ----------

const PETAL: Material = { hi: '#f4feff', base: '#9fd8ff', low: '#4a8fe0', deep: '#173f94', pale: true };
const REED: Material = { hi: '#b9d878', base: '#4f8a45', low: '#2b5638', deep: '#102522' };
function petal(g: G, turn: number, long: number, wide: number): void {
  at(g, [0, 0], turn, () => { sprite(g, `hut-petal-${wide}`, [-6, -24, 84, 24], (s) => { part(s, form([[0, -4], [24, -wide * 0.52], [50, -wide * 0.44], [78, 0, true], [50, wide * 0.44], [24, wide * 0.52], [0, 4]]), PETAL, { drop: 2, size: 0.7, turn: 0, paint: () => {
    for (const k of [-0.55, -0.2, 0.2, 0.55]) brushed(s, [[2, 0], [36, wide * k * 0.7], [70, wide * k * 0.14]], css('#2f6ac8', 0.5), 2.2, 0.7);
    halo(s, 0, 0, 40, '#fff0b8', 0.7);
  } }); }); }, long / 78);
}
/** The flower of light in the middle of the pool. */
function flower(g: G, open: number): void {
  const ring = (list: readonly number[], long: number, wide: number) => { for (const k of list) { const q = k - 0.5; const up = 1 - Math.abs(q) * 0.55; petal(g, -Math.PI / 2 + q * Math.PI * (0.86 + open * 0.14), long * (0.9 + open * 0.16) * (1.24 - up * 0.24), wide); } };
  ring([0.02, 0.98, 0.17, 0.83, 0.34, 0.66, 0.5], 86, 34);
  ring([0.09, 0.91, 0.26, 0.74, 0.42, 0.58], 64, 32);
  halo(g, 0, -20, 44, '#fff0b8', 0.8);
  ring([0.15, 0.85, 0.36, 0.64], 42, 28);
}

export const healingPool = (tribe: Tribe, healing: boolean): Hut => (g, phase) => {
  const t = healing ? phase : 0;
  const beat = healing ? bump(t, 0, 0.8) : 0;
  raise(g, {
    lamp: LAMPS.water, wide: 185,
    lights: (flicker) => [[0, -40, (190 + beat * 60) * flicker, '#a8dcff', 1.1 + beat * 0.3], [0, -60, 70, '#fff0b8', 0.5]],
    paint: (body, now) => {
      sprite(body, 'hut-pool', [-185, -90, 185, 62], (s) => {
        part(s, oval(0, -16, 158, 54), M.STONE, { drop: 0, size: 1.4 });
        part(s, oval(0, -18, 142, 45), { ...M.STONE, base: '#4a5068', hi: '#7a8098' }, { drop: 3, size: 0.8 });
        const water = oval(0, -15, 134, 39);
        s.fillStyle = blendOf(s, [0, -56, 0, 26], ['#0c2a70', '#1f62c0', '#3f9df0', '#1a55b4']); s.fill(water.path);
        inside(s, water, () => { halo(s, 0, -14, 110, '#8fe0ff', 0.8); for (let i = 0; i < 30; i++) { const [x, y] = [(luck(i * 3) - 0.5) * 250, -48 + luck(i * 5) * 66]; brushed(s, [[x - 14, y], [x, y - 2], [x + 14, y + 1]], css(i % 3 === 0 ? '#f2fdff' : i % 3 === 1 ? '#7fd0ff' : '#14489a', 0.6), 2, 0.8); } });
        // Worn stones around it, large in front.
        for (const [i, [x, y, size]] of ([[-60, -62, 1.5], [0, -67, 1.5], [62, -61, 1.5], [-120, -46, 1.6], [122, -45, 1.6], [-154, -18, 2], [156, -16, 2.1], [-136, 12, 2], [138, 14, 2.1], [-96, 30, 2], [-44, 39, 1.9], [12, 41, 2.1], [66, 37, 1.9], [106, 27, 1.8]] as const).entries()) stone(s, [x, y], size, i + 1, i % 3 === 0);
        turf(s, [[-158, 18], [-128, 30], [-104, 40]], 7, 3); turf(s, [[92, 42], [124, 32], [152, 20]], 7, 5);
      });
      for (let i = 0; i < 3; i++) { const [k] = now.cycle(0.5, i / 3); ripple(body, [0, -15], 30 + k * 98, '#dff6ff', 4 * (1 - k) + 0.5, 0.8 * (1 - k), 0.28); }
      for (const [x, h, k] of [[-128, 74, 0], [-114, 104, 1], [-98, 66, 2], [108, 82, 3], [122, 108, 4], [136, 68, 5]] as const) {
        const s = now.wave(0.5, k) * 6; const tip: Point = [x + s, -28 - h];
        part(body, ribbon([[x, -26], [x + s * 0.3, -30 - h * 0.5], tip], [5, 4.4, 3]), REED, { drop: 1, size: 0.25 });
        part(body, ribbon([[tip[0] - s * 0.04, tip[1] + 6], [tip[0] + s * 0.1, tip[1] - 16]], [8, 8]), M.SHAG, { drop: 2, size: 0.35 });
        part(body, ribbon([[x + 2, -24], [x + 9 + s * 0.3, -24 - h * 0.34], [x + 18 + s * 0.6, -20 - h * 0.56]], [7, 6, 0.6]), REED, { drop: 1, size: 0.3 });
      }
      for (const [x, y, r] of [[-86, -10, 23], [90, -20, 20], [64, 6, 17]] as const) { const bob = now.wave(0.5, x) * 1.5; part(body, form([[x, y + bob, true], [x + r, y + bob - r * 0.3, true], [x + r * 0.5, y + bob - r * 0.44], [x - r * 0.5, y + bob - r * 0.42], [x - r, y + bob], [x - r * 0.5, y + bob + r * 0.42], [x + r * 0.5, y + bob + r * 0.44], [x + r, y + bob + r * 0.14, true]]), M.MOSS, { drop: 2, size: 0.5, paint: () => { for (let i = 0; i < 6; i++) { const a = 0.5 + i; brushed(body, [[x, y + bob], [x + Math.cos(a) * r, y + bob + Math.sin(a) * r * 0.42]], ink(M.MOSS.deep, 0.5), 1.4); } } }); }
      halo(body, 0, -46, 110 + beat * 40, '#5fbcff', 0.55);
      at(body, [0, -14], 0, () => { flower(body, 0.5 + 0.5 * now.wave(0.5) + beat * 0.8); }, 1 + beat * 0.1);
      standard(body, now, -150, tribe, 108, 66);
    },
    over: (body, now) => {
      // Its heart, and drops of light that rise from it. Some are signs of healing.
      halo(body, 0, -46 - beat * 8, 60 + beat * 60, '#fff0b8', 0.85);
      body.fillStyle = '#fffbe6'; body.fill(oval(0, -42 - beat * 8, 11 + beat * 6).path);
      for (let i = 0; i < 12; i++) {
        const [k, n] = now.cycle(0.5, i / 12);
        const [x, y, r] = [(luck(i * 7 + n) - 0.5) * 190 + now.wave(0.5, i) * 8, -34 - k * 140, Math.sin(k * Math.PI) * (i % 3 === 0 ? 10 : 4.4) * (1 + beat * 0.5)];
        halo(body, x, y, r * 2.6, i % 3 === 0 ? '#d8ff9a' : '#5fc4ff', 0.6);
        body.fillStyle = i % 3 === 0 ? '#f4ffe0' : '#dff8ff';
        if (i % 3 === 0) for (const [w, h] of [[r, r * 0.34], [r * 0.34, r]] as const) body.fill(form([[x - w, y - h, true], [x + w, y - h, true], [x + w, y + h, true], [x - w, y + h, true]]).path);
        else body.fill(form([[x, y - r * 1.9, true], [x + r * 0.8, y], [x, y + r], [x - r * 0.8, y]]).path);
      }
      if (healing) for (const late of [0, 0.18]) { const k = span(t, late, late + 0.7); ripple(body, [0, -14], 30 + k * 132, '#d8ffb0', 11 * (1 - k) + 1, 1 - k, 0.3); }
      if (healing) spray(body, [0, -30], span(t, 0.05, 0.62), 130, 9, TONES.water, -2.7, -0.44, 12);
    },
  }, phase, '#c8ecff', AREA);
};

// ---------- War Drums ----------

const DRUM: Material = { hi: '#d98f52', base: '#8a4f30', low: '#552c24', deep: '#211016' };
const SKIN: Material = { hi: '#fff4d8', base: '#ecd2a2', low: '#b98a5a', deep: '#5a3527', pale: true };
const VINE: Material = { hi: '#b9e65e', base: '#5d8a38', low: '#335a34', deep: '#10241c' };
const SIGN = ['#c93a26', '#4f8a2c'] as const;
function drum(g: G, [x, y]: Point, r: number, h: number, kind: 0 | 1, hit: number): void {
  at(g, [x, y], 0, () => {
    sprite(g, `hut-drum-${r}`, [-r - 14, -h - r * 0.5 - 8, r + 14, 14], (s) => {
      part(s, form([[-r, -h, true], [-r * 1.04, -h * 0.62], [-r * 0.84, -h * 0.22], [-r * 0.64, 4, true], [0, 11], [r * 0.64, 4, true], [r * 0.84, -h * 0.22], [r * 1.04, -h * 0.62], [r, -h, true]]), DRUM, { drop: 0, size: 1.3, paint: () => {
        for (let i = 0; i < 26; i++) { const q = luck(i) * 2 - 1; brushed(s, [[q * r, -h], [q * r * 0.96, -h * 0.5], [q * r * 0.66, 6]], ink(i % 2 === 0 ? DRUM.deep : DRUM.hi, 0.35), 3.4, 0.4); }
        // Carved mountains around its belly.
        brushed(s, [[-r * 1.1, -h * 0.34], [0, -h * 0.2], [r * 1.1, -h * 0.34]], ink('#2c5a30'), h * 0.24, 0.02);
        for (let i = -4; i < 5; i++) { const cx = i * r * 0.23; const cy = -h * (0.2 + 0.13 * (i / 4.6) ** 2); s.fillStyle = ink(i % 2 === 0 ? '#cdf067' : '#f4e6c0'); s.fill(form([[cx - r * 0.11, cy + h * 0.06, true], [cx, cy - h * 0.1, true], [cx + r * 0.11, cy + h * 0.06, true]]).path); }
      } });
      const many = Math.round(r / 8);
      for (let i = -many; i <= many; i++) { const q = i / many; const top: Point = [q * r, -h + Math.sqrt(1 - q * q) * r * 0.36 + 2]; for (const d of [-0.5, 0.5]) stroke(s, [top, [(q + d / many) * r * 0.92, -h * 0.46 + Math.sqrt(Math.max(0, 1 - q * q)) * r * 0.1]], ink(M.ROPE.hi), 2.6, false); }
      part(s, oval(0, -h, r * 1.08, r * 0.4), M.LEATHER, { drop: 4, size: 0.7 });
      part(s, oval(0, -h - 1.5, r * 0.97, r * 0.34), SKIN, { drop: 2, size: 0.9, grain: 0.7, paint: () => {
        s.lineWidth = r * 0.07; s.strokeStyle = ink(SIGN[kind]); s.stroke(oval(0, -h - 1, r * 0.72, r * 0.25).path);
        for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; brushed(s, [[Math.cos(a) * r * 0.34, -h - 1 + Math.sin(a) * r * 0.12], [Math.cos(a) * r * 0.58, -h - 1 + Math.sin(a) * r * 0.2]], ink(SIGN[kind]), r * 0.07, 0.6); }
        s.fillStyle = ink(SIGN[kind]); s.fill(oval(0, -h - 1, r * 0.17, r * 0.06).path);
      } });
    });
    if (hit > 0) { halo(g, 0, -h, r * 1.1, '#f4ffc8', 0.7 * hit); for (const k of [0.7, 1.1]) ripple(g, [0, -h], r * (k + (1 - hit) * 0.6), '#eaffb0', 7 * hit, hit, 0.36); }
  });
}
/** A giant that looks over its drums. */
function drummer(g: G, now: Now, blow: number): void {
  sprite(g, 'hut-drummer', [-92, -76, 92, 52], (s) => {
    for (const k of SIDES) bone(s, mirrored(k, [[30, -24], [64, -26], [82, -46], [74, -72]]), [20, 17, 11, 1], false, 3);
    for (const k of SIDES) for (const [x, l] of [[7, 17], [18, 20]] as const) fang(s, [k * x, 27], 0, l, 4.6);
    part(s, form([[-34, -38], [0, -50], [34, -38], [46, -10], [36, 14], [24, 32], [0, 37], [-24, 32], [-36, 14], [-46, -10]]), M.BONE, { drop: 5, size: 1.2, turn: 1.4, paint: () => {
      for (const k of SIDES) { brushed(s, mirrored(k, [[34, 4], [22, 20], [10, 30]]), ink('#9a6a4b', 0.5), 8, 0.6); }
      for (const dx of [-6, 6]) brushed(s, [[dx, -50], [dx * 1.2, -30], [dx * 0.6, -14]], ink('#5fa02c'), 5, 0.3);
    } });
    cracks(s, [[[14, -46], [20, -34], [12, -26], [18, -18]], [[-34, -34], [-26, -24]]], LAMPS.earth, 1.8);
    for (const k of SIDES) {
      s.fillStyle = '#12060e'; s.fill(form(mirrored(k, [[7, 0], [20, -14], [40, -16], [38, 2], [20, 12]]).map(([x, y]): Corner => [x, y])).path);
      part(s, form(mirrored(k, [[1, -4], [10, -16], [48, -28], [44, -14], [22, -6]]).map(([x, y]): Corner => [x, y])), M.BONE, { drop: 3, size: 0.5 });
      s.fillStyle = '#1c0812'; s.fill(form(mirrored(k, [[2, 8], [8, 16], [3, 19]]).map(([x, y]): Corner => [x, y, true])).path);
    }
  });
  const { glow, hot, core } = LAMPS.earth;
  for (const k of SIDES) { halo(g, k * 24, 0, 24 + blow * 20, glow, 0.95); for (const [r, c] of [[1.15, glow], [0.84, hot], [0.45, core]] as const) { const q = r * (1 + blow * 0.35 + now.wave(0.5) * 0.05); g.fillStyle = c; g.fill(form(mirrored(k, [[24 - 11 * q, 3 * q], [24, -4 * q], [24 + 11 * q, -6 * q], [24 + 3 * q, 5 * q]]).map(([x, y]): Corner => [x, y, true])).path); } }
}
export const warDrums = (beating: boolean): Hut => (g, phase) => {
  const t = beating ? phase : 0;
  const blow = beating ? bump(t, 0.38, 0.62) : 0;
  raise(g, {
    lamp: LAMPS.earth, wide: 185,
    lights: (flicker) => [[0, -120, 190 * flicker, '#d8ff9a', 0.75 + blow * 0.5], [0, -40, 130, '#ffc070', 0.65]],
    paint: (body, now) => {
      // Two small beats in each second while it waits.
      const knock = (late: number): number => { if (beating) return 0; const k = (phase * 2 + late) % 1; return k < 0.2 ? 1 - k / 0.2 : 0; };
      sprite(body, 'hut-drum-frame', [-180, -230, 180, 50], (s) => {
        for (const k of SIDES) bone(s, mirrored(k, [[60, 0], [78, -80], [56, -150]]), [18, 15, 8], true);
        for (const k of SIDES) { bone(s, mirrored(k, [[94, 14], [134, -70], [114, -158], [54, -210]]), [28, 25, 19, 1], false, 5); bound(s, [k * 130, -60], 0.1, 15, 4); }
        post(s, [[-112, -152], [0, -168], [112, -152]], [12, 14, 12]);
        for (const k of SIDES) bound(s, [k * 112, -154], 0.3 * k, 12, 4);
        for (const [x, y, size, seed] of [[-150, 14, 2, 2], [150, 14, 2, 4]] as const) stone(s, [x, y], size, seed, true);
        turf(s, [[-160, 20], [-120, 24], [-60, 30], [0, 34], [60, 30], [120, 24], [160, 20]], 8, 2);
      });
      for (const [i, x] of [-86, -60, 60, 86].entries()) { const s = now.wave(0.5, i) * 5; stroke(body, [[x, -158], [x + s * 0.4, -140]], ink(M.ROPE.hi), 2.6); feather(body, [x + s * 0.4, -142], Math.PI / 2 - s * 0.03, 42, 13, i % 2 === 0 ? VINE : M.TIP, null); }
      at(body, [0, -172 + blow * 9 + knock(0) * 2.5], now.wave(0.5) * 0.02, () => { drummer(body, now, blow); });
      drum(body, [-100, 12], 46, 64, 1, knock(0.5)); drum(body, [102, 12], 44, 60, 1, knock(0.75));
      drum(body, [0, 26], 80, 96, 0, Math.max(knock(0), blow));
      // Clubs of stone, held by vines that grow out of the ground.
      const up = !beating ? 0.18 + Math.max(0, Math.sin(phase * TAU * 2 - 0.9)) * 0.42 : t < 0.36 ? lerp(0.18, 1.3, ease(t / 0.36)) : t < 0.48 ? lerp(1.3, 0, span(t, 0.36, 0.48) ** 2) : lerp(0, 0.18, span(t, 0.6, 1));
      for (const k of SIDES) {
        const head: Point = [k * (34 + up * 48), -88 - up * 92];
        const hold: Point = [k * (104 + up * 14), -80 - up * 46];
        part(body, ribbon([[k * 156, 16], [k * (172 + now.wave(0.5, k) * 3), -34], [k * 144, -74 - up * 34], hold], [20, 17, 14, 11]), VINE, { drop: 4, size: 0.6 });
        for (const [x, y, a] of [[168, -24, -0.3], [160, -54, 2.4], [150, -72 - up * 22, -1.1]] as const) leaf(body, [k * x, y], k > 0 ? a : Math.PI - a, 1.05, 1);
        post(body, [[hold[0] + k * 14, hold[1] + 3], head], [9, 10], M.WOOD);
        bound(body, hold, angle(hold, head), 9, 4, VINE);
        at(body, head, angle(hold, head) + Math.PI / 2, () => { sprite(body, 'hut-club', [-32, -34, 32, 28], (s) => { rock(s, [[-20, 16], [-27, -4], [-16, -24], [8, -28], [26, -12], [24, 10], [8, 21]], M.STONE, 0.8); cracks(s, [[[-16, -8], [-2, 0], [-8, 12]], [[-2, 0], [14, -10], [12, -20]]], LAMPS.earth, 2.2); bound(s, [0, 15], Math.PI / 2, 15, 2); }); });
      }
    },
    over: (body, now) => {
      for (let i = 0; i < 8; i++) { const [k, n] = now.cycle(0.5, i / 8); const x = (luck(i * 5 + n) - 0.5) * 280; halo(body, x, -20 - k * 130, 9, '#a8e04a', Math.sin(k * Math.PI)); body.fillStyle = css('#f4ffc8', Math.sin(k * Math.PI)); body.fill(oval(x, -20 - k * 130, 2.2).path); }
      if (beating) for (const late of [0.42, 0.54]) { const k = span(t, late, late + 0.44); if (k > 0) ripple(body, [0, -62], 70 + k * 112, late < 0.5 ? '#b4e84e' : '#f4ffc8', 14 * (1 - k), 1 - k, 0.52); }
      if (beating) spray(body, [0, -76], span(t, 0.44, 0.74), 120, 9, TONES.earth, -2.9, -0.24, 11);
    },
  }, phase, '#ffdba0', AREA);
};

// ---------- Sky Sling ----------

/** A wheel of four feathers that the wind turns. */
function pinwheel(g: G, place: Point, turn: number, size: number, kind: number): void {
  halo(g, ...place, 34 * size, '#5fe0d0', 0.4);
  for (let i = 0; i < 4; i++) feather(g, place, turn + (i / 4) * TAU, 30 * size, 14 * size, i % 2 === kind ? M.PLUME : M.TIP, null);
  part(g, oval(...place, 5 * size), M.BONE, { drop: 2, size: 0.3 });
}
/** A ball of wind. */
function gale(g: G, [x, y]: Point, r: number, turn: number): void {
  halo(g, x, y, r * 2, '#5fe0d0', 0.6);
  for (let i = 0; i < 5; i++) { const q = i / 4; const from = turn * (i % 2 === 0 ? 1 : 2) + i * 1.9; const wide = r * (0.5 + 0.55 * Math.sin(Math.PI * (0.2 + q * 0.6))); layered(g, Array.from({ length: 9 }, (_, n): Point => { const a = from + (n / 8) * 3.9; return [x + Math.cos(a) * wide, y - r * 0.62 + q * r * 1.24 + Math.sin(a) * wide * 0.32]; }), r * 0.28, TONES.air); }
}
export const skySling = (throwing: boolean): Hut => (g, phase) => {
  const t = throwing ? phase : 0;
  const still = span(t, 0.5, 1);
  raise(g, {
    lamp: LAMPS.air, wide: 175,
    lights: (flicker) => [[0, -130, 200 * flicker, '#a8fff0', 0.75], [0, 0, 120, '#a8e8ff', 0.5]],
    paint: (body, now) => {
      const pull = !throwing ? 0.16 + now.wave(0.5) * 0.03 : t < 0.42 ? lerp(0.16, 1, ease(t / 0.42)) : t < 0.5 ? lerp(1, -0.62, span(t, 0.42, 0.5)) : lerp(-0.62, 0.16, still) + Math.sin(still * 22) * 0.24 * (1 - still);
      const tips: readonly [Point, Point] = [[-106 + pull * 9, -236 + pull * 8], [112 - pull * 9, -242 + pull * 8]];
      const cup: Point = [3 - pull * 56, -140 + pull * 94];
      const cord = ([x, y]: Point, from: number, m: Material, w: number) => { part(body, ribbon([[x, y], [(x + cup[0] + from) / 2, (y + cup[1]) / 2 + 9 * (1 - Math.abs(pull))], [cup[0] + from, cup[1]]], [w, w * 0.9, w]), m, { drop: 2, size: 0.3, grain: 0.9 }); };
      sprite(body, 'hut-sling-floor', [-130, -40, 160, 50], (s) => {
        for (const [x, y, w] of [[130, 12, 62], [114, -6, 52]] as const) part(s, form([[x - w / 2, y - 6, true], [x + w / 2, y - 6, true], [x + w / 2, y + 12, true], [x - w / 2, y + 12, true]]), M.WOOD, { drop: 2, size: 0.5 });
        part(s, form([[-94, -22, true], [98, -22, true], [112, 16, true], [0, 24], [-108, 16, true]]), M.WOOD, { drop: 0, size: 1, paint: () => { for (let i = 0; i < 9; i++) { const x = -88 + i * 22; stroke(s, [[x, -24], [x * 1.14, 26]], ink(M.WOOD.deep), 3, false); stroke(s, [[x + 3, -24], [x * 1.14 + 3, 26]], ink(M.WOOD.hi, 0.5), 1.2, false); } } });
        for (const x of [-98, -50, 0, 50, 100]) { part(s, oval(x, 20, 7, 5), M.ROPE, { drop: 2, size: 0.3 }); }
      });
      cord(tips[1], 30, M.LEATHER, 9);
      for (const [i, k] of SIDES.entries()) {
        const tip = nth(tips, i);
        bone(body, [[k * 26, 8], [k * 76, -52], [k * 100, -140], [tip[0], tip[1] - 2]], [46, 41, 31, 15], false, 6);
        for (const [q, m] of [[0.42, M.TIP], [0.48, M.PLUME], [0.54, M.TIP]] as const) { const line = curve([[k * 26, 8], [k * 76, -52], [k * 100, -140], tip], 12); const n = Math.round(q * (line.length - 1)); const [a, b] = [nth(line, n), nth(line, n + 1)]; bound(body, a, angle(a, b), 19, 2, m); }
        bound(body, [tip[0], tip[1] + 6], Math.PI / 2, 12, 4, M.LEATHER);
        post(body, [[tip[0], tip[1] + 2], [tip[0], tip[1] - 22]], [6, 5]);
        pinwheel(body, [tip[0], tip[1] - 22], phase * TAU * k * (throwing ? 2 : 1), 0.9, i);
      }
      stone(body, [-44, 20], 2.1, 2, true); stone(body, [46, 21], 1.9, 3, true);
      for (const [i, x] of [-26, -13, 0, 13, 26].entries()) feather(body, [2 + x * 0.6, -60], -Math.PI / 2 + x * 0.03 + now.wave(0.5, i) * 0.04, 44 - Math.abs(x) * 0.5, 14, i % 2 === 0 ? M.PLUME : M.TIP, null);
      sprite(body, 'hut-bird', [-44, -82, 48, 22], (s) => { at(s, [2, -36], 0, () => {
        part(s, form([[-15, 4], [0, -6], [15, 4], [10, 26], [2, 56, true], [-8, 28]]), M.BEAK, { drop: 3, size: 0.7, paint: () => { brushed(s, [[0, 6], [0, 44]], ink(M.BEAK.deep, 0.6), 2, 0.3); } });
        part(s, form([[-34, -16], [-18, -34], [0, -38], [18, -34], [34, -16], [28, 6], [12, 16], [0, 12], [-12, 16], [-28, 6]]), M.BONE, { drop: 3, size: 1, paint: () => { for (const k of SIDES) brushed(s, mirrored(k, [[4, -36], [8, -24], [4, -14]]), ink('#2c8f96'), 4, 0.5); } });
        for (const k of SIDES) { s.fillStyle = '#12060e'; s.fill(oval(k * 16, -4, 12, 10, k * -0.3).path); halo(s, k * 16, -3, 20, LAMPS.air.glow, 0.9); for (const [q, c] of [[1.1, LAMPS.air.glow], [0.8, LAMPS.air.hot], [0.4, '#ffffff']] as const) { s.fillStyle = c; s.fill(form(mirrored(k, [[16 - 7 * q, 4 * q - 3], [16, -3 * q - 3], [16 + 8 * q, -4 * q - 3], [16 + 2 * q, 4 * q - 3]]).map(([x, y]): Corner => [x, y, true])).path); } part(s, form(mirrored(k, [[3, -3], [10, -14], [32, -20], [30, -12], [17, -9]]).map(([x, y]): Corner => [x, y])), M.BONE, { drop: 3, size: 0.45 }); }
      }); });
      // The cup, with a ball of wind in it.
      const load = !throwing ? 0.9 : t < 0.42 ? 0.9 + t * 0.9 : ease(span(t, 0.8, 1)) * 0.9;
      if (load > 0.05) gale(body, [cup[0], cup[1] - 26 * load], 34 * load, phase * TAU);
      at(body, cup, -pull * 0.25, () => { sprite(body, 'hut-cup', [-54, -26, 54, 40], (s) => { part(s, form([[-48, -17, true], [-24, -4], [0, 0], [24, -4], [48, -17, true], [36, 16], [14, 30], [-14, 30], [-36, 16]]), M.LEATHER, { drop: 3, size: 1, paint: () => { for (const x of [-24, 0, 24]) brushed(s, [[x * 1.2, -12], [x, 8], [x * 0.5, 30]], ink(M.LEATHER.deep, 0.5), 5, 0.6); } }); brushed(s, [[-46, -12], [-24, 2], [0, 6], [24, 2], [46, -12]], ink(M.ROPE.hi), 4, 0.2); }); });
      cord(tips[0], -36, M.ROPE, 10);
      post(body, [[-150, 16], [-149, -50], [-150, -122]], [9, 8, 7]);
      const sock: Point[] = [[-150, -114], [-128, -118 + now.wave(0.5) * 4], [-104, -110 + now.wave(0.5, 1) * 5], [-78, -116 + now.wave(0.5, 2) * 8]];
      part(body, ribbon(sock, [25, 21, 15, 8]), M.TIP, { drop: 3, size: 0.6, paint: () => { const all = curve(sock, 8); for (const i of [3, 10, 17]) brushed(body, [[nth(all, i)[0], nth(all, i)[1] - 16], [nth(all, i)[0] + 2, nth(all, i)[1] + 16]], ink(M.PLUME.hi), 7, 0.1); } });
    },
    over: (body, now) => {
      for (let i = 0; i < 4; i++) { const [k] = now.cycle(0.5, i / 4); const y = -60 - i * 44; layered(body, [0, 0.33, 0.66, 1].map((q): Point => [-180 + k * 300 + q * 60, y + Math.sin(q * 4 + i) * 7]), 5 * Math.sin(k * Math.PI), TONES.air, { from: 2 }); }
      if (!throwing || t < 0.42) return;
      // The wind carries whoever was in it up and away to the right.
      const fly = span(t, 0.42, 0.86); if (fly >= 1) return;
      body.save(); body.globalAlpha *= 1 - fly ** 2;
      for (const [i, k] of [0, -24, 22].entries()) layered(body, Array.from({ length: 6 }, (_, n): Point => { const q = clamp(fly * 1.25 - n * 0.1); return [k * 0.6 + q * 190, -130 + k * 0.5 - q * 180 + i * 6]; }), 32 - i * 6, TONES.air);
      body.restore();
      ripple(body, [0, -140], 40 + fly * 100, '#d2fff4', 11 * (1 - fly), 1 - fly, 0.5);
    },
  }, phase, '#d8fff6', AREA);
};
