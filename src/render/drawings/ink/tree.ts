// The Spirit Tree at night. Its crown sleeps in violet, and each quarter wakes in the light of its element. It stands on
// 0,0, about 680 high and 860 wide, in layers from the back to the front: trunk, boughs and face. The tufts are where
// version 2 has them, because buds, light and taps depend on that.
import type { ElementType } from '../../../sim';

import { bone, bound, flame, LAMPS, type Now, nowAt, sign, TRIBE, type Tribe, turf } from './home';
import { ink, light, M, type Material, part } from './kit';
import { angle, at, brushed, type Corner, css, curve, form, type G, halo, luck, nth, oval, type Point, ribbon, shine, sprite, stroke, TAU } from './paint';
import { onStage } from './stage';
import { crystal } from './lodges';
import { rock } from './stoneBearer';
import { feather } from './windSlinger';

const SIDES = [-1, 1] as const;
type Kind = ElementType | 'asleep';
type Tuft = readonly [x: number, y: number, r: number];
/** From the shade to the light of the moon. */
const LEAVES: Record<Kind, readonly [string, string, string, string, string]> = {
  asleep: ['#0f0c2c', '#2a2060', '#4e3f94', '#8272cc', '#cfc6ff'],
  fire: ['#2c0616', '#8c1c1c', '#e04a18', '#ff9a30', '#ffeaa0'],
  water: ['#06143a', '#144a96', '#2a86dc', '#6cc8ff', '#e6faff'],
  earth: ['#0c2018', '#2a5c2a', '#5a9a34', '#a4dc4c', '#f2ffb0'],
  air: ['#0c2c3a', '#2f7c86', '#74c8c4', '#c4f6ea', '#ffffff'],
};
const LOW: readonly Tuft[] = [[-318, -372, 78], [-232, -408, 74], [-386, -318, 56], [-262, -322, 62], [-168, -366, 58], [-338, -442, 54]];
const HIGH: readonly Tuft[] = [[-164, -560, 82], [-84, -600, 72], [-246, -512, 70], [-118, -478, 68], [-42, -520, 62], [-186, -630, 50]];
const mirror = (list: readonly Tuft[]): Tuft[] => list.map(([x, y, r]) => [-x, y - 6, r]);
const TUFTS: Record<ElementType, readonly Tuft[]> = { earth: LOW, water: HIGH, fire: mirror(HIGH), air: mirror(LOW) };
/** How many tufts are awake after 0 to 4 open buds. */
const AWAKE = [0, 2, 3, 5, 6];

/** One cloud of leaves around 0,0, stroke by stroke from the shade to the light. */
function tuft(g: G, kind: Kind, r: number, seed: number): void {
  sprite(g, `tree-tuft-${kind}-${r}-${seed}`, [-r * 1.45, -r * 1.35, r * 1.45, r * 1.35], (s) => {
    const colors = LEAVES[kind];
    if (kind !== 'asleep') halo(s, 0, 0, r * 1.4, LAMPS[kind].glow, 0.45);
    colors.forEach((color, pass) => {
      const many = [70, 74, 62, 40, 16][pass] ?? 0;
      for (let i = 0; i < many; i++) {
        const a = luck(seed * 31 + i * 3 + pass * 77) * TAU;
        const d = Math.sqrt(luck(seed * 17 + i * 5 + pass * 31));
        const [dx, dy] = [Math.cos(a) * d, Math.sin(a) * d];
        // Only what looks at the moon, at the upper left, is light.
        if (pass > 1 && dx * 0.7 + dy > 0.62 - pass * 0.28) continue;
        const k = pass === 0 ? 1.04 : 0.98 - pass * 0.04;
        const [x, y] = [dx * r * k, dy * r * 0.84 * k - pass * 1.5];
        const turn = Math.atan2(dy + 0.5, dx) + (luck(i + seed * 7) - 0.5) * 0.9;
        const long = r * (pass < 2 ? 0.25 : 0.19);
        brushed(s, [[x - Math.cos(turn) * long, y - Math.sin(turn) * long], [x + Math.sin(turn) * 2, y - Math.cos(turn) * 2], [x + Math.cos(turn) * long, y + Math.sin(turn) * long]], css(color, 0.96), r * (pass < 2 ? 0.24 : 0.17 - pass * 0.015), 0.75);
      }
    });
  });
}

/** What only the leaves of this element do. */
const ALIVE: Record<ElementType, (g: G, x: number, y: number, r: number, now: Now, i: number) => void> = {
  fire(g, x, y, r, now, i) { if (i % 2 === 0) flame(g, [x - r * 0.1, y - r * 0.2], r / 30, now, i * 3 + 1); else for (let k = 0; k < 4; k++) { const [t, n] = now.cycle(0.5, k / 4 + i * 0.1); g.fillStyle = css('#ffd070', 1 - t); g.fill(oval(x + (luck(k * 3 + n + i) - 0.5) * r * 1.4, y - t * r * 1.3, 4 * (1 - t) + 1).path); } },
  water(g, x, y, r, now, i) {
    for (let k = 0; k < 5; k++) {
      const dx = (k / 4 - 0.5) * r * 1.3;
      const long = r * (0.7 + luck(i * 5 + k) * 0.8);
      const s = now.wave(0.5, i + k) * 4;
      const line: Point[] = [[x + dx, y + r * 0.3], [x + dx + s * 0.4, y + r * 0.4 + long * 0.5], [x + dx + s, y + r * 0.4 + long]];
      brushed(g, line, css('#1f6fd0', 0.95), r * 0.17, 0.6); brushed(g, line, css('#a8e8ff', 0.95), r * 0.06, 0.6);
      const [t] = now.cycle(0.5, luck(i * 3 + k));
      shine(g, oval(x + dx + s, y + r * 0.4 + long + 6 + t * t * 52, 3.4 * (1 - t * 0.5), 5.6 * (1 - t * 0.5)), css('#dff8ff', 1 - t * 0.7), '#38b6ff', 5);
    }
  },
  earth(g, x, y, r, _now, i) {
    at(g, [x, y], 0, () => { sprite(g, `tree-fruit-${i}-${r}`, [-r * 1.2, -r, r * 1.2, r * 1.2], (s) => {
      if (i % 2 === 0) for (const [dx, h, lean] of [[-0.14, 0.5, -0.3], [0.1, 0.72, 0.06], [0.32, 0.46, 0.4]] as const) at(s, [dx * r, r * 0.5], Math.PI, () => { crystal(s, [0, 0], h * r, LAMPS.earth, lean); });
      for (const [dx, dy] of [[-0.45, -0.35], [0.1, -0.55], [0.46, -0.05], [-0.2, 0.12]] as const) for (let n = 0; n < 6; n++) { const a = (n / 6) * TAU; s.fillStyle = n === 5 ? '#ffb84a' : '#fffbe0'; s.fill(oval(dx * r + (n === 5 ? 0 : Math.cos(a) * r * 0.085), dy * r + (n === 5 ? 0 : Math.sin(a) * r * 0.07), r * 0.06).path); }
    }); });
  },
  air(g, x, y, r, now, i) {
    const s = now.wave(0.5, i) * 6;
    for (const [dy, long, k] of [[-0.35, 1.3, 0], [0.1, 1.6, 1], [0.48, 1.25, 0]] as const) { const from: Point = [x + r * 0.2, y + dy * r]; const to: Point = [x + long * r, y + dy * r * 1.3 - r * 0.15 + s]; feather(g, from, angle(from, to), Math.hypot(to[0] - from[0], to[1] - from[1]), 22, k === 1 ? M.CLOUD : M.PLUME, null); }
    if (i % 2 === 0) { const line: Point[] = [[x - r * 0.9, y - r * 0.6], [x + r * 0.2, y - r * 1.05 + s], [x + r * 1.3, y - r * 0.65 - s], [x + r * 2, y - r + s]]; brushed(g, line, css('#3fb0b4', 0.8), r * 0.17, 0.9); brushed(g, line, '#f4fffc', r * 0.07, 0.9); }
  },
};

/** A quarter of the crown after 0 to 4 open buds. The tufts that wake first are in front. */
export function bough(g: G, element: ElementType, height: number, phase: number): void {
  const now = nowAt(phase);
  light.color = element === 'fire' ? '#ffb878' : '#cfe4ff';
  const awakened = AWAKE[height] ?? 0;
  const list = TUFTS[element].map((one, i) => [one, i] as const).reverse();
  const xs = TUFTS[element].map(([x]) => x);
  const area = [-Math.min(...xs) + 150, 760, Math.max(...xs) + 190, 0] as const;
  onStage(g, (body) => {
    for (const [[x, y, r], i] of list) {
      const awake = i < awakened;
      const dx = now.wave(0.5, i * 1.3 + x / 200) * 2.4;
      at(body, [x + dx, y], 0, () => { tuft(body, awake ? element : 'asleep', r, i + element.length * 7); }, awake ? 0.98 + height * 0.04 : 0.84);
      if (awake) ALIVE[element](body, x + dx, y, r, now, i);
    }
  }, area);
}

// ---------- Wood ----------

const BARK: Material = { hi: '#b093bc', base: '#6a5074', low: '#3b2b50', deep: '#140d26' };
const LOW_ANTLER: readonly Point[] = [[44, -206], [142, -262], [226, -318], [322, -350]];
const HIGH_ANTLER: readonly Point[] = [[30, -226], [92, -344], [132, -452], [160, -548]];

/** Trunk, roots and antlers, and the leaves behind them. The same for both players. */
export function trunk(g: G): void {
  light.color = '#cfe4ff';
  at(g, [0, 14], 0, () => { halo(g, 0, 0, 270, '#03040e', 0.95); halo(g, 0, 0, 200, '#03040e', 0.8); }, 1, 0.2);
  onStage(g, (body) => {
    for (const [x, y, r, i] of [[0, -470, 78, 1], [-104, -420, 64, 2], [108, -424, 64, 3], [0, -372, 60, 4], [0, -585, 58, 5]] as const) at(body, [x, y], 0, () => { tuft(body, 'asleep', r, i); });
    body.globalCompositeOperation = 'source-atop'; body.fillStyle = css('#070518', 0.45); body.fillRect(-500, -760, 1000, 800); body.globalCompositeOperation = 'source-over';
    const bark = (line: readonly Point[], widths: readonly number[]): void => { part(body, ribbon(line, widths, 10), BARK, { drop: 4, size: 1, turn: 0.4, grain: 1, paint: () => { for (let n = -2; n < 3; n++) brushed(body, line.map(([x, y], i): Point => [x + n * 2, y + n * nth(widths, i) * 0.2]), ink(n % 2 === 0 ? BARK.deep : BARK.hi, 0.5), 3, 0.6); } }); };
    for (const k of SIDES) {
      const m = (list: readonly Point[]): Point[] => list.map(([x, y]) => [x * k, y]);
      bark(m([[36, -70], [104, -22], [176, 4], [236, 24]]), [72, 48, 26, 3]);
      bark(m([[24, -46], [70, 4], [108, 30], [156, 42]]), [58, 40, 22, 3]);
    }
    // Two trunks that have grown together around the skull, and up along the antlers.
    const half: readonly Corner[] = [[0, 42], [64, 34], [116, 30], [82, -40], [90, -130], [116, -226], [98, -300], [58, -348], [44, -272], [0, -250]];
    part(body, form([...half, ...[...half].slice(1, -1).reverse().map(([x, y]): Corner => [-x, y])]), BARK, { drop: 4, size: 2, turn: 1.5, grain: 1, paint: () => {
      for (const x of [-96, -80, -62, -44, 42, 60, 78, 94]) {
        const line = curve([[x * 1.1, -330], [x * 1.16, -220], [x * 0.9, -110], [x * 1.05, -20], [x * 1.4, 40]]).map(([a, b]): Point => [a + Math.sin(x + b / 26) * 4, b]);
        brushed(body, line, ink(BARK.deep, 0.85), 9, 0.3); brushed(body, line.map(([a, b]): Point => [a - 6, b]), ink(BARK.hi, 0.6), 3.4, 0.4);
      }
      for (const [x, y] of [[-88, -170], [86, -96], [-72, -28]] as const) { brushed(body, [[x - 14, y], [x, y - 9], [x + 14, y]], ink(BARK.deep), 9, 0.5); brushed(body, [[x - 12, y + 7], [x, y + 11], [x + 12, y + 7]], ink(BARK.hi, 0.6), 3, 0.5); }
    } });
    for (const k of SIDES) {
      const m = (list: readonly Point[]): Point[] => list.map(([x, y]) => [x * k, y]);
      for (const [line, widths, [dx, far]] of [[LOW_ANTLER, [46, 36, 24, 7], [20, 26]], [HIGH_ANTLER, [50, 38, 26, 7], [46, 62]]] as const) {
        const [[ax, ay], [bx, by]] = [nth(line, 1), nth(line, 2)];
        bone(body, m([[ax, ay], [ax - dx, ay - 40], [ax - far, ay - 96]]), [24, 15, 1]);
        bone(body, m([[bx, by], [bx + 26, by - 36], [bx + 18, by - 84]]), [18, 11, 1]);
        bone(body, m(line), widths, false, 6);
      }
      // Young wood winds around the antlers.
      bark(m([[90, -236], [130, -262], [126, -300], [176, -306]]), [32, 24, 16, 2]);
      bound(body, [k * 150, -266], k * -0.6, 20, 5);
    }
    turf(body, [[-104, 22], [-74, 30], [-40, 34], [38, 34], [72, 30], [104, 22]], 15, 4);
  }, [520, 720, 520, 70], { ambient: ['#a8a6ea', '#6a6cb0'], lights: [[0, -200, 170, '#b8c8ff', 0.3]] });
}

// ---------- The face ----------

/** The skull between the trunks, and moss over its chin. Its eyes are at 38 on both sides, and 209 up. */
export function treeFace(g: G, tribe: Tribe, phase: number): void {
  const now = nowAt(phase);
  const { cloth, lamp } = TRIBE[tribe];
  const beat = now.wave(0.5) * 0.12;
  light.color = '#eaf2ff';
  halo(g, 0, -170, 175, '#05040f', 0.85);
  onStage(g, (body) => {
    // Cloth behind the cheeks, tied to the antlers.
    for (const k of SIDES) {
      const s = now.wave(0.5, k) * 5;
      part(body, form([[k * 66, -240, true], [k * 104, -236, true], [k * 106 + s * 0.5, -180], [k * 100 + s, -126, true], [k * 86 + s, -142], [k * 74 + s, -118, true], [k * 72, -180]]), cloth, { drop: 3, size: 0.7, paint: () => { stroke(body, [[k * 66, -158 + s * 0.4], [k * 84 + s, -150], [k * 104 + s, -160]], '#f0dcae', 4); } });
    }
    sprite(body, `tree-skull-${tribe}`, [-130, -300, 130, 60], (s) => {
      for (const k of SIDES) { bone(s, [[k * 40, -250], [k * 84, -262], [k * 116, -248]], [30, 24, 15]); bound(s, [k * 88, -258], k * 0.1, 17, 5, cloth); }
      const half: readonly Corner[] = [[0, -286], [26, -288], [52, -268], [76, -232], [70, -196], [50, -164], [40, -132], [37, -96], [30, -66], [14, -54], [0, -52]];
      part(s, form([...half, ...[...half].slice(1, -1).reverse().map(([x, y]): Corner => [-x, y])]), M.BONE, { drop: 5, size: 1.5, grain: 1, turn: 1.5, paint: () => {
        for (const k of SIDES) {
          brushed(s, [[k * 78, -206], [k * 56, -176], [k * 48, -130], [k * 42, -80]], ink('#6f4440', 0.7), 24, 0.5);
          brushed(s, [[k * 24, -190], [k * 18, -160], [k * 19, -120], [k * 24, -84]], ink('#7d5146', 0.5), 12, 0.6);
          for (const line of [[[40, -278], [32, -262], [42, -250], [34, -238]], [[30, -122], [22, -112], [28, -100]], [[62, -214], [52, -206]]] as Point[][]) { const p = line.map(([x, y]): Point => [x * k, y]); stroke(s, p, ink('#3a1c1e', 0.9), 2.4); stroke(s, p.map(([x, y]): Point => [x + 1.4, y + 1]), '#ffffff', 1); }
          for (let i = 0; i < 7; i++) brushed(s, [[k * (30 - i * 4), -60], [k * (30 - i * 4), -70], [k * (29 - i * 4), -78 - luck(i) * 10]], css('#2a1a2c', 0.5), 2.2);
        }
        brushed(s, [[-2, -282], [0, -230], [0, -170], [0, -110]], '#fffef6', 18, 0.5);
      } });
      for (const k of SIDES) {
        s.fillStyle = css('#2a1220', 0.85); s.fill(form([[k * 8, -198], [k * 24, -232], [k * 50, -238], [k * 70, -218], [k * 56, -190], [k * 30, -182]]).path);
        s.fillStyle = '#04010a'; s.fill(form([[k * 13, -200], [k * 26, -226], [k * 48, -230], [k * 62, -214], [k * 52, -194], [k * 30, -188]]).path);
        part(s, form([[k * 4, -212], [k * 16, -234], [k * 44, -250], [k * 72, -244], [k * 82, -222, true], [k * 62, -230], [k * 38, -228], [k * 20, -212], [k * 9, -196, true]]), M.BONE, { drop: 5, size: 0.8 });
        s.fillStyle = '#0d030b'; s.fill(form([[k * 3, -88, true], [k * 13, -84], [k * 14, -68], [k * 4, -66, true]]).path);
        // The enemy's has the tusks of a hunter.
        if (tribe === 1) bone(s, [[k * 30, -84], [k * 50, -62], [k * 52, -30], [k * 40, -8]], [15, 13, 8, 1]);
      }
      const mark: Point[] = tribe === 0 ? curve([[-24, -272], [-12, -258], [0, -252], [12, -258], [24, -272]], 4) : [[-26, -274], [-14, -254], [-7, -268], [0, -248], [7, -268], [14, -254], [26, -274]];
      stroke(s, mark, css(lamp.deep), 9, false); stroke(s, mark, lamp.hot, 5, false); stroke(s, mark, lamp.core, 1.8, false);
      sign(s, [0, -150], 15, tribe);
      // Roots, moss and flowers have grown over its chin.
      for (const k of SIDES) part(s, ribbon([[k * 96, 24], [k * 56, 6], [k * 30, -22], [k * 6, -46]], [30, 24, 16, 3], 10), BARK, { drop: 3, size: 0.8, grain: 1 });
      for (const k of SIDES) part(s, ribbon([[k * 60, 40], [k * 26, 22], [k * -2, 4], [k * -18, -24]], [26, 20, 13, 2], 10), BARK, { drop: 3, size: 0.7, grain: 1 });
      turf(s, [[-92, 24], [-78, 18], [-62, 8]], 10, 2); turf(s, [[40, -2], [54, 6], [70, 14], [88, 24]], 10, 6); turf(s, [[-16, 26], [4, 30], [24, 28]], 10, 8);
      for (const [x, y] of [[-70, 8], [60, 2], [6, 24]] as const) for (let n = 0; n < 6; n++) { const a = (n / 6) * TAU; s.fillStyle = n === 5 ? '#ffd88a' : '#dce8ff'; s.fill(oval(x + (n === 5 ? 0 : Math.cos(a) * 5), y + (n === 5 ? 0 : Math.sin(a) * 4), 3.4).path); }
      for (const k of SIDES) rock(s, [[k * 118, 40], [k * 122, 14], [k * 142, 4], [k * 164, 16], [k * 166, 40]], M.STONE, 0.8);
    });
    // Yours look round and calm, and the enemy's are slits.
    for (const k of SIDES) at(body, [k * 38, -209], 0, () => {
      halo(body, 0, 0, 40, lamp.glow, 0.95 + beat);
      const shape = (w: number, h: number) => (tribe === 0 ? form([[-w, 1], [-w * 0.3, -h], [w * 0.5, -h * 0.9], [w, 1], [w * 0.3, h * 0.9], [-w * 0.5, h * 0.8]]) : form([[-k * w, h * 0.8, true], [-k * w * 0.1, -h * 0.5], [k * w * 1.1, -h * 1.1, true], [k * w * 0.5, h * 0.7]]));
      shine(body, shape(14, 9), lamp.hot, lamp.glow, 13);
      body.fillStyle = lamp.core; body.fill(shape(8, 5).path);
    });
  }, [190, 320, 190, 70], { ambient: ['#a9bcf0', '#6f7cc0'], lights: [[0, -190, 150, '#f4f0ff', 0.5], ...SIDES.map((k) => [k * 38, -209, 70, lamp.hot, 0.8] as const), [0, 10, 130, '#a8c8ff', 0.25]] });
}
