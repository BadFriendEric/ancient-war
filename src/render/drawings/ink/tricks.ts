// The pieces of the units' tricks. Each has the name, the place and the size of the one in drawings/tricks.ts.
import type { Paint, Picture } from '../sparks';
import { TRICK_FRAMES } from '../tricks';
import { pillar } from './clashPowers';
import { dancerHead } from './emberDancer';
import { leaf } from './flora';
import { LAMPS, nowAt } from './home';
import { M, part } from './kit';
import { at, blendOf, brushed, css, curve, form, halo, inside, luck, nth, oval, plus, type Point, TAU } from './paint';
import { onStage } from './stage';
import { arc, type Tongue, TONES, tongues } from './tones';

/** Last Blaze: the dancer's skull, charred, in a fire that is larger than itself. */
const blazeSkull: Paint = (g) => {
  const now = nowAt(0.15);
  halo(g, 0, 8, 92, '#ff7a1c', 0.75);
  const middle: Point = [-6, 26];
  // The fire rises behind it.
  const list = [[-50, 92, 0.34], [-34, 124, 0.2], [-14, 142, 0.08], [8, 140, -0.05], [28, 118, -0.16], [46, 88, -0.3], [-62, 54, 0.6], [60, 50, -0.5]] as const;
  tongues(g, list.map(([x, long, lean], i): Tongue => ({ root: plus(middle, [x * 0.66, 30 - Math.abs(x) * 0.3]), turn: -Math.PI / 2 - lean, long, wide: 36, bend: lean * 1.2, sway: i * 1.9 })), TONES.fire);
  at(g, [-18, 52], -0.1, () => { onStage(g, (s) => { dancerHead(s, { ...now, joints: { neck: [0, 0], head: 0 }, lines: { crest: [[0, 0], [-42, -42]] } }, true, 3); }, [90, 140, 110, 30]); }, 0.78);
  for (let i = 0; i < 16; i++) { const [x, y] = [(luck(i * 3) - 0.5) * 130, 40 - luck(i * 7) * 128]; g.fillStyle = i % 2 === 0 ? '#ffd98a' : '#ff6a1c'; g.fill(oval(x, y, 1 + luck(i) * 1.8, 1.4 + luck(i) * 2.4).path); }
};

/** Fire that runs outwards along the ground. It lies flat, and is torn and never a closed circle. */
const blazeRing: Paint = (g) => {
  at(g, [0, 0], 0, () => {
    halo(g, 0, 0, 94, '#ff6a14', 0.35);
    const many = 22;
    const list = Array.from({ length: many }, (_, i): Tongue => {
      const a = (i / many) * TAU + luck(i) * 0.12; const r = 56 + luck(i * 3) * 8;
      return { root: [Math.cos(a) * r, Math.sin(a) * r], turn: a + 1.15, long: 40 + luck(i * 7) * 16, wide: 17 + luck(i * 5) * 5, bend: -0.75, sway: i };
    });
    tongues(g, list, TONES.fire);
  }, 1, 0.4);
};

/** Wind in the shape of a tall funnel, which comes round to where it began. Stands on 0,84. */
const twister = (t: number): Paint => (g) => {
  at(g, [0, 84], 0, () => {
    const tones = TONES.air;
    halo(g, 0, -80, 84, '#7df2e0', 0.35);
    const rounds = Array.from({ length: 22 }, (_, i) => {
      const k = (i + luck(i) * 0.7) / 22;
      const r = (7 + k * k * 34 + k * 20) * (0.9 + luck(i * 3) * 0.2);
      const middle: Point = [Math.sin(k * 4 + t * TAU) * 7 * k, -3 - k * 142];
      return { k, start: luck(i * 7) * TAU + t * TAU, line: (from: number, to: number) => arc(r, from, to, 0.26, 10).map((p) => plus(p, middle)) };
    });
    const half = (start: number, front: boolean, long: number): readonly [number, number] | null => {
      // Only the part of a gust that is on this side of the funnel.
      const from = ((start % TAU) + TAU) % TAU;
      const [low, high] = front ? [0, Math.PI] : [Math.PI, TAU];
      for (const shift of [0, -TAU]) { const [a, b] = [Math.max(low, from + shift), Math.min(high, from + shift + long)]; if (b - a > 0.35) return [a, b]; }
      return null;
    };
    for (const { k, line } of rounds.filter((one) => one.k < 0.84)) { brushed(g, line(Math.PI - 0.1, TAU + 0.1), css(tones[1], 0.8), 3 + k * 4.6, 0.8); brushed(g, line(-0.1, Math.PI + 0.1), css(tones[0], 0.5), 3 + k * 5, 0.8); }
    for (const front of [false, true]) for (const [i, tone] of tones.entries()) for (const [n, { k, line, start }] of rounds.entries()) {
      if (i === 4 && n % 2 === 0) continue;
      const one = half(start, front, 2.4 + luck(n) * 1.4);
      if (one !== null) brushed(g, line(...one), css(tone, front ? 0.95 : 0.6), (3 + k * 5) * nth([1.9, 1.4, 1, 0.55, 0.26], i), 0.9);
    }
    // Leaves and feathers that it has torn off.
    for (let i = 0; i < 10; i++) { const a = t * TAU + i * 2.1; const k = 0.15 + luck(i * 3) * 0.85; const r = 20 + k * 52; at(g, [Math.cos(a) * r, -k * 138 + Math.sin(a) * r * 0.26], a * 2, () => { g.fillStyle = nth(['#ea6430', '#8ba24a', '#dffcf4'], i % 3); g.fill(form([[-5, 0, true], [0, -2.6], [6, 0, true], [0, 2.6]]).path); }); }
  });
};

/** A shield of leaves and small stones, for whoever stands near a Living Wall. It bends forward. */
const guard: Paint = (g) => {
  halo(g, 6, 0, 40, LAMPS.earth.glow, 0.55);
  const bow = (x: number): Point[] => [[x - 21, -38], [x - 3, -24], [x + 4, 0], [x - 3, 24], [x - 21, 38]];
  for (const [color, w] of [['#141a12', 12], ['#3b5a22', 9], ['#8fc83a', 5], ['#fbffe2', 1.8]] as const) brushed(g, bow(13), css(color, 0.95), w, 0.6);
  const line = curve(bow(15), 4);
  for (let i = 1; i < 16; i += 2) { const k = i / 16; leaf(g, nth(line, Math.round(k * (line.length - 1))), -1.5 + k * 3 + (i % 4 === 1 ? 0.5 : -0.5), 0.66, i % 4 === 1 ? 1 : 0); }
  for (const [x, y, r] of [[7, -23, 6], [14, 1, 7.4], [6, 25, 5.6]] as const) { const s = form([[x - r, y + r * 0.4, true], [x - r * 0.5, y - r * 0.8, true], [x + r * 0.5, y - r, true], [x + r, y, true], [x + r * 0.4, y + r, true]]); g.lineWidth = 2.4; g.strokeStyle = '#0e1016'; g.stroke(s.path); part(g, s, M.STONE, { drop: 0, size: 0.35 }); }
};

/** A standing stone at the edge of a Living Wall. Stands on 0,22. */
const menhir: Paint = (g) => { at(g, [0, 22], 0, () => { onStage(g, (s) => { halo(s, 0, -40, 50, LAMPS.earth.glow, 0.25); pillar(s, 3); }, [34, 110, 34, 12]); }, 0.44, 0.44); };

/** A low wave that runs to the right and is about to break. Stands on 0,34. */
const breaker = (t: number): Paint => (g) => {
  const now = nowAt(t, 1);
  at(g, [0, 34], 0, () => {
    const w = (n: number, far = 2.4) => now.wave(1, n) * far;
    halo(g, 4, -34, 76, '#2f9dff', 0.4);
    const outer = curve([[-88, 5], [-66, -12 + w(0)], [-36, -38 + w(0.8)], [0, -62 + w(1.6)], [34, -64 + w(2.4)], [58, -48 + w(3)], [66, -28 + w(3.6)]], 6);
    const inner = curve([[62, 5], [40, 0], [24, -14], [19, -30], [28, -43], [44, -42], [64, -27 + w(3.6)]], 6);
    const body = form([...outer, ...[...inner].reverse()]);
    g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = '#061230'; g.stroke(body.path);
    g.fillStyle = blendOf(g, [0, -66, 0, 6], ['#7fdcff', '#2b8fe6', '#14489a', '#0c2c70']); g.fill(body.path);
    inside(g, body, () => {
      // Water that is drawn up through it, and its dark hollow.
      for (let i = 0; i < 24; i++) {
        const k = luck(i * 3); const row = outer.map(([x, y], n): Point => { const [a, b] = nth(inner, n); return [x + (a - x) * k, y + (b - y) * k]; });
        const from = Math.floor(((luck(i * 7) + t) % 1) * 34) - 6;
        const line = row.slice(Math.max(0, from), Math.max(0, from + 13));
        if (line.length > 3) brushed(g, line, css(nth(['#14489a', '#8fdcff', '#3f9cf0', '#f2fdff'], i % 4), 0.85), 2 + luck(i) * 3, 0.8);
      }
      brushed(g, inner.slice(6), css('#071c4c', 0.9), 9, 0.5);
    });
    brushed(g, outer.slice(4), '#d8f6ff', 2.6, 0.5);
    // Claws of foam along the crest, and spray that stays behind.
    const claws = Array.from({ length: 7 }, (_, i): Point[] => { const [x, y] = nth(outer, Math.floor(20 + i * 2.7)); const far = 11 + (i % 2) * 5 + w(i, 1.6); return [[x - 3, y + 2], [x + far * 0.8, y + far * 0.15], [x + far * 1.1, y + far * 0.9]]; });
    for (const [color, wide] of [['#14489a', 10], ['#8fcfff', 7], ['#f8feff', 4]] as const) for (const claw of claws) brushed(g, claw, color, wide, 0.6);
    const drops = Array.from({ length: 46 }, (_, i) => { const [x, y] = nth(outer, Math.round(8 + luck(i * 3) * 28)); return [x + (luck(i * 5) - 0.6) * 13 + w(i, 1.3), y + (luck(i * 7) - 0.62) * 12 + w(i * 2, 1.2), 1.3 + luck(i * 11) * 3] as const; });
    for (const [color, k, d] of [['#14489a', 1.45, 1.4], ['#8fcfff', 1, 0], ['#ffffff', 0.66, -0.7]] as const) { g.fillStyle = color; for (const [x, y, r] of drops) g.fill(oval(x - d * 0.4, y + d, r * k).path); }
    for (let i = 0; i < 9; i++) { const x = -80 + i * 17; g.fillStyle = css(i % 2 === 0 ? '#d8f6ff' : '#8fcfff', 0.9); g.fill(oval(x + w(i), 4 - luck(i) * 3, 7 + luck(i * 3) * 5, 2.4).path); }
  });
};

const film = (name: string, width: number, height: number, paint: (t: number) => Paint) => Array.from({ length: TRICK_FRAMES }, (_, i): Picture => ({ name: `${name}${i}`, width, height, paint: paint(i / TRICK_FRAMES) }));
export const TRICK_PIECES: readonly Picture[] = [
  { name: 'blaze-skull', width: 186, height: 230, paint: blazeSkull },
  { name: 'blaze-ring', width: 210, height: 96, paint: blazeRing },
  ...film('twister', 176, 206, twister),
  { name: 'guard', width: 70, height: 96, paint: guard },
  { name: 'menhir', width: 34, height: 64, paint: menhir },
  ...film('breaker', 196, 120, breaker),
];
