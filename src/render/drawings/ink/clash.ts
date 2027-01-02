// The clash in Moonlit ink: the champion up close, cut into parts that `effects/clash` puts together, the fire of its
// spirit, and the place where they meet. The parts are those of the champion on the road, only closer.
import type { PlayerId } from '../../../sim';
import type { Extent, Piece } from '../../bake';
import { angleOf, CROSSED, solve } from '../../effects/clash/champion';
import { type ClashDrawings, MOON } from '../clash';
import { type Limb, lerp } from '../draw';
import { belt, fist, flesh, foot, type Rows, strip, thicker } from './body';
import { antlers, browBlade, claws, CLOTHS, collarArt, greatSkull, guard, HIDE, jaw, mane, marks, plateArt, plume, staffArt, TIPS, toes, TOP, trunkArt, tufts } from './champion';
import { POWER_PIECES } from './clashPowers';
import { cracks, crystal, LAMPS, type Lamp, sign, TRIBE } from './home';
import { ink, light, M, part, turnedAway } from './kit';
import { at, blendOf, bristles, brushed, css, curve, form, type G, halo, inside, luck, mix, muscle, nth, oval, type Point, ribbon, shine, stroke, TAU } from './paint';
import { onStage } from './stage';
import { bush, ribs, stone, tree } from './wild';

/** The parts are drawn as they lie in the lock, so that their light is right for most of the time. */
const REST = solve(CROSSED);
const THICK = 1.3;
const minus = ([ax, ay]: Point, [bx, by]: Point): Point => [ax - bx, ay - by];
const box = (left: number, up: number, right: number, down: number): Extent => ({ left, up, right, down });
function around(points: readonly Point[], pad: number): Extent {
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
  return { left: pad - Math.min(...xs), right: pad + Math.max(...xs), up: pad - Math.min(...ys), down: pad + Math.max(...ys) };
}

// ---------- Spirit fire: smooth for you, and jagged for the enemy ----------

/** One tongue of fire along x, 100 long, which bends down. Hot at its root, and thin and dark where it ends. */
function tongue(g: G, lamp: Lamp, player: PlayerId, seed: number): void {
  const layers = [[lamp.deep, lamp.deep, 1.25, 1, 0.8, 14], [lamp.glow, lamp.deep, 0.95, 0.94, 1, 8], [lamp.hot, lamp.glow, 0.62, 0.84, 1, 0], [lamp.core, lamp.hot, 0.3, 0.68, 1, 0]] as const;
  const jagged = player === 1;
  // A large lick, and smaller ones that leave it on either side.
  const licks = [[4, 62, -24, 11], [0, 70, 21, 11], [10, 84, -10, 14], [0, 100, 3, 19]] as const;
  g.shadowColor = lamp.glow;
  for (const [near, end, wide, long, alpha, blur] of layers) {
    const fade = g.createLinearGradient(0, 0, 100, 0);
    for (const [k, color, strong] of [[0, near, 1], [0.5, near, 1], [0.85, end, 0.95], [1, end, 0.35]] as const) fade.addColorStop(k, css(color, alpha * strong));
    g.fillStyle = fade; g.shadowBlur = blur;
    for (const [n, [from, far, side, w]] of licks.entries()) {
      const count = jagged ? 7 : 8;
      const line = Array.from({ length: count }, (_, i): Point => {
        const q = i / (count - 1);
        const sway = jagged ? (i % 2 === 0 ? -1 : 1) * 4.6 * Math.min(1, q * 4) * (1.15 - q) : Math.sin(q * 6.5 + seed * 2 + n) * 5.5 * q;
        return [lerp(from, from + (far - from) * long, q), side * q ** 0.8 + 13 * q * q + sway];
      });
      g.fill(ribbon(line, line.map((_, i) => { const q = i / (count - 1); return w * wide * (jagged ? 1.1 - q : Math.sin(Math.PI * (0.34 + 0.66 * q)) ** 0.9) + 0.25; }), jagged ? 1 : 6).path);
    }
  }
  g.shadowBlur = 0;
}

/** A second crown, far larger than the antlers, which is only light. Its root is at 0,0. */
const BEAMS: readonly (readonly [readonly Point[], number])[] = [
  [[[5, 4], [38, -26], [62, -50], [56, -88], [82, -132]], 1.1], [[[54, -44], [86, -56], [112, -98]], 0.75],
  [[[57, -82], [84, -94], [96, -128]], 0.72], [[[22, -12], [60, -18], [88, -38]], 0.75],
];
function crown(g: G, lamp: Lamp, player: PlayerId): void {
  for (const [color, width, alpha, blur] of [[lamp.glow, 22, 0.35, 20], [lamp.glow, 13, 0.9, 10], [lamp.hot, 7.5, 1, 0], [lamp.core, 3.4, 1, 0]] as const) {
    g.shadowColor = lamp.glow; g.shadowBlur = blur; g.fillStyle = css(color, alpha);
    for (const side of [-1, 1]) for (const [beam, thick] of BEAMS) {
      const line = player === 0 ? beam : curve(beam, 3).map(([x, y], i): Point => [x + (i % 2 === 0 ? -4 : 4), y + (i % 2 === 0 ? 2.5 : -2.5)]);
      const widths = line.map((_, i) => width * thick * (1 - 0.9 * (i / (line.length - 1))));
      g.fill(ribbon(line.map(([x, y]): Point => [side * x, y]), widths, player === 0 ? 8 : 1).path);
    }
  }
  g.shadowBlur = 0;
}

/** The eye in its socket, around 0,0. The brow comes over it. */
function eye(g: G, lamp: Lamp): void {
  halo(g, 0, 0, 30, lamp.glow, 0.95);
  for (const [k, color, far] of [[1.2, lamp.glow, 12], [0.86, lamp.hot, 6], [0.46, lamp.core, 0]] as const) shine(g, form([[-13 * k, -1 - 6 * k, true], [15 * k, 2 * k, true], [6 * k, 8 * k, true], [-9 * k, 6 * k, true]]), color, lamp.glow, far);
  // Its slit is not quite white, so that it looks at you.
  g.fillStyle = css(lamp.glow, 0.85); g.fill(form([[2, -2, true], [3.6, 0.6], [2.2, 3.6, true], [0.8, 1]]).path);
}

// ---------- Limbs ----------

const UPPER: Rows = [[-0.18, 9, 10], [0.12, 12, 11], [0.5, 10.5, 10], [0.9, 8.4, 9], [1.16, 5, 5.4]];
const FORE: Rows = [[-0.14, 6, 7], [0.2, 10, 9.4], [0.6, 8.4, 8], [1.02, 6.6, 6.6]];
const THIGH: Rows = [[-0.14, 11, 13], [0.25, 14, 13.4], [0.62, 12, 12], [0.95, 9.6, 10], [1.16, 5.6, 6.4]];
const SHIN: Rows = [[-0.12, 7, 9], [0.24, 12, 8.6], [0.5, 10, 7.6], [0.84, 6.8, 6.8], [1.06, 6.6, 7]];
/** Short fur that lies along a limb. */
function pelt(g: G, rows: Rows, end: Point, far: boolean): void {
  const turn = Math.atan2(end[1], end[0]); const long = Math.hypot(...end);
  const m = turnedAway(HIDE, far);
  part(g, muscle([0, 0], end, thicker(rows, THICK)), m, { drop: 0, size: 1, turn: 1.4, grain: 1, paint: () => { at(g, [0, 0], turn, () => {
    for (let i = 0; i < 34; i++) { const [x, y] = [luck(i * 3) * long * 1.1 - 4, (luck(i * 5 + 1) - 0.5) * 30]; brushed(g, [[x, y], [x + 7, y + 0.6], [x + 13, y + 2.4]], ink(mix(HIDE.low, HIDE.hi, luck(i * 7) * (far ? 0.3 : 0.75)), 0.85), 2.8, 0.7); }
  }); } });
}

const limbsOf = (player: PlayerId, side: 'near' | 'far', arm: Limb, leg: Limb): readonly (readonly [string, Extent, (g: G) => void])[] => {
  const far = side === 'far';
  const { lamp } = TRIBE[player];
  const [upper, fore, over, under] = [minus(arm.joint, arm.from), minus(arm.end, arm.joint), minus(leg.joint, leg.from), minus(leg.end, leg.joint)];
  const along = (end: Point, lines: readonly (readonly Point[])[]) => lines.map((line) => line.map(([k, off]): Point => { const long = Math.hypot(...end); return [end[0] * k - (end[1] / long) * off, end[1] * k + (end[0] / long) * off]; }));
  return [
    [`${side}-upper`, around([[0, 0], upper], 24), (g) => { pelt(g, UPPER, upper, far); tufts(g, [upper[0] * 0.5, upper[1] * 0.5], upper, far, 1); }],
    [`${side}-fore`, around([[0, 0], fore], 26), (g) => { pelt(g, FORE, fore, far); at(g, [0, 0], angleOf([0, 0], fore), () => { guard(far, player)(g); }, 1, THICK); tufts(g, [0, 0], fore, far, 1); }],
    [`${side}-thigh`, around([[0, 0], over], 28), (g) => { pelt(g, THIGH, over, far); }],
    [`${side}-shin`, around([[0, 0], under], 26), (g) => {
      pelt(g, SHIN, under, far);
      for (const [i, k] of [0.5, 0.66, 0.82].entries()) at(g, [under[0] * k, under[1] * k], angleOf([0, 0], under), () => { part(g, ribbon([[-1.4, -11 + i], [1, 0], [-1, 10.6 - i]], [6.4, 7, 6.4]), turnedAway(nth(CLOTHS, i), far), { drop: 2, size: 0.3, grain: 0.3 }); });
      tufts(g, [0, 0], under, far, 1);
    }],
    [`${side}-upper-light`, around([[0, 0], upper], 15), (g) => { cracks(g, along(upper, [[[0.12, -5], [0.34, 4], [0.52, -3], [0.86, 3]]]), lamp, 1.8); }],
    [`${side}-thigh-light`, around([[0, 0], over], 15), (g) => { cracks(g, along(over, [[[0.28, -3], [0.46, 6], [0.66, -2], [0.92, 4]]]), lamp, 1.8); }],
  ];
};

// ---------- Cloth ----------

/** A leaf of the cape along x. Three of them, one over the other, make a strip that bends. */
function leaf(g: G, i: number): void {
  const m = nth(CLOTHS, i);
  plume(g, [[-6, 0], [8, 0], [24, 1], [40, 1], [56, 2], [72, 2], [96, 4]], m, 30);
}
/** The belt, a sash with the sign of the tribe, and the collar of fur on which the head stands. */
function mantle(g: G, player: PlayerId): void {
  const { cloth, mark } = TRIBE[player];
  strip(g, [[2, 2], [2, 14], [1, 27], [1, 40], [0, 53], [0, 66]], cloth, 25, [[1.6, mark], [2.5, cloth.deep as string], [3.3, mark]]);
  at(g, [0, 0], 0, () => { belt(g, [[-7, M.LEATHER], [-1, M.ROPE], [5, M.LEATHER]]); }, 1.95, 1.6);
  sign(g, [14, 4], 11, player);
  at(g, [2, -82], 0, () => { collarArt(g); }, 0.95);
}

// ---------- All parts of a champion ----------

const SHARP = 1.7;
const HEAD_SHARP = 2.1;
const EYES_SHARP = 6;
/** What of the head shows in the strips of the first second. */
const STRIP = box(76, 57, 98, -22);
/** How large its staff is here. */
const SHORT = 0.74;
const PIVOT: Point = [-4, -13];
const RIMS = ['rgba(150,214,255,0.9)', 'rgba(255,150,120,0.9)'] as const;
const still = () => 0;

function championParts(player: PlayerId): Piece[] {
  const { lamp } = TRIBE[player];
  /** The moon hangs between them, so it lights their faces. */
  const lit = (paint: () => void): void => { light.color = '#ffc08a'; flesh.m = HIDE; paint(); flesh.m = M.SKIN; };
  const solid = (name: string, extent: Extent, paint: (g: G) => void, scale = SHARP): Piece => ({ name, extent, scale, paint: (g) => {
    lit(() => { onStage(g, paint, [extent.left, extent.up, extent.right, extent.down], undefined, RIMS[player]); });
  } });
  const glow = (name: string, extent: Extent, paint: (g: G) => void, scale = SHARP): Piece => ({ name, extent, scale, paint: (g) => { g.lineJoin = g.lineCap = 'round'; paint(g); } });
  const limbs = [...limbsOf(player, 'near', REST.nearArm, REST.nearLeg), ...limbsOf(player, 'far', REST.farArm, REST.farLeg)];
  const skull = (g: G) => { greatSkull(g, () => { marks(g, player); }); };
  const build = { leg: 84, foot: 25, ankle: 8, torso: 78, shoulders: 78, hips: 44, arm: 90, neck: 20, head: 1.26, thick: 1.2 };
  return [
    ...limbs.map(([name, extent, paint]) => (name.endsWith('light') ? glow : solid)(name, extent, paint)),
    solid('near-hand', box(20, 20, 20, 20), (g) => { fist(g, { at: [0, 0], turn: 0 }, false, 1.35); }),
    solid('far-hand', box(20, 20, 20, 20), (g) => { fist(g, { at: [0, 0], turn: 0 }, true, 1.35); }),
    solid('far-claw', box(24, 28, 50, 32), (g) => { claws(g, { at: [0, 0], turn: 0 }, true, 0.9); }),
    solid('near-shoulder', box(48, 42, 48, 52), (g) => { at(g, [-4, 8], -0.1, () => { plateArt(g, player, false); }, 1.2); }),
    solid('far-shoulder', box(20, 20, 20, 20), (g) => { part(g, oval(0, 2, 13, 14), turnedAway(HIDE, true), { drop: 0, size: 0.8, grain: 1 }); }),
    solid('foot', box(20, 16, 46, 14), (g) => { const l = { from: [0, -40], joint: [0, -20], end: [0, 0], roll: 0 } as const; foot(g, l, build, false); toes(g, l, false); }),
    solid('body', box(56, 108, 62, 30), (g) => { trunkArt(g, player); }),
    ...CLOTHS.map((m, i) => solid(`strip${i}`, box(20, 10, 20, 72), (g) => { plume(g, [[0, -2], [0, 10], [0.5, 22], [0, 34], [-0.5, 46], [0, 58], [0, 64]], m, 19); })),
    ...CLOTHS.map((_, i) => solid(`cape${i}`, box(16, 24, 102, 28), (g) => { leaf(g, i); })),
    solid('mantle', box(74, 132, 74, 84), (g) => { mantle(g, player); }),
    solid('staff', box(94, 46, 144, 46), (g) => { at(g, [0, 0], 0, () => { staffArt(g); }, SHORT); }),
    solid('antlers', box(92, 158, 100, -40), antlers, HEAD_SHARP),
    glow('antlers-light', box(92, 158, 100, -40), (g) => {
      for (const side of [1, -1]) cracks(g, [[[12, -60], [38, -84], [33, -116], [45, -134]], [[40, -88], [60, -95], [72, -112]], [[34, -110], [23, -125]]].map((line) => curve(line.map(([x = 0, y = 0]): Point => [4 + side * x, y]), 6)), lamp, 2.4);
    }, HEAD_SHARP),
    ...[0, 1, 2].map((layer) => solid(`mane${layer}`, box(110, 124, 40, 74), (g) => { mane(g, [0, 0], still, [layer]); }, 1.8)),
    glow('throat', box(14, 36, 66, 36), (g) => {
      const mouth = form([[-4, -28], [22, -28], [56, -18], [58, 14], [32, 28], [2, 0]]);
      g.fillStyle = css(mix(lamp.deep, '#0a0414', 0.45)); g.fill(mouth.path);
      inside(g, mouth, () => { halo(g, 20, 2, 40, lamp.glow, 1); halo(g, 16, 2, 24, lamp.hot, 1); halo(g, 12, 2, 13, lamp.core, 0.9); });
    }, HEAD_SHARP),
    solid('jaw', box(18, 32, 84, 34), jaw, HEAD_SHARP),
    solid('skull', box(34, 88, 94, 24), skull, HEAD_SHARP),
    { ...glow('brow', box(22, 74, 66, -26), still, HEAD_SHARP), paint: (g) => { lit(() => { browBlade(g); }); } },
    glow('eye', box(32, 32, 32, 32), (g) => { eye(g, lamp); }, 2.6),
    ...[0, 1].map((seed) => glow(`tongue${seed}`, box(22, 42, 112, 62), (g) => { tongue(g, lamp, player, seed + 1); }, 1.5)),
    glow('crown', box(126, 150, 126, 24), (g) => { crown(g, lamp, player); }, 1.5),
    // The same head for the strips, where only the eyes fit. Everything ends at the edge of its strip.
    { name: 'close', extent: STRIP, scale: EYES_SHARP, paint: (g) => { lit(() => { onStage(g, (b) => { mane(b, [0, 0], still, [2]); skull(b); }, [76, 57, 98, -22], undefined, RIMS[player]); }); } },
    { name: 'close-brow', extent: box(22, 57, 66, -22), scale: EYES_SHARP, paint: (g) => { lit(() => { browBlade(g, false); }); } },
    glow('close-eye', box(20, 57, 72, -22), (g) => { at(g, [23, -38], 0, () => { eye(g, lamp); }); }, EYES_SHARP),
    ...[0, 1, 2, 3].map((n) => glow(`close-fire${n}`, STRIP, (g) => { for (let i = 0; i < 12; i++) { const a = 2 + i * 0.24; at(g, [-6 + Math.cos(a) * 22, -34 + Math.sin(a) * 22], a + (luck(i + n * 20) - 0.5) * 0.24, () => { tongue(g, lamp, player, i + n * 7); }, 0.95 + luck(i * 3 + n * 11) * 0.5, a > 3.9 ? -1.2 : 1.2); } }, 3)),
  ];
}

// ---------- The four elements ----------

/** Its own shape for each element, so that nobody has to rely on colour. */
function element(g: G, name: keyof typeof LAMPS): void {
  const lamp = LAMPS[name];
  halo(g, 0, 0, 27, lamp.glow, 0.9);
  if (name === 'fire') {
    for (const [k, color] of [[1, lamp.deep], [0.88, lamp.glow], [0.62, lamp.hot], [0.36, lamp.core]] as const) { g.fillStyle = color; g.fill(form([[0, 11], [-10 * k, 11 - 9 * k], [-8 * k, 11 - 20 * k], [-3 * k, 11 - 15 * k, true], [1 * k, 11 - 33 * k, true], [6 * k, 11 - 18 * k], [10 * k, 11 - 22 * k, true], [10 * k, 11 - 8 * k]]).path); }
  } else if (name === 'water') {
    for (const [k, color] of [[1, lamp.deep], [0.86, lamp.glow], [0.5, lamp.hot]] as const) { g.fillStyle = color; g.fill(form([[0, -19 * k, true], [10.5 * k, 1], [0, 11 * k], [-10.5 * k, 1]]).path); }
    brushed(g, [[-5, 2], [-5, -3], [-1.6, -9]], lamp.core, 3.4, 0.6);
  } else if (name === 'earth') for (const [x, a, h] of [[-5, -0.5, 18], [5, 0.5, 18], [0, 0, 27]] as const) at(g, [x, 11], a, () => { crystal(g, [0, 0], h, lamp, 0); });
  else for (const [color, w] of [[lamp.deep, 8.5], [lamp.glow, 6.4], [lamp.hot, 4], [lamp.core, 1.8]] as const) brushed(g, Array.from({ length: 20 }, (_, i): Point => [Math.cos(i * 0.5) * (1 + i * 0.66), Math.sin(i * 0.5) * (1 + i * 0.66)]), color, w, 0.5);
}

const LIGHT: Piece = { name: 'glow', extent: box(64, 64, 64, 64), scale: 1, paint: (g) => { halo(g, 0, 0, 64, '#ffffff', 0.7); halo(g, 0, 0, 64, '#ffffff', 0.5); halo(g, 0, 0, 46, '#ffffff', 0.4); } };

// ---------- The place: a beach under a red moon ----------

const [WIDTH, MIDDLE, SPARE] = [1280, 640, 40];
/** Where the sea ends, and where the beach begins. */
const [HORIZON, SHORE] = [346, 392];
const wide = (up: number, down: number) => box(SPARE, up, WIDTH + SPARE, down);

function sky(g: G): void {
  g.fillStyle = blendOf(g, [0, -200, 0, 400], ['#050617', '#0b1036', '#1c1b55', '#4a2560', '#a8434c']); g.fillRect(-SPARE, -200, WIDTH + SPARE * 2, 800);
  // Your side is blue, and the enemy's red, already in the sky.
  g.save(); g.globalCompositeOperation = 'soft-light';
  const sides = g.createLinearGradient(0, 0, WIDTH, 0);
  for (const [k, c] of [[0, css('#3a6ad8', 0.5)], [0.5, css('#7a4aa0', 0)], [1, css('#ff3a3a', 0.6)]] as const) sides.addColorStop(k, c);
  g.fillStyle = sides; g.fillRect(-SPARE, -200, WIDTH + SPARE * 2, 800); g.restore();
  for (let i = 0; i < 260; i++) {
    const [x, y, r] = [luck(i * 3) * (WIDTH + 80) - 40, luck(i * 5) * 560 - 180, 0.6 + luck(i + 7) ** 4 * 2.6];
    if (Math.hypot(x - MOON.x, y - MOON.y) < MOON.r + 20) continue;
    g.fillStyle = css(nth(['#ffffff', '#cfe0ff', '#ffe2c4'], i % 3), 0.35 + luck(i) * 0.6); g.fill(oval(x, y, r).path);
    if (r > 2) halo(g, x, y, r * 6, '#cfe0ff', 0.35);
  }
  // Torn clouds that are lit from below.
  for (let i = 0; i < 34; i++) {
    const [x, y, long] = [luck(i * 9 + 1) * WIDTH, 40 + luck(i * 11) ** 0.6 * 290, 90 + luck(i * 13) * 210];
    const thick = 7 + luck(i * 7) * 16;
    brushed(g, [[x - long, y + 5], [x - long * 0.3, y - 3], [x + long * 0.4, y + 2], [x + long, y - 4]], css(mix('#141440', '#38204e', luck(i)), 0.62), thick, 0.9);
    brushed(g, [[x - long * 0.8, y + 5 + thick * 0.34], [x, y + 1 + thick * 0.3], [x + long * 0.8, y + thick * 0.3]], css(mix('#ff7a54', '#b04a80', Math.abs(x - MIDDLE) / MIDDLE), 0.34), 3 + luck(i) * 3, 0.9);
  }
}

function moon(g: G): void {
  const { r } = MOON;
  const disc = oval(0, 0, r);
  const glow = g.createRadialGradient(50, -70, 20, 0, 0, r);
  for (const [k, color] of [[0, '#ffc07a'], [0.45, '#f0743c'], [0.8, '#c8402c'], [1, '#8f2430']] as const) glow.addColorStop(k, color);
  g.fillStyle = glow; g.fill(disc.path);
  inside(g, disc, () => {
    // Seas of old lava, with soft edges made of strokes.
    for (const [x, y, w] of [[-96, -66, 66], [-40, -104, 40], [-120, 22, 44], [72, -116, 34], [118, 34, 56], [-44, 84, 52], [64, 118, 40], [26, -24, 24]] as const) {
      for (let i = 0; i < 46; i++) { const [a, d] = [luck(i * 3 + w) * TAU, Math.sqrt(luck(i * 5 + w)) * w]; const [cx, cy] = [x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8]; brushed(g, [[cx - 17, cy + 5], [cx, cy], [cx + 16, cy - 6]], css(i % 4 === 0 ? '#e8663a' : '#8c2a30', 0.3), 11 + luck(i) * 9, 0.8); }
    }
    for (const [x, y, w] of [[-58, -28, 17], [92, -52, 22], [30, 58, 19], [-104, 110, 15], [150, -36, 11], [-8, -152, 14], [-160, -40, 10], [110, 104, 12], [-12, 20, 9], [44, -84, 9]] as const) {
      g.fillStyle = css('#7c1f2c', 0.75); g.fill(oval(x, y, w, w * 0.9).path);
      g.fillStyle = css('#f58a4c', 0.85); g.fill(oval(x - w * 0.16, y + w * 0.18, w * 0.84, w * 0.72).path);
      stroke(g, curve([[x - w * 0.9, y + w * 0.35], [x - w * 0.3, y + w * 0.86], [x + w * 0.6, y + w * 0.68]], 6), css('#ffd29a', 0.8), 2);
      for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + x; brushed(g, [[x + Math.cos(a) * w * 1.1, y + Math.sin(a) * w], [x + Math.cos(a) * w * (1.7 + luck(i) * 1.4), y + Math.sin(a) * w * (1.5 + luck(i) * 1.2)]], css('#ffb878', 0.28), 2.6, 0.8); }
    }
    bristles(g, disc.box, [0, 0], -0.5, 0.55);
    stroke(g, Array.from({ length: 30 }, (_, i): Point => { const a = -2.5 + i * 0.09; return [Math.cos(a) * (r - 4), Math.sin(a) * (r - 4)]; }), css('#ffe0a8', 0.9), 5);
  });
}

/** The sea, islands on the horizon, and what stands on both sides of the beach. */
function shore(g: G): void {
  const islands = (high: number, color: string, seed: number, gap: number) => {
    const tops = Array.from({ length: 42 }, (_, i): Point => { const x = i * 34 - 60; const open = Math.min(1, Math.max(0, (Math.abs(x - MIDDLE) - gap) / 190)); return [x, HORIZON + 3 - high * open * (0.35 + 0.65 * luck(Math.floor(i / 2) + seed)) * (0.7 + 0.3 * luck(i * 3 + seed))]; });
    g.fillStyle = color; g.fill(form([...tops, [WIDTH + 90, HORIZON + 5, true], [-90, HORIZON + 5, true]]).path);
  };
  // A mountain that burns, far behind the enemy, and one that sleeps behind you.
  for (const [x, w, h, color] of [[196, 250, 96, '#1d2a66'], [1096, 270, 118, '#4c1d48']] as const) { g.fillStyle = color; g.fill(form([[x - w, HORIZON + 4, true], [x - w * 0.42, HORIZON - h * 0.42], [x - w * 0.1, HORIZON - h, true], [x + w * 0.08, HORIZON - h * 0.97, true], [x + w * 0.44, HORIZON - h * 0.4], [x + w, HORIZON + 4, true]]).path); }
  halo(g, 1094, HORIZON - 120, 74, '#ff5a2c', 0.85); brushed(g, [[1076, HORIZON - 116], [1094, HORIZON - 113], [1112, HORIZON - 115]], '#ffc27a', 5, 0.5); brushed(g, [[1092, HORIZON - 114], [1100, HORIZON - 86], [1090, HORIZON - 60], [1104, HORIZON - 34]], '#ff6a34', 4, 0.4);
  islands(40, '#1a1b4c', 21, 150); islands(24, '#0e1034', 5, 230);
  g.fillStyle = blendOf(g, [0, HORIZON, 0, SHORE + 20], ['#7c3354', '#2c2460', '#101a4c']); g.fillRect(-SPARE, HORIZON, WIDTH + 2 * SPARE, 160);
  // A road of red light to the moon.
  for (let i = 0; i < 520; i++) {
    const near = i < 330;
    const k = luck(i * 3); const y = HORIZON + 2 + k * (SHORE - HORIZON + 8);
    const x = near ? MIDDLE + (luck(i * 7) + luck(i * 5) - 1) * (150 + k * 90) : luck(i * 7) * (WIDTH + 80) - 40;
    const long = (6 + luck(i) * 17) * (0.5 + k * 0.8);
    brushed(g, [[x - long, y], [x, y - 0.7], [x + long, y]], css(near ? nth(['#ffd9a0', '#ff8a50', '#ffb070'], i % 3) : x < MIDDLE ? '#4f86d8' : '#b04a6a', near ? 0.85 : 0.5), 1.1 + k * 1.5, 0.8);
  }
  for (const [off, a] of [[0, 0.9], [-9, 0.45]] as const) for (let i = 0; i < 34; i++) { const x = i * 42 - 50; brushed(g, [[x, SHORE + off + luck(i) * 4], [x + 24, SHORE + off - 3 + luck(i + 9) * 4], [x + 50, SHORE + off + luck(i + 1) * 4]], css(Math.abs(x - MIDDLE) < 260 ? '#ffd8b4' : '#b9cdf6', a * (0.4 + luck(i * 3) * 0.6)), 2.6, 0.6); }
  // The bones of giants, and palms.
  for (const [x, s] of [[150, 1], [1130, -1]] as const) at(g, [x, SHORE + 14], 0, () => { ribs(g, [0, 0], 1.75); }, s, 1);
  for (const [x, size, seed] of [[18, 1.55, 1], [66, 1.2, 2], [258, 1, 3], [1262, 1.5, 4], [1208, 1.15, 7], [1026, 0.95, 8]] as const) tree(g, [x, SHORE + 12], size, seed);
  for (const [x, size, seed] of [[104, 1.5, 1], [300, 1.1, 2], [1180, 1.5, 3], [986, 1.1, 5]] as const) bush(g, [x, SHORE + 16], size, seed);
}

function beach(g: G): void {
  const edge = Array.from({ length: 36 }, (_, i): Point => [i * 40 - 60, SHORE + (luck(i * 3) - 0.5) * 5 + 2]);
  const sand = form([...edge, [WIDTH + 90, 800, true], [-90, 800, true]]);
  g.fillStyle = blendOf(g, [0, SHORE, 0, 720], ['#5d456f', '#3c2f60', '#211c46', '#100f2c']); g.fill(sand.path);
  inside(g, sand, () => {
    halo(g, MIDDLE, SHORE - 10, 420, '#ff8a5a', 0.5);
    // Ripples in the sand, lit by the moon on the side that looks at it.
    for (let i = 0; i < 620; i++) {
      const k = luck(i * 11) ** 1.2; const y = SHORE + 6 + k * 320;
      const x = luck(i * 7) * (WIDTH + 120) - 60; const long = (16 + luck(i) * 34) * (0.55 + k);
      const red = Math.max(0, 1 - Math.hypot(x - MIDDLE, (y - SHORE) * 2) / 620);
      brushed(g, [[x - long, y + 3], [x - long * 0.2, y], [x + long * 0.4, y + 1.5], [x + long, y - 1]], css(i % 2 === 0 ? '#0b0a26' : mix('#5a5a9c', '#ffa070', red), (i % 2 === 0 ? 0.35 : 0.3) * (1 - k * 0.45)), 2.5 + k * 4.5, 0.8);
    }
    bristles(g, [-SPARE, SHORE, WIDTH + SPARE, 760], [0, 0], -0.9, 0.5);
  });
  for (let i = 0; i < 26; i++) { const x = luck(i * 17) * WIDTH; const y = SHORE + 22 + luck(i * 19) * 260; if (Math.abs(x - MIDDLE) > 330 || y > 480) stone(g, [x, y], 0.6 + luck(i) * 0.7 + (y - SHORE) / 300, i); }
  // Shells and small bones, the last light things in the dark.
  for (let i = 0; i < 60; i++) { const [x, y] = [luck(i * 23) * WIDTH, SHORE + 14 + luck(i * 29) * 290]; g.fillStyle = css('#05040f', 0.6); g.fill(oval(x + 1, y + 1.4, 3, 1.5).path); g.fillStyle = css('#d8c8d4', 0.7); g.fill(oval(x, y, 2.4, 1.3, luck(i) * 3).path); }
}

export const INK_CLASH: ClashDrawings = {
  champion: championParts,
  lights: [...(['fire', 'air', 'earth', 'water'] as const).map((name): Piece => ({ name, extent: box(28, 32, 28, 28), scale: 2.5, paint: (g) => { element(g, name); } })), LIGHT, ...POWER_PIECES],
  place: [
    { name: 'sky', extent: wide(160, 520), scale: 0.75, paint: sky },
    { name: 'hills', extent: wide(-196, 470), scale: 1, paint: shore },
    { name: 'floor', extent: wide(-384, 760), scale: 0.85, paint: beach },
    { name: 'moon', extent: box(MOON.r + 2, MOON.r + 2, MOON.r + 2, MOON.r + 2), scale: 1.25, paint: moon },
  ],
  jaw: PIVOT,
  orbit: (TOP + 16) * SHORT,
  antlers: { x: 0, y: 0, scale: 1 },
  tips: (['earth', 'water', 'air', 'fire'] as const).map((name, i) => { const [x, y] = nth(TIPS, i); return [name, x, y - 9]; }),
  isPainted: true,
};
