// The Beast Nest, the Mirror Pool, the Sleeping Giant and the Thunderhead. Each of them goes through stages.
import { clamp, lerp } from '../draw';
import { bump, mirrored, ripple, SIDES, span, spray, standard } from './hutKit';
import { bone, bound, cracks, LAMPS, nowAt, post, TRIBE, type Tribe, turf } from './home';
import { leaf } from './flora';
import { ink, light, M, type Material, part } from './kit';
import { foam, raise } from './lodgeLevels';
import { ease } from './motion';
import { angle, at, between, blendOf, brushed, type Corner, css, curve, form, type G, halo, inside, luck, mix, nth, oval, type Point, ribbon, shine, sprite, stroke, TAU } from './paint';
import { moss, rock } from './stoneBearer';
import { fork } from './stormcaller';
import { layered, type Tongue, TONES, tongues } from './tones';
import { bush, stone, tree } from './wild';

const AREA = [240, 380, 240, 70] as const;
type Hut = (g: G, phase: number) => void;
const corners = (points: readonly Point[]): Corner[] => points.map(([x, y]) => [x, y]);
const sharp = (points: readonly Point[]): Corner[] => points.map(([x, y]) => [x, y, true]);

// ---------- Beast Nest ----------

/** How far the egg is, from quiet to nearly open. */
export type EggStage = 0 | 1 | 2 | 3;
const EGG: readonly Point[] = [[-76, -74], [-66, -138], [-34, -192], [2, -210], [38, -190], [70, -136], [78, -74], [54, -20], [0, -4], [-52, -20]];
export const SHELL: Material = { hi: '#d98a66', base: '#7c3f44', low: '#4a2434', deep: '#1a0a16' };
const TWIG: Material = { hi: '#a87858', base: '#5f3c36', low: '#3a2229', deep: '#140a12' };
const SPLITS: readonly (readonly Point[])[] = [
  [[-10, -198], [4, -178], [-14, -158], [6, -140]], [[40, -180], [26, -154], [44, -136], [30, -112], [48, -94]], [[-56, -150], [-34, -134], [-50, -112], [-28, -94], [-44, -68]],
  [[6, -140], [-6, -118], [12, -98], [-4, -76], [12, -50]], [[30, -112], [12, -98]], [[-28, -94], [-4, -76]],
];
function egg(s: G): void {
  part(s, form(corners(EGG)), SHELL, { drop: 0, size: 1.9, turn: 1.4, paint: () => {
    // Scales, lit from the upper right and each with a pale edge.
    for (let row = 0; row < 9; row++) for (let i = -4; i < 5; i++) {
      const [x, y] = [i * 24 + (row % 2) * 12, -208 + row * 23];
      const tone = clamp(0.55 + x / 170 - row * 0.05 + (luck(row * 9 + i) - 0.5) * 0.24);
      const scale = form([[x - 13, y - 4], [x, y - 11], [x + 13, y - 4], [x + 10, y + 11], [x, y + 21, true], [x - 10, y + 11]]);
      s.fillStyle = ink('#12060e', 0.9); s.fill(form([[x - 15, y - 4], [x, y - 11], [x + 15, y - 4], [x + 12, y + 13], [x, y + 25, true], [x - 12, y + 13]]).path);
      s.fillStyle = css(mix('#3a1a2c', '#c26a50', tone)); s.fill(scale.path);
      brushed(s, [[x - 1, y - 8], [x, y + 4], [x, y + 17]], css(mix('#5a2a34', '#ffb07a', tone), 0.8), 4, 0.8);
      brushed(s, [[x + 12, y - 3], [x + 9, y + 10], [x + 1, y + 19]], css('#ffd0a0', 0.15 + tone * 0.6), 2, 0.7);
    }
  } });
}
/** The egg before it opens: what is left of it while it hatches, or all of it. */
export const beastNest = (tribe: Tribe, stage: EggStage, hatching = false): Hut => (g, phase) => {
  const t = hatching ? phase : 0;
  const open = span(t, 0.34, 0.5);
  const hot = hatching ? 1 : stage / 3;
  const own = TRIBE[tribe].lamp;
  raise(g, {
    lamp: LAMPS.fire, wide: 190,
    lights: (flicker) => [[0, -20, 200 * flicker, '#ff8a3c', 1.1], [0, -130, 130 + hot * 60 + open * 80, '#ffb060', 0.25 + hot * 0.5 + open * 0.5]],
    paint: (body, now) => {
      const beat = 0.5 + 0.5 * now.wave(stage > 1 || hatching ? 2 : 1);
      const a = phase * TAU * 2;
      sprite(body, 'hut-nest-back', [-180, -190, 180, 40], (s) => {
        for (const k of SIDES) {
          bone(s, mirrored(k, [[72, 0], [110, -58], [104, -110]]), [22, 17, 1], true, 2);
          bone(s, mirrored(k, [[106, 10], [160, -54], [150, -130], [100, -176]]), [30, 26, 18, 1], false, 4);
        }
        for (const [x, y, x2, y2, w] of [[-160, -10, -50, -50, 15], [160, -8, 52, -54, 15], [-128, -44, -10, -36, 13], [128, -42, 14, -34, 13], [-140, -28, -60, -66, 9], [144, -30, 64, -68, 9]] as const) post(s, [[x, y], [(x + x2) / 2, (y + y2) / 2 - 8], [x2, y2]], [w, w * 0.9, w * 0.4], TWIG);
      });
      tongues(body, Array.from({ length: 9 }, (_, i): Tongue => { const k = i / 4 - 1; return { root: [k * 92, -18 - (1 - k * k) * 8], turn: -Math.PI / 2 + k * 0.25, long: (56 + luck(i) * 34) * (1 + hot * 0.35), wide: 36, bend: -k * 0.4, sway: a + i * 1.9 }; }), TONES.fire);
      const shake = hatching ? (t < 0.34 ? 5 : 0) : [0, 0, 1.4, 3][stage] ?? 0;
      const sway = now.wave(stage > 2 || hatching ? 6 : 4) * shake;
      if (open < 1) at(body, [sway, -6], sway * 0.012, () => {
        halo(body, 0, -104, 140 + beat * 14, '#ff7a2c', 0.25 + hot * 0.45);
        sprite(body, 'hut-egg', [-90, -222, 90, 8], egg);
        // Light shines through the shell, and something moves in there.
        inside(body, form(corners(EGG)), () => {
          body.save(); body.globalCompositeOperation = 'screen'; halo(body, 4, -92, 96, '#ff8a24', (0.22 + hot * 0.7) * (0.75 + beat * 0.25)); body.restore();
          if (stage > 1 || hatching) { body.save(); body.globalAlpha *= 0.55; body.fillStyle = '#24060f'; body.fill(form([[-42, -50], [-40, -104], [-58, -140], [-22, -128], [10, -142], [46, -118], [60, -88], [24, -72], [34, -36], [-10, -24]]).path); body.restore(); halo(body, 16, -108, 22, own.glow, 0.9); body.fillStyle = own.core; body.fill(form([[6, -112, true], [18, -113 - beat * 2], [27, -104, true], [17, -104 + beat * 2]]).path); }
        });
        cracks(body, SPLITS.slice(0, hatching ? 6 : [0, 1, 3, 6][stage]), LAMPS.fire, 2.6 + hot * 2 + beat * 0.8);
      }, 1 + t * 0.14 + open * 0.16);
      if (open > 0) {
        // What is left of the shell, and who was in it.
        const show = 1 - span(t, 0.86, 1) * 0.5;
        at(body, [0, -18], 0, () => {
          halo(body, 0, -100, 170, '#ff9a3c', 0.9 * show);
          body.save(); body.globalAlpha *= ease(open) * show;
          const head = form([[-76, 10], [-70, -70], [-44, -112], [-84, -168, true], [-34, -142], [0, -150], [34, -142], [84, -168, true], [44, -112], [70, -70], [76, 10]]);
          body.fillStyle = '#1a060e'; body.fill(head.path);
          cracks(body, [[[-50, -60], [-30, -40], [-44, -10]], [[50, -60], [30, -40], [44, -10]], [[0, -140], [-6, -126], [4, -114]]], LAMPS.fire, 3);
          for (const k of SIDES) { halo(body, k * 24, -96, 34, own.glow, 1); shine(body, form(sharp(mirrored(k, [[10, -90], [22, -102], [44, -108], [34, -92], [22, -88]]))), own.core, own.glow, 10); }
          const jaws = form([[-34, -66, true], [0, -58], [34, -66, true], [24, -38], [0, -28], [-24, -38]]); body.fillStyle = '#ffb43c'; body.fill(jaws.path); halo(body, 0, -50, 50, '#ffd060', 0.9);
          for (const x of [-22, -8, 8, 22]) { body.fillStyle = '#fffaea'; body.fill(form([[x - 6, -66, true], [x + 6, -66, true], [x, -46, true]]).path); }
          body.restore();
        });
        const edge: Corner[] = [[-80, -74], [-70, -104, true], [-54, -78, true], [-38, -100, true], [-18, -70, true], [4, -94, true], [22, -68, true], [42, -98, true], [58, -76, true], [74, -106, true], [82, -74], [56, -20], [0, -4], [-54, -20]];
        part(body, form(edge.map(([x, y, s]): Corner => (s === true ? [x * 1.1, y * 0.9 - 4, true] : [x * 1.1, y * 0.9 - 4]))), SHELL, { drop: 4, size: 1.4, paint: () => { for (let i = 0; i < 22; i++) { const [x, y] = [-80 + luck(i * 3) * 160, -80 + luck(i * 7) * 70]; stroke(body, [[x - 11, y], [x, y + 12], [x + 11, y]], ink('#12060e', 0.8), 2.4); } } });
      }
      // The front of the nest.
      sprite(body, 'hut-nest-front', [-185, -40, 185, 46], (s) => {
        for (const [i, [x, y, x2, y2, w]] of ([[-166, 4, -36, -14, 17], [164, 4, 28, -12, 17], [-144, -16, -76, 16, 13], [146, -16, 78, 16, 13], [-104, 20, 34, -4, 16], [112, 22, -28, 4, 15], [-60, 26, 70, 18, 12], [-172, 16, -96, 26, 11], [172, 16, 100, 26, 11]] as const).entries()) {
          post(s, [[x, y], [(x + x2) / 2, (y + y2) / 2 - 6], [x2, y2]], [w, w * 0.95, w * 0.55], i % 3 === 1 ? M.WOOD : TWIG);
          if (i % 2 === 0) post(s, [[lerp(x, x2, 0.4), lerp(y, y2, 0.4) - 5], [lerp(x, x2, 0.48), lerp(y, y2, 0.4) - 20]], [6, 1], TWIG);
        }
        for (const [x, y, size, seed] of [[-130, 26, 1.5, 1], [134, 28, 1.6, 3]] as const) stone(s, [x, y], size, seed, false);
        // Bones of what it will eat.
        for (const [x, y, turn] of [[-84, 30, 0.2], [64, 32, -0.3]] as const) at(s, [x, y], turn, () => { bone(s, [[-18, 0], [0, 1], [18, 0]], [7, 6, 7]); for (const e of [-19, 19]) for (const d of [-3.6, 3.6]) part(s, oval(e, d, 5), M.BONE, { drop: 1, size: 0.3 }); });
      });
      standard(body, now, -158, tribe, 106, 66);
    },
    over: (body, now, flicker) => {
      for (const [i, x] of [-88, -52, -16, 22, 56, 92].entries()) { const y = 2 + (i % 2) * 11; halo(body, x, y, 24, '#ff5a14', 0.8 * flicker); const lit = 0.5 + 0.5 * now.wave(1, i); body.fillStyle = '#2a0c12'; body.fill(oval(x, y, 10, 6.5).path); body.fillStyle = css(mix('#ff4a14', '#ffc04a', lit)); body.fill(form([[x - 7, y, true], [x - 2, y - 4], [x + 7, y - 1, true], [x + 1, y + 3]]).path); }
      const many = 10 + Math.round(hot * 10);
      for (let i = 0; i < many; i++) { const [k, n] = now.cycle(0.5, i / many); const x = (luck(i * 5 + n) - 0.5) * 210 + now.wave(0.5, i) * 8; body.fillStyle = css(i % 3 === 0 ? '#fff3c4' : '#ff9a3a', 1 - k * k); body.fill(oval(x, -40 - k * 190, 3.4 * (1 - k * 0.6)).path); }
      if (!hatching) return;
      const flash = bump(t, 0.3, 0.56);
      if (flash > 0) { halo(body, 0, -110, 230 * flash, '#fff3c4', flash); halo(body, 0, -110, 120 * flash, '#ffffff', flash); }
      spray(body, [0, -100], span(t, 0.34, 0.66), 190, 22, TONES.fire, -3.3, 0.16, 17);
      // Pieces of the shell fly away.
      const fly = span(t, 0.36, 0.82);
      if (fly > 0 && fly < 1) for (let i = 0; i < 12; i++) { const a = -3.1 + (i / 11) * 3.06; const far = 60 + fly * (100 + luck(i) * 60); const r = 9 + luck(i * 3) * 9; at(body, [Math.cos(a) * far, Math.min(18, -100 + Math.sin(a) * far * 0.9 + fly * fly * 190)], i + fly * 9 * (i % 2 === 0 ? 1 : -1), () => { body.fillStyle = '#12060e'; body.fill(form([[-r - 2, -3, true], [-2, -r - 2, true], [r + 2, 2, true], [0, r + 1, true]]).path); body.fillStyle = i % 2 === 0 ? '#b0604e' : '#7c3f44'; body.fill(form([[-r, -3, true], [-2, -r, true], [r, 2, true], [0, r - 2, true]]).path); brushed(body, [[-r, -3], [-2, -r], [r, 2]], '#ffc090', 2, 0.4); }, 1 - fly * 0.4); }
      ripple(body, [0, 4], 60 + span(t, 0.36, 0.8) * 130, '#ffc04a', 15 * (1 - span(t, 0.36, 0.8)), t > 0.36 ? 1 - span(t, 0.36, 0.8) : 0, 0.22);
    },
  }, phase, '#ffa060', AREA);
};

// ---------- Mirror Pool ----------

const SCALES: Material = { hi: '#8fd8ff', base: '#3a8fb0', low: '#1f5478', deep: '#081a38' };
const [MIDDLE, RX, RY] = [-126, 72, 104] as const;
/** A serpent of stone and water that looks into the mirror. It is drawn on the right. */
function serpent(g: G): void {
  const line: Point[] = [[36, 12], [100, 2], [124, -68], [100, -140], [116, -196], [82, -236]];
  const widths = [18, 36, 37, 31, 27, 21];
  // A fin along its back.
  const all = curve(line, 8);
  for (let i = 9; i < 38; i += 2) { const [a, b] = [nth(all, i), nth(all, i + 1)]; const turn = angle(a, b) + Math.PI / 2; at(g, a, turn, () => { part(g, form([[8, -7, true], [30 + (i % 4) * 3, 3, true], [8, 8, true]]), M.DEEP, { drop: 1.5, size: 0.4 }); }); }
  part(g, ribbon(line, widths), SCALES, { drop: 4, size: 1, turn: 1.2, paint: () => {
    for (const [i, p] of all.entries()) if (i % 2 === 0 && i < all.length - 1) at(g, p, angle(p, nth(all, i + 1)) + Math.PI / 2, () => {
      // Pale plates on its belly, and scales.
      brushed(g, [[-19, -1], [-9, 2], [-3, 0]], ink('#d8f2ff', 0.85), 4, 0.3);
      for (let n = 0; n < 3; n++) stroke(g, [[-1 + n * 7, -4], [3 + n * 7, 3], [6 + n * 7, -4]], ink(SCALES.deep, 0.8), 2);
    });
  } });
  at(g, [84, -238], 0, () => { g.scale(-1, 1);
    for (const [turn, long] of [[2.5, 44], [2.95, 50], [3.4, 40]] as const) at(g, [-12, -6], turn, () => { part(g, form([[0, -7, true], [long * 0.6, -8], [long, 0, true], [long * 0.5, 6], [0, 7, true]]), M.DEEP, { drop: 2, size: 0.45, turn: 0, paint: () => { brushed(g, [[0, 0], [long, 0]], ink(M.DEEP.hi), 2); } }); });
    part(g, form([[-16, 8], [8, 6], [40, 8], [44, 13], [20, 21], [-8, 20]]), SCALES, { drop: 2, size: 0.6 });
    for (const [x, l] of [[24, 9], [34, 15]] as const) at(g, [x, 6], 0, () => { part(g, form([[-3.4, -2, true], [3.4, -2, true], [0.6, l, true]]), M.BONE, { drop: 1, size: 0.3 }); });
    part(g, form([[-22, 12], [-26, -12], [-4, -28], [24, -21], [50, -5], [48, 7], [22, 10]]), SCALES, { drop: 4, size: 0.9, paint: () => { brushed(g, [[-8, -20], [18, -16], [46, -2]], ink('#d8f2ff', 0.6), 5); g.fillStyle = '#05101f'; g.fill(oval(42, -3, 2.4, 1.6).path); } });
    g.fillStyle = '#04081a'; g.fill(form([[-2, -14, true], [14, -12], [24, -4, true], [8, -2]]).path);
    bone(g, [[-8, -20], [-26, -32], [-34, -50]], [10, 7, 1]);
  });
}
/** Someone of water, whose eyes are all that can be seen of a face. */
const DOUBLE: readonly Point[] = [[-48, 20], [-46, -40], [-32, -66], [-38, -104], [-20, -130], [0, -136], [20, -130], [38, -104], [32, -66], [46, -40], [50, 20]];
export const mirrorPool = (tribe: Tribe, ready: boolean, copying = false): Hut => (g, phase) => {
  const t = copying ? phase : 0;
  const shows = ready || copying;
  raise(g, {
    lamp: LAMPS.water, wide: 180,
    lights: (flicker) => [[0, MIDDLE, (shows ? 220 : 200) * flicker, '#a8d8ff', shows ? 1.25 : 1], [0, 0, 120, '#5fa0ff', 0.6], [0, -250, 120, '#f0f8ff', 0.8]],
    paint: (body, now) => {
      const lit = copying ? 1 : ready ? 0.8 + 0.2 * now.wave(1) : 0.4;
      sprite(body, 'hut-mirror-foot', [-180, -50, 180, 50], (s) => {
        part(s, oval(0, 4, 160, 36), M.STONE, { drop: 0, size: 1.1 });
        const water = oval(0, 3, 142, 26);
        s.fillStyle = blendOf(s, [0, -24, 0, 30], ['#081c50', '#1f5fb4', '#3f9df0', '#14489a']); s.fill(water.path);
        inside(s, water, () => { for (let i = 0; i < 20; i++) { const [x, y] = [(luck(i * 3) - 0.5) * 260, -18 + luck(i * 5) * 44]; brushed(s, [[x - 14, y], [x, y - 1.6], [x + 14, y + 1]], css(i % 2 === 0 ? '#a8e0ff' : '#0c2f74', 0.6), 2, 0.8); } });
      });
      for (let i = 0; i < 2; i++) { const [k] = now.cycle(0.5, i / 2); ripple(body, [0, 6], 40 + k * 92, '#a8e0ff', 3.4 * (1 - k) + 0.4, 0.8 * (1 - k), 0.18); }
      halo(body, 0, MIDDLE, 165, '#4f8fff', 0.3 + lit * 0.5);
      // The mirror: a ring of stones, and water that stands upright in it.
      sprite(body, 'hut-mirror-ring', [-100, -250, 100, 0], (s) => { part(s, oval(0, MIDDLE, RX + 17, RY + 17), M.STONE, { drop: 0, size: 1, paint: () => { for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; stroke(s, [[Math.cos(a) * (RX - 4), MIDDLE + Math.sin(a) * (RY - 4)], [Math.cos(a + 0.05) * (RX + 22), MIDDLE + Math.sin(a + 0.05) * (RY + 22)]], ink(M.STONE.deep), 2.6, false); } } }); });
      for (let i = 0; i < 18; i += 2) { const a = ((i + 0.5) / 18) * TAU; const [x, y] = [Math.cos(a) * (RX + 9), MIDDLE + Math.sin(a) * (RY + 9)]; halo(body, x, y, 12, '#5fb8ff', lit); body.fillStyle = css(mix('#2a3a5c', '#e8fbff', lit)); body.fill(form([[x - 3.4, y, true], [x, y - 4.4, true], [x + 3.4, y, true], [x, y + 4.4, true]]).path); }
      const glass = oval(0, MIDDLE, RX, RY);
      body.fillStyle = blendOf(body, [-30, MIDDLE - RY, 30, MIDDLE + RY], [mix('#16347c', '#1c4fb8', lit), mix('#1f56a8', '#3f9df0', lit), mix('#0c2460', '#123f9c', lit)]); body.fill(glass.path);
      inside(body, glass, () => {
        for (let i = 0; i < 3; i++) { const [k] = now.cycle(0.5, i / 3); body.lineWidth = 4 * (1 - k) + 0.5; body.strokeStyle = css('#c8f0ff', 0.6 * (1 - k) * (0.4 + lit)); body.stroke(oval(0, MIDDLE + 8, RX * k * 1.3, RY * k * 1.3).path); }
        for (let i = 0; i < 9; i++) { const y = MIDDLE - RY + i * 25; brushed(body, Array.from({ length: 7 }, (_, n): Point => [-78 + n * 26, y + now.wave(0.5, i + n * 1.1) * 5]), css(i % 2 === 0 ? '#9fdcff' : '#0c2f74', 0.35), 4, 0.5); }
        if (shows) at(body, [0, MIDDLE + 78 + now.wave(0.5) * 2 + t * 14], 0, () => {
          // Someone looks back at you, until they are out here.
          body.globalAlpha *= 1 - ease(span(t, 0.2, 0.6));
          halo(body, 0, -90, 84, '#c8ecff', 0.75);
          body.fillStyle = css('#061234', 0.94); body.fill(form(corners(DOUBLE)).path);
          for (const k of SIDES) body.fill(ribbon(mirrored(k, [[20, -118], [46, -136], [40, -170]]), [17, 12, 1]).path);
          for (const k of SIDES) { halo(body, k * 16, -96, 24, '#8fdcff', 1); shine(body, form(sharp(mirrored(k, [[6, -92], [14, -100], [30, -104], [22, -91]]))), '#ffffff', '#8fdcff', 8); }
        }, 0.94);
        body.save(); body.globalAlpha *= 0.2 + lit * 0.12; body.fillStyle = '#ffffff'; body.fill(form([[-84, -160, true], [-4, -240, true], [20, -240, true], [-84, -124, true]]).path); body.fill(form([[-84, -108, true], [36, -240, true], [44, -240, true], [-84, -98, true]]).path); body.restore();
      });
      light.color = '#d8f4ff';
      sprite(body, 'hut-serpents', [-175, -300, 175, 44], (s) => { for (const k of SIDES) { s.save(); s.scale(k, 1); serpent(s); s.restore(); } });
      for (const k of SIDES) { halo(body, k * 76, -246, 24, '#8fdcff', 0.3 + lit * 0.7); body.fillStyle = css(mix('#3a6ab0', '#f2fdff', lit)); body.fill(form(sharp(mirrored(k, [[84, -250], [72, -249], [63, -243], [76, -242]]))).path); }
      sprite(body, 'hut-moon', [-52, -276, 52, -214], (s) => { part(s, form([[-42, -268, true], [-32, -240], [0, -224], [32, -240], [42, -268, true], [24, -250], [0, -243], [-24, -250]]), M.BONE, { drop: 3, size: 0.8 }); });
      standard(body, now, -164, tribe, 100, 62);
      for (const [x, y, size, seed] of [[-146, 26, 2, 1], [-106, 36, 1.7, 2], [108, 36, 1.8, 3], [150, 22, 2.1, 4], [172, 8, 1.4, 1]] as const) stone(body, [x, y], size, seed, seed === 2);
      if (!copying) return;
      // It climbs out of the water, and stands up.
      const out = ease(span(t, 0.12, 0.8));
      body.save(); body.beginPath(); body.rect(-240, -400, 480, 412); body.clip();
      at(body, [4, 14 + lerp(160, 0, out)], 0, () => {
        const a = out * 0.9;
        for (const k of SIDES) layered(body, mirrored(k, [[34, -76], [66 + 8 * a, -58 - 36 * a], [74 + 14 * a, -22 - 86 * a]]), 25, TONES.water, { taper: 0.3 });
        for (const k of SIDES) layered(body, mirrored(k, [[16, -116], [46, -138], [40, -176]]), 20, TONES.water);
        const whole = form(corners(DOUBLE));
        body.lineWidth = 5; body.strokeStyle = '#071634'; body.stroke(whole.path);
        body.fillStyle = blendOf(body, [-30, -140, 30, 20], ['#9fe8ff', '#3f9ff2', '#1c62d8', '#123f9c']); body.fill(whole.path);
        inside(body, whole, () => { for (let i = 0; i < 14; i++) { const [k] = now.cycle(1, luck(i)); const x = (luck(i * 3) - 0.5) * 84; const y = -150 + k * 190; brushed(body, [[x, y - 22], [x + 3, y], [x - 2, y + 22]], css(i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#8fdcff' : '#14489a', 0.85), 5, 0.8); } brushed(body, [[34, -128], [26, -70], [42, -20]], '#dff8ff', 5, 0.7); });
        body.fillStyle = '#04102c'; body.fill(form([[-26, -104], [0, -114], [26, -104], [22, -84], [0, -74], [-22, -84]]).path);
        for (const k of SIDES) { halo(body, k * 13, -94, 20, '#8fdcff', 1); shine(body, form(sharp(mirrored(k, [[4, -91], [11, -98], [23, -101], [17, -89]]))), '#ffffff', '#8fdcff', 8); }
      });
      body.restore();
      const splash = bump(t, 0.08, 0.72);
      if (splash > 0) foam(body, now, Array.from({ length: 11 }, (_, i) => [(i - 5) * 16, 14 - splash * luck(i) * 18 * (1 - Math.abs(i - 5) / 6), splash * (9 + luck(i + 3) * 8)] as const));
    },
    over: (body, now) => {
      const lit = copying ? 1 : ready ? 0.8 + 0.2 * now.wave(1) : 0.4;
      const y = -274 + now.wave(0.5) * 2.5;
      halo(body, 0, y, 50, '#a8dcff', 0.3 + lit * 0.7); body.fillStyle = css(mix('#4a6a98', '#f4feff', lit)); body.fill(oval(0, y, 10).path); brushed(body, [[-6, y + 3], [0, y + 7], [7, y + 1]], css('#5f9fe0', 0.8), 3);
      if (shows) for (let i = 0; i < 10; i++) { const [k, n] = now.cycle(0.5, i / 10); const x = (luck(i * 5 + n) - 0.5) * 200; halo(body, x, -20 - k * 210, 9, '#5fb8ff', Math.sin(k * Math.PI)); body.fillStyle = css('#f2fdff', Math.sin(k * Math.PI)); body.fill(oval(x, -20 - k * 210, 2.4, 3.2).path); }
      if (copying) { spray(body, [0, 4], span(t, 0.1, 0.66), 130, 13, TONES.water, -2.8, -0.34, 13); const k = span(t, 0.1, 0.8); ripple(body, [0, 8], 40 + k * 120, '#dff8ff', 10 * (1 - k), 1 - k, 0.2); }
    },
  }, phase, '#bfe6ff', AREA);
};

// ---------- Sleeping Giant ----------

const GRASS: Material = { hi: '#c4e870', base: '#5f9440', low: '#33603c', deep: '#10261e' };
const GREY: Material = { hi: '#cfd0c0', base: '#85877f', low: '#525862', deep: '#1a1d28' };
const ARM: Material = { hi: '#b9bf94', base: '#6b7458', low: '#414c48', deep: '#151d20' };
/** Its head, which is 140 wide. `lit` is how awake it is. */
function giantHead(g: G, lit: number, open: number, sway: (i: number) => number): void {
  // A beard of roots.
  for (const [i, [x, long]] of ([[-44, 36], [-28, 52], [-11, 62], [8, 60], [26, 50], [43, 36]] as const).entries()) part(g, ribbon([[x, 30 + open * 8], [x * 1.1 + sway(i) * 0.5, 34 + long * 0.5 + open * 8], [x * 1.02 + sway(i + 1), 34 + long + open * 10]], [19, 15, 1]), i % 2 === 0 ? M.WOOD : M.SHAG, { drop: 2, size: 0.5, grain: 1 });
  sprite(g, 'hut-giant-face', [-86, -84, 86, 60], (s) => {
    rock(s, [[-62, 32], [-74, -10], [-52, -48], [0, -62], [54, -48], [74, -8], [62, 34], [30, 48], [-32, 48]], GREY, 1.5, () => {
      for (const line of [[[44, 10], [54, 20], [46, 32]], [[-60, 4], [-50, 14], [-56, 26]], [[-30, -46], [-22, -36], [-28, -28]]] as Point[][]) stroke(s, line, ink(GREY.deep), 2.6, false);
      // Cheeks, worn by rain.
      for (const k of SIDES) brushed(s, mirrored(k, [[14, 14], [32, 20], [54, 10]]), ink(GREY.hi, 0.7), 9, 0.7);
    });
    for (const k of SIDES) { s.fillStyle = ink('#0c0f18', 0.85); s.fill(form(corners(mirrored(k, [[11, -2], [28, -12], [54, -6], [50, 9], [28, 12]]))).path); }
    part(s, form([[-9, -14], [9, -14], [15, 6], [20, 18], [0, 30], [-20, 18], [-15, 6]]), GREY, { drop: 5, size: 0.8 });
    moss(s, [[-68, -22], [-50, -48], [-18, -62], [20, -62], [50, -48], [68, -22]], 11, 4);
  });
  for (const k of SIDES) {
    if (lit < 0.15) { part(g, form(corners(mirrored(k, [[12, 0], [30, -9], [52, -2], [44, 7], [26, 9]]))), GREY, { drop: 2, size: 0.4 }); stroke(g, mirrored(k, [[13, 3], [30, 10], [51, 1]]), '#0c0f18', 3); }
    else {
      halo(g, k * 31, 0, 46 * lit, LAMPS.earth.glow, lit);
      for (const [q, c] of [[1, LAMPS.earth.glow], [0.72, LAMPS.earth.hot], [0.36, '#ffffff']] as const) { g.fillStyle = c; g.fill(form(sharp(mirrored(k, [[31 - 17 * q, 2 + 2 * q], [31 - 2 * q, 2 - 9 * q * lit], [31 + 18 * q, 1 - 8 * q * lit], [31 + 7 * q, 2 + 8 * q * lit]]))).path); }
    }
    // Brows of stone that come down in anger.
    part(g, form(corners(mirrored(k, [[5, -12 + lit * 8], [20, -24 + lit * 6], [58, -20 - lit * 9], [56, -8 - lit * 9], [24, -8 + lit * 5]]))), GREY, { drop: 4, size: 0.6 });
  }
  if (open > 0.05) { g.fillStyle = '#08060e'; g.fill(form([[-30, 33, true], [0, 28], [30, 33, true], [22, 34 + open * 14], [-22, 34 + open * 14]]).path); }
}
/** `rise` runs from 0, where it lies, to 1, where it stands. `striking`: it beats the ground with both fists in turn. */
function giant(g: G, phase: number, rise: number, striking: boolean, tribe: Tribe): void {
  const up = ease(rise);
  const lit = clamp(rise * 2.4 - 0.5);
  raise(g, {
    lamp: LAMPS.earth, wide: 205,
    lights: (flicker) => [[0, lerp(-60, -190, up), 180 * flicker, '#d8ff9a', 0.45 + lit * 0.6], [0, -60, 220, '#c8d0ff', 0.3]],
    paint: (body, now) => {
      const breath = now.wave(0.5) * (1 - up) * 5;
      const shake = rise > 0 && rise < 0.5 ? Math.sin(rise * 120) * 2.6 * (1 - rise * 2) : 0;
      const sway = (i: number): number => now.wave(0.5, i) * 3;
      const width = lerp(172, 116, up); const chest = -74 - up * 96; const high = lerp(-156, -254, up) - breath;
      const blow = (k: number) => (phase + (k < 0 ? 0 : 0.5)) % 1;
      const raised = (k: number): number => { if (!striking) return 0; const q = blow(k); return q < 0.55 ? ease(q / 0.55) : q < 0.7 ? 1 - span(q, 0.55, 0.7) ** 2 : 0; };
      at(body, [shake, 0], 0, () => {
        if (up > 0.1) for (const k of SIDES) {
          part(body, ribbon([[k * 48, chest + 76], [k * 56, chest * 0.4], [k * 54, 2]], [72, 66, 56]), ARM, { drop: 0, size: 1.3, turn: 1.5 });
          at(body, [k * 58, 8], 0, () => { sprite(body, 'hut-giant-foot', [-50, -46, 50, 18], (s) => { rock(s, [[-38, 10], [-36, -18], [-14, -34], [18, -32], [38, -14], [42, 10]], GREY, 1); moss(s, [[-26, -28], [-4, -36], [18, -32]], 7, 3); }); });
        }
        // The hill is its back.
        const hill: Corner[] = [[-width, lerp(16, -52, up)], [-width * 0.96, lerp(-56, -148, up)], [-width * 0.6, high * 0.88], [-width * 0.1, high], [width * 0.52, high * 0.92], [width * 0.95, lerp(-54, -146, up)], [width, lerp(16, -52, up)], [0, lerp(28, -36, up)]];
        part(body, form(hill), GRASS, { drop: 0, size: 2, turn: 1.4, paint: () => {
          for (const [x, y, r] of [[-0.68, 0.36, 30], [0.6, 0.44, 34], [0.24, 0.72, 20], [-0.32, 0.8, 18], [0.84, 0.16, 24]] as const) at(body, [x * width, high * y], 0, () => { rock(body, [[-r, r * 0.5], [-r * 0.8, -r * 0.5], [r * 0.1, -r * 0.8], [r, -r * 0.1], [r * 0.6, r * 0.6]], GREY, 0.8); });
          for (let i = 0; i < 90; i++) { const [x, y] = [(luck(i * 3) - 0.5) * width * 2, high * (0.05 + luck(i * 5) * 0.92)]; brushed(body, [[x, y + 7], [x + 1, y], [x - 3 + luck(i) * 6, y - 9]], ink(nth([GRASS.hi, GRASS.base, GRASS.low], i % 3), 0.9), 4.4, 0.8); }
        } });
        if (lit > 0) { body.save(); body.globalAlpha *= lit; cracks(body, [[[-58, high * 0.5], [-34, high * 0.62], [-12, high * 0.52], [14, high * 0.64], [40, high * 0.52], [60, high * 0.6]], [[-34, high * 0.62], [-42, high * 0.78]], [[14, high * 0.64], [20, high * 0.8]]], LAMPS.earth, 4); body.restore(); }
        // What grew on it while it slept.
        for (const [i, [x, k, s]] of ([[-0.74, 0.7, 0.5], [-0.44, 0.93, 0.66], [-0.1, 1, 0.8], [0.3, 0.97, 0.7], [0.66, 0.84, 0.54]] as const).entries()) at(body, [x * width, high * k + 8], x * (0.25 + up * 0.3) + shake * 0.03, () => { tree(body, [0, 0], s, 5 * i + (i % 2)); });
        for (const [x, k, seed] of [[-0.9, 0.34, 1], [0.44, 0.84, 2], [0.9, 0.42, 0]] as const) bush(body, [x * width, high * k], 0.9, seed);
        const head: Point = [lerp(-34, 4, up), lerp(-44, chest - 66, up) - breath * 0.6];
        at(body, head, lerp(-0.14, 0, up), () => { giantHead(body, lit, lit * (striking ? 1 : 0.7), sway); });
        for (const k of SIDES) {
          const q = raised(k);
          const from: Point = [k * width * 0.8, chest + 2];
          const rest: Point = [k * lerp(118, 148, up), lerp(2, -18, up)];
          const fist: Point = [lerp(rest[0], k * 108, q), lerp(rest[1], chest - 138, q) - breath * 0.2];
          const elbow: Point = [k * lerp(150, 174, up) + k * q * 10, lerp(-44, chest + 58, up) * (1 - q * 0.1) - q * 66];
          part(body, ribbon([from, elbow, fist], [64, 58, 42]), ARM, { drop: 5, size: 1.2, turn: 1.3 });
          at(body, [from[0], from[1] - 6], k * 0.2, () => { sprite(body, `hut-giant-shoulder-${k}`, [-56, -56, 56, 52], (s) => { rock(s, [[-40, 30], [-46, -8], [-26, -38], [10, -44], [40, -22], [44, 14], [22, 40], [-16, 42]], GREY, 1.1); moss(s, [[-32, -32], [-4, -44], [26, -34]], 10, 5 + k); }); }, lerp(0.7, 0.94, up));
          moss(body, [between(from, elbow, 0.8)], 10, k + 3);
          at(body, fist, 0, () => { sprite(body, `hut-giant-fist-${k}`, [-56, -54, 56, 44], (s) => {
            rock(s, [[-40, 18], [-44, -14], [-24, -40], [12, -42], [40, -20], [42, 16], [18, 30], [-18, 30]], GREY, 1.1);
            for (const [i, x] of [-30, -10, 10, 30].entries()) { const [lift, w] = nth([[0, 9], [6, 12], [5, 12], [-1, 9]] as const, i); rock(s, [[x - w * 0.6, 30 + lift], [x - w, 20], [x - w * 0.8, 4], [x + 1, -2 + lift * 0.3], [x + w * 0.9, 6], [x + w, 22], [x + w * 0.5, 31 + lift]], GREY, 0.6); }
            moss(s, [[-26, -38], [0, -43], [24, -32]], 8, 7 + k);
          }); if (lit > 0.3) cracks(body, [[[-26, -14], [-8, -4], [4, -16], [24, -6]]], LAMPS.earth, 3 * lit); });
        }
      });
      standard(body, now, -186, tribe, 100, 64);
    },
    over: (body, now) => {
      if (rise < 0.2) for (let i = 0; i < 3; i++) {
        // It snores.
        const [k] = now.cycle(0.5, i / 3); const [x, y, s] = [22 + k * 54, -96 - k * 104, 6 + k * 10]; const a = Math.min(1, (1 - k) * 2);
        const z = [[x - s, y - s], [x + s, y - s], [x - s, y + s], [x + s, y + s]] as Point[];
        stroke(body, z, css('#0c1a14', 0.8 * a), 9, false); stroke(body, z, css('#f4ffc8', a), 4.6, false);
      }
      if (rise > 0 && rise < 1) for (let i = 0; i < 16; i++) { const k = span(rise, luck(i) * 0.4, 0.6 + luck(i) * 0.4); if (k <= 0 || k >= 1) continue; const p: Point = [(luck(i * 3) - 0.5) * 280, -200 + k * 200]; if (i % 3 === 0) leaf(body, p, i + k * 6, 0.7, 1); else at(body, p, i + k * 8, () => { const r = 4 + luck(i) * 6; body.fillStyle = '#14110f'; body.fill(oval(0, 0, r + 1.5, r).path); body.fillStyle = '#8a7a5c'; body.fill(form([[-r, 0, true], [0, -r * 0.8, true], [r, 1, true], [0, r * 0.7, true]]).path); }); }
      if (striking) for (const k of SIDES) { const hit = span((phase + (k < 0 ? 0 : 0.5)) % 1, 0.68, 0.98); if (hit <= 0 || hit >= 1) continue; ripple(body, [k * 148, 12], 34 + hit * 50, '#d9f59a', 14 * (1 - hit), 1 - hit, 0.26); spray(body, [k * 148, 6], hit, 76, 14, TONES.earth, -2.9, -0.24, 9); }
      for (let i = 0; i < 9; i++) { const a = now.wave(0.5, i * 2); const [x, y] = [(luck(i * 7) - 0.5) * 300 + a * 8, -40 - luck(i * 3) * 190 + now.wave(0.5, i) * 6]; halo(body, x, y, 11, '#d8ff6a', 0.5 + a * 0.4); body.fillStyle = css('#fbffe0', 0.6 + a * 0.4); body.fill(oval(x, y, 2).path); }
    },
  }, phase, '#eaffc0', AREA);
}
export const sleepingGiant = (tribe: Tribe, what: 'idle' | 'wake' | 'awake'): Hut => (g, phase) => { giant(g, phase, what === 'idle' ? 0 : what === 'awake' ? 1 : lerp(0.02, 1, clamp(phase * 1.1)), what === 'awake', tribe); };

// ---------- Thunderhead ----------

/** From a small cloud to one that is ready, and `gone` while its storm crosses the valley. */
export const CLOUD_STAGES = ['idle', 'growing', 'dark', 'ready', 'gone'] as const;
export type CloudStage = (typeof CLOUD_STAGES)[number];
/** How large and how dark the cloud is, and how high it floats. */
const CLOUDS: Record<Exclude<CloudStage, 'gone'>, { size: number; dark: number; up: number }> = {
  idle: { size: 0.72, dark: 0, up: -152 }, growing: { size: 1.16, dark: 0.34, up: -176 }, dark: { size: 1.6, dark: 0.74, up: -202 }, ready: { size: 1.9, dark: 1, up: -218 },
};
const POSTS = [-112, -62, 66, 114] as const;
const PUFFS = ([[-50, 4, 24], [50, 6, 24], [-28, -18, 28], [26, -20, 30], [0, -32, 28], [-62, 12, 15], [64, 14, 15], [-20, 10, 26], [20, 10, 27], [0, 2, 30]] as const);
/** A heap of round clouds that gets darker as it grows, with strokes of light on its back. */
function storm(g: G, now: ReturnType<typeof nowAt>, size: number, dark: number): void {
  const tone = (pale: string, black: string) => css(mix(pale, black, dark));
  const puffs = PUFFS.map(([x, y, r], i) => [x * size + now.wave(0.5, i) * 2, y * size + now.wave(0.5, i * 2) * 2, r * size * (1 + now.wave(0.5, i * 1.7) * 0.025), i] as const);
  for (const [color, grow] of [['#070a1a', 3], [tone('#5f86a8', '#1a2146'), 0]] as const) { g.fillStyle = color; for (const [x, y, r] of puffs) g.fill(oval(x, y, r + grow, (r + grow) * 0.92).path); }
  for (const [x, y, r, i] of puffs) {
    g.fillStyle = tone('#8fbcd0', '#232b56'); g.fill(oval(x + r * 0.1, y - r * 0.14, r * 0.84, r * 0.74).path);
    for (let n = 0; n < 9; n++) { const d = r * (0.9 - (n % 4) * 0.15); const from = -2 + luck(i * 7 + n) * 1.2; const long = 0.7 + luck(i * 3 + n) * 0.8; brushed(g, [0, 0.33, 0.66, 1].map((q): Point => [x + Math.cos(from + q * long) * d, y + Math.sin(from + q * long) * d * 0.88]), n % 3 === 0 ? tone('#f8ffff', '#a8b8ea') : tone('#c8ecf0', '#5a6aa8'), (n % 3 === 0 ? 3 : 6) * Math.sqrt(size), 0.8); }
  }
}
export const thunderhead = (tribe: Tribe, stage: CloudStage): Hut => (g, phase) => {
  const held = stage === 'gone' ? null : CLOUDS[stage];
  const rope = { ...M.ROPE, base: '#b88850' };
  raise(g, {
    lamp: LAMPS.air, wide: 170,
    lights: (flicker) => [[0, -40, 150 * flicker, '#a8fff0', 0.7], ...(held === null ? [] : [[0, held.up, 150 * held.size, stage === 'ready' ? '#ffe0a0' : '#c8d8ff', 0.7] as const])],
    paint: (body, now) => {
      sprite(body, 'hut-well-back', [-170, -120, 170, 40], (s) => {
        for (const [i, [x, h, lean]] of ([[-60, 86, 8], [0, 74, -2], [62, 90, -8]] as const).entries()) { rock(s, [[x - 25, -12], [x - 27 + lean * 0.5, -h * 0.62], [x - 12 + lean, -h], [x + 16 + lean, -h * 0.94], [x + 27, -h * 0.5], [x + 26, -12]], M.STONE, 1); at(s, [x + lean * 0.5, -h * 0.58], 0, () => { brushed(s, Array.from({ length: 13 }, (_, n): Point => { const a = n * 0.72 + i; const r = 1.4 + n * 0.95; return [Math.cos(a) * r, Math.sin(a) * r]; }), ink('#5fe0d0'), 3.4, 0.5); }); moss(s, [[x - 14 + lean, -h + 2], [x + 8 + lean, -h]], 6, i); }
        part(s, oval(0, -4, 92, 28), M.STONE, { drop: 3, size: 1 });
        const well = oval(0, -6, 76, 20); s.fillStyle = blendOf(s, [0, -26, 0, 14], ['#050a14', '#0c2c3c', '#3fb0b4']); s.fill(well.path);
      });
      halo(body, 0, -10, 90, '#3fd0c4', 0.6);
      const top = held === null ? -78 : held.up + 22 * held.size;
      const turns = held === null ? 3 : 9;
      const list = Array.from({ length: turns }, (_, i) => { const [k] = now.cycle(0.5, i / turns); return { k, i }; }).sort((a, b) => a.k - b.k);
      for (const { k, i } of list) { const r = lerp(56, 18 + (held?.size ?? 0) * 18, k); const y = lerp(-8, top, k); const from = phase * TAU * 2 + i * 2.4; body.save(); body.globalAlpha *= Math.sin(k * Math.PI) ** 0.6 * (held === null ? 0.6 : 1); layered(body, Array.from({ length: 10 }, (_, n): Point => { const a = from + (n / 9) * 3.9; return [Math.cos(a) * r, y + Math.sin(a) * r * 0.28]; }), 11, TONES.air); body.restore(); }
      const float = held === null ? 0 : now.wave(0.5) * 4;
      const ties = (behind: boolean) => { for (const [i, x] of POSTS.entries()) {
        if ((Math.abs(x) < 100) !== behind) continue;
        const foot: Point = [x, behind ? -16 : 18]; const head: Point = [x * 1.1, foot[1] - 52];
        const knot: Point = held === null ? [x + Math.sign(x) * 20, foot[1] + 6] : [x * 0.52 * held.size, held.up + float + 12 * held.size];
        part(body, ribbon([[head[0], head[1] + 10], [(head[0] + knot[0]) / 2 + now.wave(0.5, i) * 2, (head[1] + knot[1]) / 2 + (held === null ? 14 : 12 / held.size)], knot], [6, 5.4, 5]), rope, { drop: 2, size: 0.3, grain: 1 });
        bone(body, [foot, between(foot, head, 0.5), [head[0] + Math.sign(x) * 3, head[1] - 6]], [18, 15, 5]);
        bound(body, [head[0] - 1, head[1] + 14], Math.PI / 2 - Math.sign(x) * 0.1, 10, 4, M.TIP);
      } };
      ties(true);
      if (held !== null) {
        const { size, dark, up } = held;
        if (stage === 'ready') halo(body, 0, up, 190, '#ffc24a', 0.55 + now.wave(1) * 0.1);
        at(body, [0, up + float], 0, () => {
          storm(body, now, size, dark);
          // It gets ready from the inside.
          if (dark > 0.5) { body.save(); body.globalCompositeOperation = 'source-atop'; for (const [x, k] of [[-44, 0], [4, 2], [46, 4]] as const) halo(body, x * size * 0.9, 14 * size, 42 * size, stage === 'ready' ? '#ffb43c' : '#8f9aff', 0.4 + 0.3 * now.wave(1, k)); body.restore(); }
        });
      }
      ties(false);
      sprite(body, 'hut-well-front', [-170, -40, 170, 50], (s) => { for (const [x, y, size, seed] of [[-96, 8, 2.1, 1], [-64, 20, 2, 2], [-26, 27, 2, 3], [14, 29, 2.1, 4], [52, 23, 1.9, 1], [90, 11, 2.2, 2]] as const) stone(s, [x, y], size, seed, seed % 2 === 0); turf(s, [[-112, 22], [-90, 29], [-66, 34]], 7, 4); turf(s, [[62, 35], [88, 30], [112, 22]], 7, 1); });
      standard(body, now, -158, tribe, 104, 64);
    },
    over: (body, now) => {
      if (held === null) return;
      const { size, up } = held;
      // Rain below it, and lightning once it has nearly enough.
      if (size > 1.1) for (let i = 0; i < 16; i++) { const [k, n] = now.cycle(1, luck(i)); const x = (luck(i * 3 + n) - 0.5) * 100 * size; const y = up + 28 * size + k * 70; brushed(body, [[x + 2, y - 9], [x, y], [x - 2, y + 9]], css('#c8f4ff', 0.9 * Math.sin(k * Math.PI)), 3, 0.7); }
      if (stage !== 'dark' && stage !== 'ready') return;
      const isReady = stage === 'ready';
      for (const offset of isReady ? [0, 0.33, 0.67] : [0]) {
        const [k, n] = now.cycle(isReady ? 1.5 : 1, offset); if (k > 0.45) continue;
        const which = (n * 2 + Math.round(offset * 3)) % 5; const x = (([-64, 52, -12, 78, -40] as const)[which] ?? 0) * (size / 1.9); const far = isReady ? 86 : 46; const to: Point = [x + (luck(which + n) - 0.5) * 50, up + 24 * size + far];
        halo(body, x, up + 16 * size, 60, '#ffc24a', 0.8 * (1 - k / 0.45)); fork(body, [[x, up + 10 * size], between([x, up + 10 * size], to, 0.5), to], which * 7 + n, isReady ? 3.2 : 2.2, 1 - (k / 0.45) ** 2);
      }
      if (isReady) for (const k of SIDES) { const [q, n] = now.cycle(1, k > 0 ? 0 : 0.5); if (q < 0.35) fork(body, mirrored(k, [[60 * size * 0.5, up - 20], [74 * size * 0.7, up - 8], [70 * size, up + 14]]), n * 9 + k, 2, 1 - q / 0.35); }
    },
  }, phase, '#d8fff6', AREA);
};
