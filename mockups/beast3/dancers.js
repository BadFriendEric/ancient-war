// The Ember Dancer at level 1, three times: a hound with two torches, a great cat with a staff that burns at both ends,
// and a flying fox with two hot sickles. Each can be painted with either kit.
import { clamp, ease, turned } from './rig.js';
import { blinkOf, chestAt, fistForms, footForm, headAt, hipAt, lagOf } from './body.js';
import { at, between, blendOf, brushed, cast, css, curve, form, halo, luck, mix, muscle, oval, ribbon, shine, sprite, stroke } from './paint.js';
import { burst, embers, flame, smear } from './fire.js';
import { furry, KITS, lashing, M } from './kits.js';
import { MOVES, sinceBlow } from './dancerRig.js';

const DOWN = Math.PI / 2;
const angle = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
const limbAt = (l) => angle(l.joint, l.end);

// ---------- What they share ----------

function foot(K, g, l, b, far, m = M.SKIN) {
  const { shape, put, tip } = footForm(l, b, { thick: 0.95, toe: 1.08 });
  K.part(g, shape, K.tone(m, far), { drop: 2, size: 0.6 });
  const f = b.foot;
  for (const x of [0.86, 1]) brushed(g, [tip([f * x, 4.5]), tip([f * (x + 0.03), 8])], K.c(M.SKIN.deep, 0.7), 1.4);
  return put;
}

function leg(K, g, l, b, far, wrap, name) {
  const { from, joint, end } = l;
  const put = foot(K, g, l, b, far);
  K.part(g, muscle(joint, end, [[-0.06, 7, 7.6], [0.2, 10.6, 6.6], [0.46, 8.8, 5.8], [0.8, 5.2, 5], [1.04, 5.4, 5.6]]), K.tone(M.SKIN, far), { drop: 0, size: 0.8 });
  const turn = angle(joint, end);
  for (let i = 0; i < wrap.turns; i++) {
    const [x, y] = between(joint, end, wrap.from + (i * (0.98 - wrap.from)) / wrap.turns);
    const accent = i % wrap.every === 0;
    at(g, [x, y], turn, () => sprite(g, `${K.key()}-wrap-${name}-${i}-${far}`, [-8, -14, 8, 14], (q) => K.part(q, ribbon([[-1.4, -9.4 + i * 0.5], [1, 0], [-1, 9 - i * 0.5]], [5.4, 5.8, 5.4]), K.tone(accent ? wrap.accent : wrap.m, far), { drop: 1.5, size: 0.24, grain: 0.3 }), 4));
  }
  K.part(g, muscle(from, joint, [[-0.08, 10.6, 12], [0.25, 12.6, 12], [0.6, 10, 10.4], [0.95, 7.6, 8.4], [1.08, 5.6, 6.6]]), K.tone(M.SKIN, far), { drop: 3, size: 0.9, turn: 1.4 });
  // Rings of ochre that were put on with a finger.
  for (const k of [0.5, 0.64]) at(g, between(from, joint, k), angle(from, joint), () => brushed(g, [[-1, -10], [1.6, 0], [-1, 10]], K.c(far ? '#8a4630' : '#ffb04a', 0.85), 2.6, 0.3));
  return put;
}

function arm(K, g, l, far, guard, name) {
  const { from, joint, end } = l;
  K.part(g, muscle(joint, end, [[-0.05, 6, 6.2], [0.25, 8.2, 7], [0.6, 6.2, 5.8], [1, 4.6, 4.6]]), K.tone(M.SKIN, far), { drop: far ? 0 : 4, size: 0.7 });
  at(g, joint, limbAt(l), () => sprite(g, `${K.key()}-guard-${name}-${far}`, [0, -20, 50, 20], (q) => guard(K, q, far), 4));
  K.part(g, muscle(from, joint, [[-0.16, 7, 8], [0.12, 10, 9.4], [0.45, 8.6, 8], [0.8, 6.2, 6.6], [1.1, 4.8, 5.2]]), K.tone(M.SKIN, far), { drop: far ? 0 : 4, size: 0.8, turn: 1.1 });
  for (const k of [0.42, 0.54]) at(g, between(from, joint, k), angle(from, joint), () => brushed(g, [[-1, -9], [1.4, 0], [-1, 9]], K.c(far ? '#8a4630' : '#ffb04a', 0.85), 2.3, 0.3));
}

function hand(K, g, { at: p, turn }, far) {
  at(g, p, turn, () => sprite(g, `${K.key()}-fist-${far}`, [-14, -14, 14, 14], (s) => {
    const { fingers, palm } = fistForms(8.4, 3.4);
    K.part(s, palm, K.tone(M.SKIN, far), { drop: 0, size: 0.5 });
    for (const one of fingers) K.part(s, one, K.tone(M.SKIN, far), { drop: 1.4, size: 0.28 });
    K.part(s, ribbon([[-8.4, -5], [0, -7], [8.4, -5]], [4, 4.4, 4]), K.tone(M.ROPE, far), { drop: 1, size: 0.24 });
  }, 4));
}

function torso(K, g, j, name, dress) {
  at(g, j.hip, j.hipLean + j.lean * 0.25, () => sprite(g, `${K.key()}-torso-${name}`, [-46, -84, 46, 34], (s) => {
    K.part(s, form([[-20, -54], [0, -62], [20, -54], [20, -34], [13.6, -15], [16, 6], [0, 11], [-16, 6], [-13.6, -15], [-20, -34]]), M.SKIN, {
      drop: 0, size: 1.2, turn: 1.5, paint: () => {
        // Chest and belly.
        brushed(s, [[-15, -37], [-2, -32], [3, -33], [17, -38]], K.c(M.SKIN.deep, 0.75), 3); brushed(s, [[3, -52], [2.4, -32], [2, -6]], K.c(M.SKIN.deep, 0.6), 2.4);
        for (const y of [-25, -17]) brushed(s, [[-8, y], [2, y + 2], [12, y - 1]], K.c(M.SKIN.deep, 0.5), 2);
      },
    });
    dress(K, s);
  }), 0.84 + clamp(j.yaw) * 0.16, 1);
}

const TAU = Math.PI * 2;
/** Rows of a rope belt. */
function belt(K, s, rows) {
  for (const [y, m] of rows) K.part(s, ribbon([[-17.5, y - 1], [0, y + 2.6], [17.5, y - 1]], [5.4, 6.2, 5.4]), m, { drop: 2, size: 0.3, paint: () => { for (let i = -8; i < 9; i++) stroke(s, [[i * 2.4 - 2, y + 6], [i * 2.4 + 2, y - 4]], K.c(m.deep, 0.5), 0.9); } });
}
const fang = (K, s, [x, y], turn, l, w = 3.6) => at(s, [x, y], turn, () => { K.part(s, form([[-w, -1, 1], [w, -1, 1], [w * 0.5, l * 0.5], [0, l, 1], [-w * 0.5, l * 0.5]]), M.BONE, { drop: 2, size: 0.28, grain: 0.2 }); });

// ---------- Heads ----------

/** The hood, the darkness inside it, and fur around it. */
function hood(K, s, { m, ruff, long, spots }) {
  K.part(s, form([[-22, 5], [-34, -13], [-36, -40], [-25, -64], [-3, -73], [20, -66], [31, -44], [30, -20], [19, -2], [4, 7]]), m, {
    drop: 0, size: 1.5, turn: 2, paint: () => {
      for (const [p, w, a] of [[[[-4, -74], [-19, -50], [-21, -20], [-11, 6]], 8, 0.5], [[[-20, -66], [-31, -40], [-30, -14]], 6, 0.4]]) { brushed(s, p, K.c(m.deep, a), w, 0.8); brushed(s, p.map(([x, y]) => [x + 5, y]), K.c(m.hi, a * 0.9), w * 0.35, 0.8); }
      spots?.(s);
    },
  });
  const hollow = form([[-7, -44], [8, -48], [27, -42], [30, -24], [20, -6], [4, -2], [-9, -12], [-13, -28]]);
  s.fillStyle = blendOf(s, [10, -46, 10, 0], ['#040108', '#0d0410', K.name === 'sun' ? '#40132a' : '#1c0a18']); s.fill(hollow.path);
  const edge = curve([[-7, -44], [-13, -28], [-9, -12], [4, -2], [20, -5], [30, -22]], 12);
  furry(K, s, edge, (x, y) => Math.atan2(y + 24, x - 10) + 0.3, { m: ruff, long, wide: 2.6, rows: 3 });
}

/** Everything that the three skulls have in common: seams, spots, planes, a deep socket under a brow. */
function skull(K, s, { face, teeth, seams, paint, brow = 1 }) {
  for (const [x, y, w, l, bow = 2] of teeth) K.part(s, form([[x - w, y - 4], [x + w, y - 4], [x + w * 0.62 - bow * 0.3, y + l * 0.5], [x - bow, y + l, 1], [x - w * 0.8, y + l * 0.5]]), M.BONE, { drop: 2, size: Math.min(0.5, 0.18 + w * 0.05), grain: 0.2 });
  K.part(s, form(face), M.BONE, {
    size: 1.1, drop: 6, grain: 0.85, turn: -0.3, paint: () => {
      const [, , x1] = form(face).box;
      brushed(s, [[-18, -38], [6, -39], [30, -36], [x1 - 22, -37], [x1 - 6, -40]], K.c('#9a6a4b', 0.6), 9, 0.6);
      brushed(s, [[12, -73], [32, -66], [48, -58], [x1 - 14, -50]], K.c('#fffdf0', 0.9), 5, 0.7);
      brushed(s, [[-15, -56], [-8, -48], [-8, -39]], K.c('#a8774f', 0.5), 7, 0.6);
      for (const [p, w] of seams) { stroke(s, p, K.c('#5e3326', 0.8), w); stroke(s, p.map(([x, y]) => [x + 1, y + 0.8]), K.c('#fffbe6', 0.8), 0.7); }
      for (let i = 0; i < 26; i++) { s.fillStyle = K.c('#7c4c36', 0.14 + luck(i) * 0.2); s.fill(oval(-18 + luck(i * 3 + 2) * 88, -72 + luck(i * 3 + 1) * 40, 0.5 + luck(i * 7) * 1.1).path); }
      if (K.name === 'moon') for (let i = 0; i < 13; i++) brushed(s, [[-13 + i * 5.8, -37], [-10 + i * 5.8, -42], [-6 + i * 5.8, -46 - luck(i) * 5]], css('#0a0712', 0.8), 1.3);
      for (const [p, c, w] of paint) brushed(s, p, K.c(c, 0.92), w, 0.3);
    },
  });
  const socket = form([[9, -52], [16, -60], [28, -57], [33, -49], [26, -42], [13, -43]]);
  cast(s, socket, 0, 0, 5, 'rgba(70,20,20,0.9)');
  s.fillStyle = blendOf(s, [10, -58, 30, -42], ['#05020c', '#12060e', '#4a1620']); s.fill(socket.path);
  K.part(s, form([[4, -57], [15, -66 - brow], [30, -62], [39, -51], [36, -48], [28, -56], [16, -59], [8, -52]]), M.BONE, { drop: 3, size: 0.45 });
}

function eyes(K, g, f) {
  const open = blinkOf(f);
  const angry = f.action === 'attack' ? ease((f.phase - 0.08) / 0.2) * (1 - ease((f.phase - 0.7) / 0.2)) : 0;
  halo(g, 22, -50, 15, '#ff7a1c', 0.8);
  shine(g, oval(22, -50, 2.6), '#fff2c0', '#ff7a1c', 7);
  for (const [x, w, tilt] of [[1, 8, 0.3], [19, 7, -0.26]]) at(g, [x, -22], tilt, () => {
    halo(g, 0, 0, 19 + angry * 6, '#ff6a14', 0.65 + angry * 0.25);
    const h = (4.4 - angry * 1.3) * open + 0.2;
    shine(g, form([[-w, -h * 0.6, 1], [w * 0.2, -h * 0.5], [w, h * 0.2, 1], [w * 0.2, h], [-w * 0.6, h * 0.7]]), '#ff9a24', '#ff5a10', 5);
    g.fillStyle = '#fff6cf'; g.fill(form([[-w * 0.6, -h * 0.3, 1], [w * 0.2, -h * 0.25], [w * 0.66, h * 0.16, 1], [0, h * 0.6]]).path);
  });
  const p = K.name === 'moon' ? sinceBlow(f, 0.3) : null;
  if (p !== null) for (const y of [-22, -50]) brushed(g, [[12, y], [-30, y - 3], [-84 * (1 - p * 0.4), y + 2]], css('#ff8a2c', 0.8 * (1 - p)), 4 * (1 - p), 0.9);
}

/** An ear in the space of the head: the hide outside, and the lighter skin inside. */
function ear(K, out, { root, tip, wide, bend = 0, m, inner, veins = 0, far = false }, lag) {
  const end = [tip[0] + lag[0], tip[1] + lag[1]];
  const turn = angle(root, end);
  const long = Math.hypot(tip[0] - root[0], tip[1] - root[1]);
  const stretch = Math.hypot(end[0] - root[0], end[1] - root[1]) / long;
  at(out, root, turn, () => sprite(out, `${K.key()}-ear-${root}-${tip}`, [-12, -32, long + 8, 30], (g) => {
    K.part(g, form([[-4, -wide * 0.7], [long * 0.3, -wide * 1.05 + bend * 0.5], [long * 0.72, -wide * 0.62 + bend], [long, bend * 1.3, 1], [long * 0.7, wide * 0.55 + bend * 0.6], [long * 0.3, wide * 0.9], [-4, wide * 0.7]]), K.tone(m, far), { drop: 3, size: 0.7 });
    const in2 = form([[3, -wide * 0.25], [long * 0.34, -wide * 0.5 + bend * 0.5], [long * 0.86, bend * 1.1, 1], [long * 0.6, wide * 0.36 + bend * 0.6], [long * 0.25, wide * 0.62]]);
    K.part(g, in2, K.tone(inner, far), { drop: 2, size: 0.5, paint: () => { for (let i = 0; i < veins; i++) brushed(g, [[4, 0], [long * (0.3 + i * 0.08), (i - veins / 2 + 0.5) * wide * 0.2], [long * (0.5 + i * 0.1), (i - veins / 2 + 0.5) * wide * 0.3 + bend * 0.5]], K.c('#ffb45a', 0.8), 1.5); } });
  }, 4), stretch, 1);
}

// ---------- Cloth and hide ----------

/** Hide between several hanging lines. `dip` is how deep the hem is cut between them. */
function hide(K, g, f, names, { m, top, end, dip, hem, paint, size = 1.4 }) {
  const lines = names.map((n) => f.line(n));
  const last = lines[0].length - 1;
  const across = (q, n) => { const k = Math.min(lines.length - 2, Math.floor(q)); return between(lines[k][n], lines[k + 1][n], q - k); };
  K.tatters(g, across, lines.length - 1, last, m);
  const edge = lines.flatMap((l, k) => (k === lines.length - 1 ? [[...l[last], 1]] : [[...l[last], 1], ...dip(k, across, last)]));
  const s = form([top, lines[0][1], lines[0][3], lines[0][last - 2], ...edge, lines.at(-1)[last - 2], lines.at(-1)[3], lines.at(-1)[1], end]);
  K.part(g, s, m, { drop: 0, size, origin: top, turn: 1.9, grain: 0.7, paint: () => paint(lines, across, last) });
  hem?.(lines, across, last);
}
const folds = (K, g, m, lines, across, last, at2) => { for (const q of at2) { const fold = Array.from({ length: last }, (_, n) => across(q, n + 1)); brushed(g, fold, K.c(m.deep, 0.6), 12, 0.8); brushed(g, fold.map(([x, y]) => [x + 5, y - 1]), K.c(m.hi, 0.55), 4.4, 0.8); } };

function strip(K, g, line, m, width, band) {
  const s = ribbon(line, line.map((_, i) => width * (1 + 0.1 * i - (i === line.length - 1 ? 0.35 : 0))));
  K.part(g, s, m, {
    drop: 4, size: 0.7, origin: line[0], turn: 1.5, paint: () => {
      for (const [n, c] of band) {
        const i = Math.floor(n);
        at(g, between(line[i], line[i + 1], n - i), angle(line[i], line[i + 1]), () => stroke(g, Array.from({ length: 7 }, (_, q) => [q % 2 ? 1.8 : -1.8, -width * 0.7 + (q * width * 1.4) / 6]), K.c(c), 1.9, false));
      }
    },
  });
}
const BAND = [[2.2, '#ffd98a'], [2.9, '#6b1420'], [3.6, '#ffd98a']];

const skirt = (x, turn, long) => ({ count: 6, long, stiff: 90, drag: 8, weight: 1100, wind: 0.6, bend: 0.28, at: (j) => hipAt(j, x, 0), turn: (j) => DOWN + turn + j.hipLean });
const capeOf = ({ longs, roots, start, spread, stiff = 70, flare = 0, bend = 0.3 }) => Object.fromEntries(longs.map((long, k) => [`cloak${k}`, { count: 8, long, stiff, drag: 6, weight: 820, wind: 1 + k * 0.2, curl: 0.03, bend, at: (j) => chestAt(j, ...roots[k]), turn: (j) => DOWN + start + k * (spread + flare * j.flare) + j.lean * 0.5 }]));

// ---------- 1. The hound ----------

const shag = (K, g, m, lines, across, last, wide, many, seed) => {
  // Tufts that lie over each other, from the hem up.
  for (let row = last - 1; row >= 1; row--) for (let i = 0; i < many; i++) {
    const q = ((i + (row % 2) * 0.5 + luck(seed + row * 9 + i) * 0.5) / many) * wide;
    if (q > wide) continue;
    const [a, b] = [across(q, row), across(q, Math.min(last, row + 1))];
    const k = luck(seed + row * 13 + i * 3);
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    brushed(g, [a, [a[0] + dx * 0.6 + 1.5, a[1] + dy * 0.6], [a[0] + dx * 1.15 - 2, a[1] + dy * 1.15]], K.c(mix(m.low, m.hi, clamp(k * 0.9 + 0.12 - row * 0.03)), 0.85), 4.6, 0.8);
  }
};

const hound = {
  title: 'Ash hound',
  weapons: 'two torches',
  chains: (H) => ({
    ...capeOf({ longs: [72, 88, 92, 76], roots: [[-2, 4], [-12, 0], [-20, 3], [-22, 12]], start: 0.08, spread: 0.24 }),
    skirt0: skirt(-11, 0.16, 44), skirt1: skirt(1, 0.02, 52), skirt2: skirt(11, -0.14, 42),
    tail: { count: 8, long: 92, stiff: 42, drag: 5, weight: 380, wind: 1.1, curl: 0.16, bend: 0.35, at: (j) => hipAt(j, -12, -2), turn: (j) => 2.35 + j.hipLean },
    crest: { count: 4, long: 60, stiff: 260, drag: 11, weight: 0, wind: 0.4, bend: 0.14, at: (j) => headAt(H)(j, -14, -50), turn: (j) => -2.4 + j.head },
  }),
  fires: [['nearGrip', 47, 12], ['farGrip', 47, 12]],
  reach: 54,
  legs: { from: 0.34, turns: 6, every: 3, m: M.ROPE, accent: M.LEAF },
  guard(K, g, far) {
    K.part(g, form([[9, -9], [20, -9.6], [32, -7], [32, 6.6], [20, 8.2], [9, 8.2]]), K.tone(M.LEATHER, far), { drop: 2, size: 0.5, paint: () => { for (const x of [13, 20.5, 28]) { stroke(g, [[x, -12], [x + 1.6, 0], [x, 12]], K.c(M.LEATHER.deep), 4.2); stroke(g, [[x - 0.4, -12], [x + 1.2, 0], [x - 0.4, 12]], K.c(far ? M.ROPE.low : M.ROPE.hi), 2.4); } } });
  },
  weapon(K, g, grip, far) {
    at(g, grip.at, grip.turn, () => sprite(g, `${K.key()}-torch-${far}`, [-26, -18, 66, 18], (s) => {
      const t = (m) => K.tone(m, far);
      K.part(s, ribbon([[-20, 0], [0, -0.6], [34, 0.3], [46, 0]], [5.4, 6.4, 7.4, 9]), t(M.WOOD), { drop: 0, size: 0.35, turn: 0, grain: 1 });
      lashing(K, s, 14, 16, 4.6, t(M.LEAF)); fang(K, s, [-20, 0], DOWN, 8, 3.4);
      // A nest of fibre, soaked in oil. It glows between the cords.
      K.part(s, form([[30, -5], [38, -11], [51, -10.6], [59, 0], [51, 10.6], [38, 11], [30, 5]]), t(M.COAL), { drop: 2, size: 0.6, paint: () => { halo(s, 52, 0, 17, '#ff6a14', 0.95); for (let i = 0; i < 9; i++) brushed(s, [[33 + luck(i) * 8, -9 + i * 2.2], [43, -7 + i * 1.8], [56, -4 + i]], css(i % 2 ? '#ffb43c' : '#ff5a14', 0.9), 1.6); } });
      for (const x of [35, 41, 47]) K.part(s, ribbon([[x - 1.4, -10.6], [x + 1.6, 0], [x - 1.4, 10.6]], [2.6, 3, 2.6]), t(M.ROPE), { drop: 1.4, size: 0.2, grain: 0 });
    }, 4));
  },
  back(K, g, f) {
    const tail = f.line('tail');
    const s = ribbon(tail, [7, 11, 17, 22, 23, 18, 10, 0.5]);
    K.part(g, s, M.HIDE, { drop: 0, size: 0.9, origin: tail[0], turn: 2.4, paint: () => { brushed(g, tail.slice(4), K.c('#3a1018'), 26, 0.6); for (let i = 1; i < 7; i++) for (const k of [-0.5, 0, 0.5]) { const [a, b] = [tail[i], tail[i + 1]]; const o = k * 18; brushed(g, [[a[0], a[1] + o * 0.5], between([a[0], a[1] + o], [b[0], b[1] + o], 0.6), [b[0] - 3, b[1] + o * 0.6]], K.c(k < 0 ? M.HIDE.hi : M.HIDE.low, 0.85), 3.6); } } });
    furry(K, g, curve(tail, 5).slice(8, -2), (x, y, i) => angle(tail[3], tail[6]) + (i % 2 ? 0.75 : -0.75), { m: M.HIDE, long: 12, wide: 3.4 });
    hide(K, g, f, ['cloak0', 'cloak1', 'cloak2', 'cloak3'], {
      m: M.HIDE, top: chestAt(f.joints, -2, -5), end: chestAt(f.joints, -25, 3),
      dip: (k, across, n) => [[...between(across(k + 0.3, n), across(k + 0.3, n - 2), 0.45), 1], [...across(k + 0.5, n), 1], [...between(across(k + 0.72, n), across(k + 0.72, n - 2), 0.55), 1]],
      paint: (lines, across, n) => { folds(K, g, M.HIDE, lines, across, n, [0.5, 1.5, 2.5]); shag(K, g, M.HIDE, lines, across, n, 3, 11, 5); },
    });
  },
  dress(K, s) {
    // The paws of the beast are knotted over the chest.
    for (const [p, w] of [[[[-22, -56], [-12, -46], [0, -37]], 13], [[[22, -56], [14, -46], [3, -37]], 12]]) K.part(s, ribbon(p, [w, w * 0.9, w * 0.75]), M.HIDE, { drop: 4, size: 0.5, paint: () => { for (let i = 0; i < 9; i++) brushed(s, [between(p[0], p[2], i / 9), between(p[0], p[2], i / 9 + 0.18)].flatMap((q) => [[q[0] + luck(i) * 8 - 4, q[1] + luck(i * 3) * 8 - 4]]), K.c(M.HIDE.hi, 0.7), 2.4); } });
    for (const [x, r] of [[-5, 0.35], [7, -0.3]]) at(s, [x, -33], r, () => { K.part(s, form([[-5, -6], [5, -6], [6, 5], [0, 9], [-6, 5]]), M.HIDE, { drop: 3, size: 0.4 }); for (const c of [-4, 0, 4]) fang(K, s, [c, 6], 0, 7, 1.7); });
    K.part(s, oval(1, -38, 5.4, 5), M.ROPE, { drop: 3, size: 0.35 });
    belt(K, s, [[-7, M.ROPE], [-1.4, M.LEAF], [4.2, M.ROPE]]);
  },
  front(K, g, f) { for (const [n, m, w, b] of [['skirt0', M.LINING, 14, []], ['skirt2', M.LINING, 13, []], ['skirt1', M.LEAF, 16, BAND]]) strip(K, g, f.line(n), m, w, b); },
  behindHead(K, g, f, lag) {
    // A mane of coarse hair whose ends have caught fire.
    for (let row = 0; row < 2; row++) for (let i = 0; i < 8; i++) {
      const a = -2.95 + i * 0.2 + row * 0.08;
      const r = (38 - row * 9) * (0.85 + luck(i + row * 9) * 0.34) + 8;
      const root = [-16 + i * 1.6, -38 - i * 3];
      const tip = [root[0] + Math.cos(a) * r + lag[0], root[1] + Math.sin(a) * r + lag[1] + Math.sin(f.time * TAU * 0.5 + i) * 1.6];
      at(g, root, angle(root, tip), () => sprite(g, `${K.key()}-lock-${row}-${i}`, [-12, -20, r + 14, 18], (q) => {
        K.part(q, ribbon([[0, 0], [r * 0.5, -4.5], [r, 0]], [17, 12, 0.5]), row ? M.HIDE : M.LINING, { drop: 0, size: 0.5 });
        halo(q, r * 0.9, -1, 11, '#ff7a1c', 0.6); brushed(q, [[r * 0.67, -3.6], [r * 0.85, -2], [r, 0]], css('#ffb03c', 0.95), 3.2, 0.7);
      }, 4), Math.hypot(tip[0] - root[0], tip[1] - root[1]) / r, 1);
    }
    ear(K, g, { root: [9, -66], tip: [19, -112], wide: 11, bend: -3, m: M.HIDE, inner: M.LINING, far: true }, [lag[0] * 0.4, lag[1] * 0.4]);
  },
  face: { face: [[-18, -42], [-16, -60], [-2, -73], [18, -74], [34, -66], [48, -58], [66, -54], [79, -47], [79, -37], [66, -31], [48, -32], [32, -29], [18, -32], [0, -35]], teeth: [[24, -33, 3, 9], [32, -32, 3.4, 12], [41, -32, 3, 9], [50, -33, 3, 10], [67, -34, 4.6, 24, 4]], seams: [[[[0, -73], [3, -67], [-1, -62], [3, -57]], 1.2], [[[3, -62], [-5, -60], [-12, -62]], 0.9], [[[46, -60], [49, -54], [46, -49], [50, -44]], 1.1]], paint: [[[[38, -66], [42, -57], [39, -48], [43, -38]], '#e0361c', 4.4], [[[46, -60], [50, -53], [48, -46], [51, -38]], '#ffa62c', 2.8]] },
  hood: { m: M.HIDE, ruff: { ...M.LINING, hi: '#b8452c' }, long: 5 },
  onHead(K, g, f, lag) { ear(K, g, { root: [-7, -64], tip: [-13, -118], wide: 13, bend: -4, m: M.HIDE, inner: M.LINING }, [lag[0] * 0.5, lag[1] * 0.5]); },
  nose(K, s) { s.fillStyle = '#1c0812'; s.fill(form([[68, -49], [76, -46], [75, -41], [69, -43]]).path); },
};

// ---------- 2. The great cat ----------

const rosette = (K, g, [x, y], r, turn, i) => at(g, [x, y], turn, () => {
  g.fillStyle = K.c('#b4581c', 0.75); g.fill(oval(0, 0, r * 0.7, r * 0.6).path);
  for (let n = 0; n < 4; n++) { const a = (n / 4) * TAU + luck(i) * 3; brushed(g, [0, 0.45, 0.9].map((d) => [Math.cos(a + d * 1.25) * r, Math.sin(a + d * 1.25) * r * 0.85]), K.c('#35101c', 0.95), r * 0.5, 0.5); }
});

const cat = {
  title: 'Fire cat',
  weapons: 'a staff that burns at both ends',
  chains: (H) => ({
    ...capeOf({ longs: [58, 84, 96, 74], roots: [[-4, 3], [-13, 0], [-20, 3], [-22, 12]], start: 0.14, spread: 0.2 }),
    ...Object.fromEntries([-14, -8.5, -3, 3, 8.5, 14].map((x, i) => [`leaf${i}`, skirt(x, -x * 0.014, 43 + luck(i) * 10)])),
    tail: { count: 11, long: 118, stiff: 34, drag: 4, weight: 420, wind: 0.8, curl: 0.15, bend: 0.3, at: (j) => hipAt(j, -12, -2), turn: (j) => 2.1 + j.hipLean },
    plait0: { count: 9, long: 82, stiff: 20, drag: 3.6, weight: 800, wind: 1.2, bend: 0.5, at: (j) => headAt(H)(j, -24, -24), turn: () => 2.3 },
    plait1: { count: 9, long: 66, stiff: 20, drag: 3.6, weight: 800, wind: 1.3, bend: 0.5, at: (j) => headAt(H)(j, -27, -34), turn: () => 2.5 },
    crest: { count: 4, long: 60, stiff: 200, drag: 9, weight: 0, wind: 0.5, bend: 0.18, at: (j) => headAt(H)(j, -14, -50), turn: (j) => -2.4 + j.head },
  }),
  fires: [['nearGrip', 78, 60], ['nearGrip', -78, -60]],
  reach: 84,
  legs: { from: 0.6, turns: 3, every: 2, m: M.LEAF, accent: M.ROPE },
  guard(K, g, far) { for (const [x, m] of [[12, M.BONE], [17, M.LEAF], [22, M.BONE], [30, M.ROPE]]) K.part(g, ribbon([[x - 1, -8], [x + 1.6, 0], [x - 1, 8]], [4, 4.6, 4]), K.tone(m, far), { drop: 1.6, size: 0.26, grain: 0.3 }); },
  weapon(K, g, grip) {
    at(g, grip.at, grip.turn, () => sprite(g, `${K.key()}-staff`, [-104, -22, 104, 22], (s) => {
      K.part(s, ribbon([[-82, 0], [-30, 0.8], [30, -0.6], [82, 0]], [7, 6.4, 6.4, 7]), M.WOOD, { drop: 0, size: 0.36, turn: 0, grain: 1, paint: () => { for (let i = 0; i < 14; i++) brushed(s, [[-76 + i * 11, luck(i) * 4 - 2], [-68 + i * 11, luck(i * 3) * 4 - 2]], K.c('#3a1c18', 0.6), 1.1); } });
      lashing(K, s, -14, 27, 4.4, M.ROPE); lashing(K, s, -50, 9, 4.4, M.LEAF); lashing(K, s, 42, 9, 4.4, M.LEAF);
      for (const side of [-1, 1]) at(s, [0, 0], side < 0 ? Math.PI : 0, () => {
        // A hook of bone beside the fire: it is a weapon, not only a dance.
        K.part(s, form([[58, -2], [66, -9], [80, -15], [97, -14, 1], [86, -8], [74, -2]]), M.BONE, { drop: 2, size: 0.4 });
        K.part(s, form([[62, -4], [70, -9], [84, -8.4], [92, 0], [84, 8.4], [70, 9], [62, 4]]), M.COAL, { drop: 2, size: 0.5, paint: () => { halo(s, 83, 0, 16, '#ff6a14', 0.95); for (let i = 0; i < 7; i++) brushed(s, [[65, -6 + i * 2], [76, -5 + i * 1.7], [89, -3 + i]], css(i % 2 ? '#ffb43c' : '#ff5a14', 0.9), 1.6); } });
        for (const x of [66, 72, 78]) K.part(s, ribbon([[x - 1.2, -8.6], [x + 1.4, 0], [x - 1.2, 8.6]], [2.4, 2.8, 2.4]), M.ROPE, { drop: 1.2, size: 0.2, grain: 0 });
      });
    }, 4));
  },
  back(K, g, f) {
    const tail = f.line('tail');
    const s = ribbon(tail, [8, 9, 9.4, 9.6, 9.6, 9.6, 9.6, 10, 11, 9, 1]);
    K.part(g, s, M.PELT, { drop: 0, size: 0.7, origin: tail[0], paint: () => { for (let i = 1; i < 10; i++) { const t = angle(tail[i], tail[i + 1]); if (i < 6) rosette(K, g, tail[i], 4, t, i); else at(g, tail[i], t, () => brushed(g, [[-1, -8], [2, 0], [-1, 8]], K.c('#35101c'), 6, 0.3)); } } });
    hide(K, g, f, ['cloak0', 'cloak1', 'cloak2', 'cloak3'], {
      m: M.PELT, top: chestAt(f.joints, -2, -5), end: chestAt(f.joints, -25, 3),
      dip: (k, across, n) => [[...between(across(k + 0.5, n), across(k + 0.5, n - 3), 0.6)]],
      paint: (lines, across, n) => {
        folds(K, g, M.PELT, lines, across, n, [0.5, 1.5, 2.5]);
        for (let row = 0; row < 7; row++) for (let i = 0; i < 6; i++) { const q = (i + 0.3 + (row % 2) * 0.5 + (luck(row * 7 + i) - 0.5) * 0.3) / 2; if (q < 3) rosette(K, g, between(across(q, row), across(q, row + 1), 0.6), 3 + row * 0.45, luck(i + row) * 2, i + row * 5); }
      },
    });
  },
  dress(K, s) {
    // One paw over the shoulder, a big carved fish hook, and a collar of teeth.
    K.part(s, ribbon([[-23, -57], [-10, -42], [8, -24]], [17, 15, 10]), M.PELT, { drop: 4, size: 0.5, paint: () => { for (const [x, y, i] of [[-18, -53, 1], [-11, -45, 2], [-4, -36, 3], [2, -32, 4], [-14, -52, 5]]) rosette(K, s, [x, y], 3.4, 0.8, i); } });
    for (const c of [-3, 0.6, 4]) fang(K, s, [8 + c, -21], -0.6, 7, 1.7);
    stroke(s, [[-16, -60], [-4, -47], [8, -46], [20, -56]], K.c(M.LEATHER.low), 2.6);
    for (const [x, y, r] of [[-12, -55, 0.4], [-6, -49, 0.2], [13, -49, -0.3], [18, -54, -0.5]]) fang(K, s, [x, y], r, 9, 2.6);
    K.part(s, form([[1, -48], [6, -48], [6, -37], [9, -30], [14, -33], [13, -39, 1], [18, -31], [12, -23], [3, -26], [0, -36]]), M.SHELL, { drop: 3, size: 0.4 });
    belt(K, s, [[-5, M.ROPE], [1, M.HIDE], [6.4, M.ROPE]]);
  },
  front(K, g, f) {
    // A skirt of long leaves. Green is the earth in its recipe.
    for (const i of [0, 5, 1, 4, 2, 3]) { const line = f.line(`leaf${i}`); K.part(g, ribbon(line, [8, 11, 12, 11, 8, 0.5]), i % 2 ? M.LEAF : { ...M.LEAF, hi: '#f0e08a', base: '#a3b944' }, { drop: 4, size: 0.55, origin: line[0], turn: 1.5, paint: () => { brushed(g, line, K.c('#1f4a34', 0.8), 1.8); brushed(g, line.map(([x, y]) => [x + 2.4, y]), K.c('#f0f4a0', 0.6), 1.4); } }); }
  },
  behindHead(K, g, f, lag) {
    for (const n of ['plait1', 'plait0']) {
      const inv = f.line(n).map((p) => { const [x, y] = turned([p[0] - f.joints.neck[0], p[1] - f.joints.neck[1]], -f.joints.head); return [x / f.style.headSize, y / f.style.headSize]; });
      for (let i = 0; i < inv.length - 1; i++) { const t = angle(inv[i], inv[i + 1]); at(g, between(inv[i], inv[i + 1], 0.5), t, () => sprite(g, `${K.key()}-plait-${i}`, [-10, -11, 11, 11], (q) => { const w = 6.4 - i * 0.4; if (i === 5 || i === 7) K.part(q, oval(0, 0, 4.4, w), i === 5 ? M.BONE : M.FUR, { drop: 2, size: 0.3 }); else for (const d of [-1, 1]) K.part(q, form([[-6, d * w * 0.2], [0, d * w], [7, d * w * 0.3], [1, -d * w * 0.35]]), M.COAL, { drop: 1.5, size: 0.28 }); }, 4)); }
    }
    // A headdress of feathers, like flames that stand still.
    for (let i = 0; i < 9; i++) {
      const a = -2.72 + i * 0.185;
      const long = 46 + Math.sin((i / 8) * Math.PI) * 20 + luck(i) * 6;
      const root = [-16 + i * 2.6, -48 - Math.sin((i / 8) * Math.PI) * 14];
      const tip = [root[0] + Math.cos(a) * long + lag[0], root[1] + Math.sin(a) * long + lag[1]];
      at(g, root, angle(root, tip), () => sprite(g, `${K.key()}-feather-${i}`, [-6, -14, long + 6, 14], (q) => K.part(q, ribbon([[0, 0], [long * 0.55, -3], [long * 0.86, 0], [long, 0]], [5, 12, 10, 0.5]), i % 2 ? M.HIDE : M.FUR, { drop: 0, size: 0.45, paint: () => {
        brushed(q, [[long * 0.7, 0], [long, 0], [long, 0]], K.c('#4a1020'), 20, 0.5); brushed(q, [[0, 0], [long * 0.55, -3], [long, 0]], K.c('#ffeeb8', 0.95), 1.7);
        for (let n = 2; n < 8; n++) for (const d of [-0.7, 0.7]) brushed(q, [[(long * n) / 9, -1], [(long * n) / 9 + Math.cos(d) * 7, Math.sin(d) * 7 - 1]], K.c(M.HIDE.deep, 0.45), 1.1);
      } }), 4), Math.hypot(tip[0] - root[0], tip[1] - root[1]) / long, 1);
    }
    ear(K, g, { root: [13, -66], tip: [25, -92], wide: 11, m: M.PELT, inner: M.LINING, far: true }, [lag[0] * 0.2, lag[1] * 0.2]);
  },
  face: { face: [[-19, -41], [-19, -60], [-4, -75], [18, -78], [35, -72], [47, -64], [58, -56], [64, -46], [60, -36], [47, -31], [30, -29], [14, -33], [-4, -35]], teeth: [[22, -33, 3.2, 9], [30, -32, 3.2, 10], [38, -33, 2.8, 8], [51, -36, 5.6, 37, 7]], seams: [[[[2, -76], [5, -70], [1, -65], [5, -59]], 1.2], [[[40, -68], [43, -61], [39, -55]], 1], [[[-18, -52], [-11, -50], [-8, -44]], 0.9]], brow: 2, paint: [[[[14, -77], [17, -71], [15, -66]], '#e0361c', 4], [[[24, -76], [26, -70], [25, -65]], '#e0361c', 3.6], [[[34, -50], [42, -44], [52, -42]], '#ffa62c', 3], [[[36, -56], [45, -52], [55, -50]], '#e0361c', 3]] },
  hood: { m: M.PELT, ruff: { ...M.PELT, hi: '#c9752c', low: '#5a2420' }, long: 4, spots: (s, K) => { for (const [x, y, i] of [[-28, -50, 1], [-29, -36, 2], [-26, -22, 3], [-18, -10, 4], [-20, -58, 5], [-19, -42, 6], [-19, -26, 7]]) rosette(K, s, [x, y], 4, i, i); } },
  onHead(K, g, f, lag) {
    ear(K, g, { root: [-9, -63], tip: [-16, -93], wide: 13, m: M.PELT, inner: M.LINING }, [lag[0] * 0.25, lag[1] * 0.25]);
  },
  nose(K, s) { s.fillStyle = '#1c0812'; s.fill(form([[55, -54], [62, -50], [61, -44], [55, -47]]).path); },
};

// ---------- 3. The flying fox ----------

const GOLD = { ...M.FUR, hi: '#ffb43e', low: '#8a2f1c' };
const bat = {
  title: 'Flying fox',
  weapons: 'two glowing sickles',
  chains: (H) => ({
    ...capeOf({ longs: [84, 116, 130, 128, 102], roots: [[-4, 3], [-12, 0], [-18, 1], [-21, 5], [-22, 12]], start: 0.06, spread: 0.24, stiff: 120, flare: 0.2, bend: 0.22 }),
    skirt0: skirt(-11, 0.16, 42), skirt1: skirt(1, 0.02, 56), skirt2: skirt(11, -0.14, 40),
    crest: { count: 4, long: 60, stiff: 200, drag: 9, weight: 0, wind: 0.5, bend: 0.18, at: (j) => headAt(H)(j, -14, -50), turn: (j) => -2.4 + j.head },
  }),
  // Small flames all along the edge.
  fires: [['nearGrip', 50, 20, 4, 0.66, [[-28, 1], [-12, -2], [2, 2], [10, 13], [15, 27]]], ['farGrip', 50, 20, 4, 0.66, [[-28, 1], [-12, -2], [2, 2], [10, 13], [15, 27]]]],
  reach: 62,
  legs: { from: 0.3, turns: 7, every: 7, m: M.LINING, accent: M.FUR },
  guard(K, g, far) {
    for (let i = 0; i < 5; i++) K.part(g, ribbon([[9 + i * 4.6, -8], [11.5 + i * 4.6, 0], [9 + i * 4.6, 8]], [5, 5.6, 5]), K.tone(i === 4 ? M.FUR : M.LINING, far), { drop: 1.5, size: 0.24, grain: 0.3 });
    // The claw of the wing is tied to the arm.
    K.part(g, form([[26, -7], [32, -13], [44, -14, 1], [38, -8], [32, -4]]), K.tone(M.BONE, far), { drop: 2, size: 0.3 });
  },
  weapon(K, g, grip, far) {
    at(g, grip.at, grip.turn, () => sprite(g, `${K.key()}-sickle-${far}`, [-30, -36, 84, 46], (s) => {
      const t = (m) => K.tone(m, far);
      K.part(s, ribbon([[-20, -1], [0, 0], [16, 0]], [5.4, 6.4, 7]), t(M.WOOD), { drop: 0, size: 0.35, turn: 0, grain: 1 });
      lashing(K, s, 9, 8, 5, t(M.ROPE)); fang(K, s, [-20, -1], DOWN, 9, 3.2);
      // The rib of a large beast, ground sharp. Its edge is still hot.
      const blade = form([[12, -5], [26, -14], [46, -16], [63, -5], [70, 16], [66, 33, 1], [59, 16], [48, 5], [32, 1], [14, 5]]);
      halo(s, 56, 10, 26, '#ff6a14', 0.5);
      K.part(s, blade, t(M.BONE), { drop: 2, size: 0.55, paint: () => {
        for (const p of [[[20, -10], [44, -13], [60, -3]], [[28, -6], [44, -8], [56, 1]]]) brushed(s, p, K.c('#6e4130', 0.6), 1.6);
        const edge = [[14, 6], [32, 2], [48, 6], [59, 17], [66, 34]];
        brushed(s, edge, css('#c9260f', 0.95), 11, 0.4); brushed(s, edge, css('#ff7a1c'), 7, 0.4); brushed(s, edge, css('#ffe08a'), 3, 0.4);
      } });
    }, 4));
  },
  back(K, g, f) {
    const names = [0, 1, 2, 3, 4].map((k) => `cloak${k}`);
    hide(K, g, f, names, {
      m: M.WING, size: 1.2, top: chestAt(f.joints, 2, -6), end: chestAt(f.joints, -25, 3),
      dip: (k, across, n) => [between(across(k + 0.25, n), across(k + 0.25, n - 3), 0.55), between(across(k + 0.5, n), across(k + 0.5, n - 4), 0.72), between(across(k + 0.75, n), across(k + 0.75, n - 3), 0.55)],
      paint: (lines, across, n) => {
        for (const q of [0.5, 1.5, 2.5, 3.5]) { const fold = Array.from({ length: n - 1 }, (_, i) => across(q, i + 1)); brushed(g, fold, K.c('#ff8a4c', 0.34), 14, 0.9); }
        // Veins shine through the skin.
        for (let k = 0; k < 4; k++) for (let i = 0; i < 4; i++) { const a = across(k + 0.05, 1 + i); const side = luck(k * 5 + i) * 0.12; brushed(g, [a, across(k + 0.3 + side, 2.2 + i > n ? n : Math.floor(2.4 + i)), across(k + 0.62 + side, Math.min(n - 1, 3 + i))], K.c(i % 2 ? '#ffb45a' : '#ff7a34', 0.75), 2, 0.8); }
      },
      hem: (lines, across, n) => {
        for (const l of lines) { K.part(g, ribbon(l, [6, 6.4, 5, 5.6, 4.4, 4, 3, 1]), M.LINING, { drop: 2, size: 0.3 }); at(g, l[3], 0, () => sprite(g, `${K.key()}-knuckle`, [-6, -6, 6, 6], (q) => K.part(q, oval(0, 0, 3.9), M.LINING, { drop: 0, size: 0.3 }), 4)); const t = angle(l[n - 1], l[n]); at(g, l[n], t, () => sprite(g, `${K.key()}-claw`, [-8, -8, 16, 8], (q) => K.part(q, form([[-4, -2.6], [5, -1.4], [12, 3, 1], [3, 3], [-4, 2.6]]), M.BONE, { drop: 2, size: 0.25 }), 4)); }
      },
    });
  },
  dress(K, s) {
    stroke(s, [[-20, -52], [0, -34], [16, -14]], K.c(M.LEATHER.deep), 8); stroke(s, [[-20, -53], [0, -35], [16, -15]], K.c(M.LEATHER.hi), 5);
    for (let i = 0; i < 4; i++) { const [x, y] = between([-14, -47], [12, -18], i / 3); K.part(s, oval(x, y, 3.6, 4.6, 0.7), i % 2 ? M.FUR : M.BONE, { drop: 2, size: 0.3 }); }
    belt(K, s, [[-6, M.LINING], [0, M.FUR], [5.4, M.LINING]]);
    K.part(s, form([[-6, -6], [0, -11], [8, -8], [9, 1], [2, 8], [-6, 3]]), M.SHELL, { drop: 3, size: 0.4, paint: () => { stroke(s, [[2, 0], [5, -3], [1, -6], [-3, -2], [0, 4], [6, 3]], K.c('#8f4f70', 0.8), 1.5); } });
  },
  front(K, g, f) { for (const [n, m, w, b] of [['skirt0', M.LINING, 13, []], ['skirt2', M.LINING, 12, []], ['skirt1', M.HIDE, 15, BAND]]) strip(K, g, f.line(n), m, w, b); },
  behindHead(K, g, f, lag) {
    ear(K, g, { root: [8, -62], tip: [35, -116], wide: 15, bend: -6, m: M.WING, inner: M.HIDE, veins: 3, far: true }, [lag[0] * 0.5, lag[1] * 0.5]);
  },
  face: { face: [[-16, -41], [-16, -58], [-2, -71], [17, -71], [32, -62], [47, -55], [62, -51], [73, -45], [74, -38], [62, -34], [46, -32], [30, -30], [14, -33], [0, -35]], teeth: [[22, -33, 2.4, 7, 1], [28, -33, 2.4, 9, 1], [35, -33, 2.4, 8, 1], [42, -33, 2.4, 9, 1], [49, -34, 2.4, 8, 1], [61, -36, 3.4, 19, 3]], seams: [[[[4, -71], [6, -65], [2, -60], [5, -56]], 1.1], [[[42, -58], [45, -52], [42, -47]], 1]], brow: -1, paint: [[[[34, -63], [44, -52], [58, -44], [70, -42]], '#e0361c', 3.6], [[[-10, -62], [0, -60], [6, -66]], '#ffa62c', 3]] },
  hood: { m: M.WING, ruff: { ...M.LINING, hi: '#a8402c' }, long: 5 },
  onHead(K, g, f, lag) { ear(K, g, { root: [-8, -58], tip: [-26, -124], wide: 19, bend: -8, m: M.WING, inner: M.HIDE, veins: 4 }, [lag[0] * 0.7, lag[1] * 0.7]); },
  collar(K, g, j) {
    // The golden collar that flying foxes really have.
    const edge = curve([chestAt(j, -27, -1), chestAt(j, -16, 3), chestAt(j, 2, 5), chestAt(j, 19, 0)], 7);
    furry(K, g, edge, (x) => DOWN + 0.35 - (x - j.chest[0]) * 0.016, { m: GOLD, long: 13, wide: 5, rows: 3 });
    furry(K, g, edge.map(([x, y]) => [x + 2, y - 8]), (x) => DOWN + 0.35 - (x - j.chest[0]) * 0.016, { m: GOLD, long: 12, wide: 5, rows: 3, seed: 40 });
  },
  nose(K, s) { s.fillStyle = '#1c0812'; s.fill(form([[65, -47], [71, -45], [71, -41], [66, -42]]).path); },
};

// ---------- Putting them together ----------

const SHAPES = { hound, cat, bat };
/** In ink they are taller and leaner. */
const BODY = {
  sun: { hound: { leg: 80, foot: 20, ankle: 9, torso: 52, shoulders: 46, hips: 34, arm: 76, neck: 3, head: 1.06 }, cat: { leg: 86, foot: 20, ankle: 9, torso: 54, shoulders: 46, hips: 33, arm: 77, neck: 4, head: 1.02 }, bat: { leg: 80, foot: 20, ankle: 9, torso: 50, shoulders: 44, hips: 33, arm: 76, neck: 3, head: 1.02 } },
  moon: { hound: { leg: 92, foot: 20, ankle: 9, torso: 57, shoulders: 46, hips: 31, arm: 81, neck: 5, head: 0.96 }, cat: { leg: 98, foot: 20, ankle: 9, torso: 59, shoulders: 46, hips: 30, arm: 82, neck: 6, head: 0.92 }, bat: { leg: 92, foot: 20, ankle: 9, torso: 54, shoulders: 44, hips: 31, arm: 81, neck: 5, head: 0.93 } },
};

function make(kitName, shapeName) {
  const K = KITS[kitName];
  const D = SHAPES[shapeName];
  const { head: H, ...build } = BODY[kitName][shapeName];
  const head = (g, f) => {
    const lag = lagOf(f, 'crest', -2.4, H);
    at(g, f.joints.neck, f.joints.head, () => {
      D.behindHead(K, g, f, lag);
      sprite(g, `${K.key()}-head-${shapeName}`, [-60, -100, 110, 34], (s) => hood(K, s, { ...D.hood, spots: D.hood.spots && ((q) => D.hood.spots(q, K)) }), 4);
      D.onHead(K, g, f, lag);
      sprite(g, `${K.key()}-skull-${shapeName}`, [-60, -100, 110, 34], (s) => { skull(K, s, D.face); D.nose(K, s); }, 4);
      eyes(K, g, f);
    }, H);
  };
  const two = D.fires[0][0] !== D.fires[1][0];
  const draw = (g, f) => {
    const j = f.joints;
    D.back(K, g, f);
    if (two) D.weapon(K, g, j.farGrip, true);
    hand(K, g, j.farGrip, true);
    arm(K, g, j.far, true, D.guard, shapeName);
    leg(K, g, j.farLeg, build, true, D.legs, shapeName);
    leg(K, g, j.nearLeg, build, false, D.legs, shapeName);
    D.front(K, g, f);
    torso(K, g, j, shapeName, D.dress);
    head(g, f);
    D.collar?.(K, g, j);
    D.weapon(K, g, j.nearGrip, false);
    if (!two && f.pose.hold > 0.5) hand(K, g, { at: j.far.end, turn: j.nearGrip.turn }, true);
    arm(K, g, j.near, false, D.guard, shapeName);
    hand(K, g, j.nearGrip, false);
    // The fire lights whoever carries it.
    g.save(); g.globalCompositeOperation = 'source-atop';
    const flicker = 1 + 0.12 * Math.sin(f.time * Math.PI * 9) + 0.08 * Math.sin(f.time * Math.PI * 14);
    for (const { past: [now], size } of f.trails) halo(g, ...now.tip, 105 * size, K.light[0], K.light[1] * flicker);
    g.restore();
  };
  const burn = (g, f, trail) => {
    halo(g, trail.past[0].tip[0], trail.past[0].tip[1] - 12 * trail.size, 74 * trail.size, '#ff7a1c', 0.5);
    smear(g, trail, K.smear);
    flame(g, f, trail, K.flame);
    embers(g, f, trail, K.spark);
  };
  return {
    title: D.title, weapons: D.weapons, kit: K, build, headSize: H, moves: MOVES[shapeName], chains: D.chains(H),
    fires: D.fires.map(([grip, x, root, y = 0, size = 1, edge], i) => ({ edge: edge && ((j, k) => turned(edge[Math.round(k * 4)], j[grip].turn)), at: (j) => { const q = j[grip]; const [dx, dy] = turned([x, y], q.turn); return [q.at[0] + dx, q.at[1] + dy]; }, root: (j) => { const q = j[grip]; const [dx, dy] = turned([root, 0], q.turn); return [q.at[0] + dx, q.at[1] + dy]; }, size, seed: i * 9.7 + 1 })),
    draw,
    under: (g, f) => { if (two) burn(g, f, f.trails[1]); },
    over: (g, f) => {
      burn(g, f, f.trails[0]);
      if (!two) burn(g, f, f.trails[1]);
      const p = sinceBlow(f, 0.36, 0.03);
      if (p !== null) burst(g, [build.leg * 1.62, -build.leg * 0.92], p, K.flame, K.spark, 0.9);
    },
    rim: K.rim, outline: K.outline, shade: K.shade,
  };
}

export const DANCERS = Object.fromEntries(['sun', 'moon'].flatMap((kit) => Object.keys(SHAPES).map((shape) => [`${kit}-${shape}`, make(kit, shape)])));
export const moonKit = KITS.moon;
