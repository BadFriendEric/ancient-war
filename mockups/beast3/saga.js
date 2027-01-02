// Style 3, "Island saga". An adventure cartoon in bright sun: a hero with a face, clean lines, and two flat steps of
// shadow. The beast is a helmet now, and a smile or a shout shows who wears it.
import { clamp, ease } from './rig.js';
import { blinkOf, blowOf, chestAt, fistForms, footForm, headAt, hipAt, lagOf, spearAt } from './body.js';
import { at, between, brushed, crescent, css, curve, form, inside, luck, mix, muscle, oval, ribbon, sprite, stroke } from './paint.js';

const LINE = '#1c1433';
const m = (hi, base, low, deep) => ({ hi, base, low, deep });
const SKIN = m('#e8a06c', '#c2764a', '#96503f', '#6d3440');
const HAIR = m('#4fd0cf', '#14616f', '#0d3f56', '#0a2740');
const BLUE = m('#62c8f8', '#1f83dc', '#1a57b0', '#173a80');
const CREAM = m('#ffffff', '#fbefd2', '#dcb792', '#a87a72');
const CORAL = m('#ffb487', '#ff7048', '#cf3d4a', '#8c2450');
const GOLD = m('#fff3a8', '#ffc340', '#dd8430', '#9a4a35');
const BARK = m('#d8935a', '#a05f3a', '#70392f', '#45203a');
const far = (c) => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, mix(v, '#27235c', 0.34)]));
const HEAD = 1.02;
const build = { leg: 88, foot: 21, ankle: 9, torso: 54, shoulders: 46, hips: 34, arm: 80, neck: 9 };
const head = headAt(HEAD);

/** A flat colour, one step of shadow, one thin light, and a line around it that is heavier below. */
function cel(g, s, c, { size = 1, line = 2.2, paint, light = true } = {}) {
  g.lineJoin = 'round'; g.strokeStyle = LINE; g.fillStyle = LINE;
  g.lineWidth = line * 1.5; g.stroke(s.path);
  g.save(); g.translate(-0.4 * size, 0.8 * size); g.lineWidth = line * 1.5; g.stroke(s.path); g.restore();
  g.fillStyle = css(c.base); g.fill(s.path);
  inside(g, s, () => {
    paint?.();
    crescent(g, s, 7 * size, -5.5 * size, css(c.low, 0.8));
    crescent(g, s, 2.6 * size, -2.2 * size, css(c.deep, 0.55));
    if (light) crescent(g, s, -1.9 * size, 1.9 * size, css(c.hi, 0.95));
  });
}

const capeChain = (k) => ({ count: 7, long: [84, 98, 100, 82][k], stiff: 70, drag: 6, weight: 900, wind: 1.1 + k * 0.2, curl: 0.05, bend: 0.32, at: (j) => chestAt(j, [-4, -13, -19, -22][k], [-3, -5, -2, 8][k]), turn: (j) => Math.PI / 2 + 0.3 + k * 0.3 + j.lean * 0.4 });
const skirt = (x, turn, long) => ({ count: 6, long, stiff: 90, drag: 8, weight: 1100, wind: 0.6, bend: 0.28, at: (j) => hipAt(j, x, -2), turn: (j) => Math.PI / 2 + turn + j.hipLean });
const chains = {
  ...Object.fromEntries([0, 1, 2, 3].map((k) => [`cape${k}`, capeChain(k)])),
  skirt0: skirt(-13, 0.2, 42), skirt1: skirt(0, 0, 58), skirt2: skirt(13, -0.18, 40),
  braid: { count: 10, long: 104, stiff: 34, drag: 4.5, weight: 1000, wind: 0.7, bend: 0.4, at: (j) => head(j, -21, -14), turn: (j) => 2.3 + j.head * 0.5 },
  lock: { count: 5, long: 32, stiff: 60, drag: 5, weight: 800, wind: 0.8, bend: 0.3, at: (j) => head(j, 1, -24), turn: (j) => 1.7 + j.head * 0.5 },
  crest: { count: 4, long: 50, stiff: 260, drag: 11, weight: 0, wind: 0.4, bend: 0.14, at: (j) => head(j, -14, -58), turn: (j) => -2.3 + j.head },
  tassel: { count: 7, long: 50, stiff: 30, drag: 4, weight: 900, wind: 1, at: (j) => spearAt(j, 112, 3), turn: () => 2.1 },
  tassel2: { count: 7, long: 38, stiff: 30, drag: 4, weight: 900, wind: 1.1, at: (j) => spearAt(j, 108, 3), turn: () => 1.8 },
};

function cape(g, f) {
  const l = [0, 1, 2, 3].map((k) => f.line(`cape${k}`));
  const dent = (a, b) => between(between(a[6], b[6], 0.5), between(a[4], b[4], 0.5), 0.35);
  const s = form([chestAt(f.joints, 2, -8), l[0][2], l[0][4], [...l[0][6], 1], dent(l[0], l[1]), [...l[1][6], 1], dent(l[1], l[2]), [...l[2][6], 1], dent(l[2], l[3]), [...l[3][6], 1], l[3][4], l[3][2], chestAt(f.joints, -24, 0)]);
  cel(g, s, BLUE, {
    size: 1.4,
    paint: () => {
      // Waves run around the hem.
      const row = (n, k) => l.map((one) => between(one[n], one[n + 1], k));
      for (const [n, k, c, w] of [[4, 0.6, '#ffffff', 5.4], [4, 0.1, '#8fe3ff', 2.4]]) {
        const line = curve(row(n, k), 6);
        stroke(g, line.map(([x, y], i) => [x, y + (i % 2 ? 2.6 : -2.6)]), css(c), w);
      }
      for (const [a, b] of [[0, 1], [1, 2], [2, 3]]) brushed(g, [1, 2, 3, 4, 5].map((n) => between(l[a][n], l[b][n], 0.5)), css(BLUE.deep, 0.75), 6);
    },
  });
}

function leg(g, l, isFar) {
  const t = isFar ? far : (c) => c;
  const { from, joint, end } = l;
  const { shape, put } = footForm(l, build, { toe: 0.95 });
  cel(g, shape, t(SKIN), { size: 0.6 });
  inside(g, shape, () => { g.fillStyle = css(t(BARK).low); g.fill(form([put([-12, 6]), put([26, 7]), put([26, 14]), put([-12, 14])]).path); });
  for (const p of [[[-6, 4], [4, -3], [12, 5]], [[3, -4], [8, 2], [14, 3]]]) { stroke(g, p.map(put), LINE, 5); stroke(g, p.map(put), css(t(CORAL).base), 2.6); }
  cel(g, muscle(joint, end, [[-0.05, 7, 7.4], [0.24, 10.6, 6.4], [0.52, 8, 5.6], [0.84, 5, 4.8], [1.04, 5, 5]]), t(SKIN), { size: 0.7 });
  cel(g, muscle(from, joint, [[-0.06, 10, 12], [0.25, 12.6, 12], [0.6, 10, 9.8], [0.94, 7.6, 8], [1.08, 5, 6]]), t(SKIN), { size: 0.9 });
  // A guard of shell over the shin.
  at(g, joint, Math.atan2(end[1] - joint[1], end[0] - joint[0]), () => {
    cel(g, form([[-5, -12, 1], [6, -11.6], [24, -8.6], [30, -6.4], [30, 3], [16, 4], [3, 2], [-6, -2]]), t(CREAM), { size: 0.55, paint: () => { for (const x of [5, 12, 19]) stroke(g, [[x, -14], [x + 3, -4], [x, 6]], css(t(CREAM).deep), 1.3); } });
    for (const x of [7, 25]) { stroke(g, [[x, 1], [x + 1, 8]], LINE, 5); stroke(g, [[x, 1], [x + 1, 8]], css(t(GOLD).base), 2.8); }
  });
}

function torso(g, j) {
  at(g, j.hip, j.hipLean + j.lean * 0.25, () => {
    cel(g, form([[-5, -70], [7, -70], [8, -58], [19, -55], [19, -40], [14, -24], [15, -8], [17, 4], [0, 10], [-17, 4], [-15, -8], [-14, -24], [-20, -40], [-19, -55], [-7, -58]]), SKIN, { size: 1.1, paint: () => { stroke(g, [[3, -28], [4, -18], [3, -10]], css(SKIN.low), 1.8); for (const y of [-24, -15]) stroke(g, [[-5, y], [3, y + 2], [10, y]], css(SKIN.low, 0.8), 1.5); stroke(g, [[-1, -7], [1, -5]], css(SKIN.deep), 2); } });
    // A wrap of woven cloth, and a strap with a shell.
    cel(g, form([[-20, -57], [-7, -52], [6, -51], [19, -57], [20, -40], [15, -30], [1, -28], [-15, -30], [-21, -41]]), CORAL, {
      size: 0.9, paint: () => { for (const [y, c] of [[-46, '#ffe2a8'], [-36, '#ffe2a8']]) stroke(g, Array.from({ length: 12 }, (_, i) => [-22 + i * 4, y + (i % 2 ? 2.6 : -2.6)]), css(c), 2, false); stroke(g, [[-22, -41], [0, -38.6], [22, -41]], css(CORAL.deep), 2); },
    });
    stroke(g, [[-17, -58], [2, -42], [15, -26]], LINE, 7.4, false); stroke(g, [[-17, -58], [2, -42], [15, -26]], css(BARK.base), 4, false);
    cel(g, form([[-4, -49], [6, -49], [10, -42], [4, -33, 1], [-3, -38]]), CREAM, { size: 0.5, paint: () => { for (const x of [-4, 1, 6, 11]) stroke(g, [[4, -33], [x, -51]], css('#e88f9a'), 1.5); } });
    cel(g, ribbon([[-18, -6], [0, -1.5], [18, -6]], [11, 12, 11]), GOLD, { size: 0.6, paint: () => { for (let i = -4; i < 5; i++) { g.fillStyle = css(i % 2 ? BLUE.base : '#ffffff'); g.fill(form([[i * 4.4 - 2, -4, 1], [i * 4.4, -7.6, 1], [i * 4.4 + 2, -4, 1], [i * 4.4, 0, 1]]).path); } } });
  }, 0.84 + clamp(j.yaw) * 0.16, 1);
}

function strip(g, line, c, w, waves) {
  const s = ribbon(line, line.map((_, i) => w * (1 + i * 0.07)), 6);
  cel(g, s, c, { size: 0.8, paint: () => {
    const p = between(line[3], line[4], 0.7);
    at(g, p, Math.atan2(line[4][1] - line[3][1], line[4][0] - line[3][0]), () => { for (const [x, col, wide] of [[0, waves, 3], [5.5, waves, 1.8]]) stroke(g, Array.from({ length: 7 }, (_, q) => [x + (q % 2 ? 2 : -2), -w * 0.75 + q * w * 0.25]), css(col), wide, false); });
  } });
}

function arm(g, l, isFar) {
  const t = isFar ? far : (c) => c;
  const { from, joint, end } = l;
  cel(g, muscle(joint, end, [[-0.06, 6, 6], [0.25, 8.4, 7], [0.6, 6.2, 5.8], [1, 4.6, 4.6]]), t(SKIN), { size: 0.65 });
  cel(g, muscle(from, joint, [[-0.12, 7, 8], [0.12, 9.8, 9], [0.46, 8.8, 7.8], [0.82, 6.2, 6.6], [1.06, 5, 5.4]]), t(SKIN), { size: 0.7 });
  const turn = Math.atan2(end[1] - joint[1], end[0] - joint[0]);
  at(g, joint, turn, () => { cel(g, form([[14, -9], [24, -8.4], [33, -6.6], [33, 6.4], [24, 7.8], [14, 8]]), t(BLUE), { size: 0.5, paint: () => { stroke(g, [[17, -10], [22, 0], [17, 10]], css('#dff8ff'), 2.2, false); stroke(g, [[25, -10], [30, 0], [25, 10]], css('#dff8ff'), 2.2, false); } }); });
  const band = between(from, joint, 0.62);
  at(g, band, Math.atan2(joint[1] - from[1], joint[0] - from[0]), () => { cel(g, ribbon([[0, -8], [1.4, 0], [0, 8]], [5, 5.4, 5]), t(GOLD), { size: 0.35, line: 1.7 }); });
}

function pauldron(g, j) {
  const turn = Math.atan2(j.near.joint[1] - j.near.from[1], j.near.joint[0] - j.near.from[0]) - Math.PI / 2;
  at(g, j.near.from, clamp(turn * 0.45, -0.4, 0.55), () => {
    cel(g, form([[-13, 1], [-10, -11], [1, -15], [12, -10], [14, 2], [9, 12], [0, 15, 1], [-10, 11]]), CREAM, { size: 0.8, paint: () => { for (const x of [-16, -8, 0, 8, 16]) stroke(g, [[0, -18], [x * 0.7, -2], [x, 16]], css(CREAM.low), 1.8); } });
    g.fillStyle = LINE; g.fill(oval(0, -8, 4.4).path); g.fillStyle = css(GOLD.base); g.fill(oval(0, -8, 2.8).path);
  });
}

function hand(g, j, p, isFar) {
  at(g, p, j.spear.turn, () => sprite(g, `saga-fist-${isFar}`, [-15, -15, 15, 15], (s) => {
    const c = isFar ? far(SKIN) : SKIN;
    const { fingers, palm } = fistForms(8.4, 3.4);
    cel(s, palm, c, { size: 0.5, line: 1.9 });
    for (const one of fingers) cel(s, one, c, { size: 0.26, line: 1.1 });
  }, 4));
}

function spear(g, f) {
  const { at: hold, turn } = f.joints.spear;
  for (const [name, c] of [['tassel2', GOLD], ['tassel', CORAL]]) { const l = f.line(name); cel(g, ribbon(l, [4, 7, 8, 7.6, 7, 5, 1]), c, { size: 0.5, line: 1.9 }); }
  at(g, hold, turn, () => sprite(g, 'saga-spear', [-84, -36, 200, 36], (s) => {
    cel(s, ribbon([[-74, 0], [0, 0], [124, 0]], [6.6, 7, 7]), BARK, { size: 0.45 });
    for (const [x, c] of [[-56, GOLD], [-49, CORAL], [26, GOLD], [33, CORAL], [40, GOLD]]) cel(s, ribbon([[x, -5], [x + 1, 0], [x, 5]], [6, 6, 6]), c, { size: 0.3, line: 1.6 });
    cel(s, oval(-77, 0, 6.6), GOLD, { size: 0.4 });
    // A blade of clear water between two fins of bone.
    for (const side of [-1, 1]) cel(s, form([[104, side * 3], [114, side * 10], [122, side * 24, 1], [132, side * 14], [140, side * 5]]), CREAM, { size: 0.5 });
    const blade = form([[112, 0], [124, -12], [146, -13.5], [170, -8], [196, 0, 1], [170, 8], [146, 13.5], [124, 12]]);
    cel(s, blade, m('#ffffff', '#54cdfb', '#1f8ce8', '#1a5fc4'), {
      size: 1, paint: () => {
        s.fillStyle = '#a6ecff'; s.fill(form([[112, 0, 1], [130, -10], [160, -8], [196, 0, 1]]).path);
        s.fillStyle = '#ffffff'; s.fill(form([[134, -7, 1], [156, -8], [166, -5, 1], [150, -3]]).path); s.fill(oval(172, -3, 2.6, 1.3).path);
        for (const [x, y, r] of [[136, 6, 2.2], [147, 4, 1.5], [158, 4, 1.1]]) { s.lineWidth = 1.1; s.strokeStyle = '#dff9ff'; s.stroke(oval(x, y, r).path); }
      },
    });
    for (let i = 0; i < 4; i++) cel(s, ribbon([[104 + i * 4, -6], [105.4 + i * 4, 6]], [4, 4]), i % 2 ? GOLD : CORAL, { size: 0.25, line: 1.4 });
  }, 4));
}

function braid(g, f) {
  const l = curve(f.line('braid'), 2);
  const n = l.length - 1;
  for (let i = n - 1; i > 0; i -= 1) {
    const k = i / n;
    if (i % 2) continue;
    const [a, b] = [l[i - 1], l[Math.min(n, i + 1)]];
    at(g, l[i], Math.atan2(b[1] - a[1], b[0] - a[0]), () => {
      if (i === n - 1 || i === n - 2) { cel(g, form([[-5, -5], [4, -6], [20, -1, 1], [5, 5], [-5, 5]]), HAIR, { size: 0.5 }); cel(g, ribbon([[-4, -5], [-3, 0], [-4, 5]], [6, 6, 6]), GOLD, { size: 0.35, line: 1.7 }); return; }
      const w = 9.6 * (1 - k * 0.42);
      cel(g, form([[-7, -w * 0.5], [0, -w], [8, -w * 0.5], [9, 0], [8, w * 0.5], [0, w], [-7, w * 0.5]]), HAIR, { size: 0.55, paint: () => { stroke(g, [[-7, -w * 0.9], [3, 0], [-7, w * 0.9]], css(HAIR.deep), 1.7); stroke(g, [[-1, -w * 0.7], [7, -1]], css(HAIR.hi, 0.9), 1.5); } });
    });
  }
}

function face(g, f) {
  const j = f.joints;
  const lag = lagOf(f, 'crest', -2.3, HEAD);
  const open = blinkOf(f);
  const rage = f.action === 'attack' ? ease((f.phase - 0.08) / 0.2) * (1 - ease((f.phase - 0.76) / 0.2)) : 0;
  const shout = f.action === 'attack' ? ease((f.phase - 0.42) / 0.05) * (1 - ease((f.phase - 0.62) / 0.14)) : 0;
  at(g, j.neck, j.head, () => {
    // The fin on the helmet: three colours, like a flag.
    const root = [[-26, -40], [-28, -56], [-18, -70], [0, -78]];
    const tip = [[-56, -40], [-70, -72], [-50, -104], [-14, -116]].map(([x, y], i) => [x + lag[0] * (0.7 + i * 0.1), y + lag[1] * (0.7 + i * 0.1)]);
    const sail = form([[-14, -34], [...tip[0], 1], between(between(tip[0], tip[1], 0.5), [-16, -58], 0.24), [...tip[1], 1], between(between(tip[1], tip[2], 0.5), [-16, -58], 0.24), [...tip[2], 1], between(between(tip[2], tip[3], 0.5), [-16, -58], 0.24), [...tip[3], 1], [10, -70]]);
    cel(g, sail, CORAL, { size: 1.1, paint: () => {
      g.fillStyle = css('#ffd27a'); g.fill(form([[-14, -34], ...tip.map((t, i) => between(root[i], t, 0.5)), [10, -70]]).path);
      g.fillStyle = css('#ff9a5c'); g.fill(form([[-14, -34], ...tip.map((t, i) => between(root[i], t, 0.26)), [10, -70]]).path);
    } });
    tip.forEach((t, i) => { stroke(g, [root[i], between(root[i], t, 0.92)], LINE, 4.4); stroke(g, [root[i], between(root[i], t, 0.9)], css(CREAM.base), 2); });
    sprite(g, 'saga-face', [-50, -80, 50, 20], (s) => {
      // Hair behind, neck side, ear and face.
      cel(s, form([[-20, -8], [-29, -26], [-27, -50], [-6, -62], [16, -56], [14, -30], [-2, -8]]), HAIR, { size: 1 });
      cel(s, form([[-13, -50], [6, -56], [23, -48], [25.5, -36], [23.4, -28], [25.6, -20], [23, -10], [16, -1], [9, 2], [-1, -3], [-11, -14], [-15, -28]]), SKIN, { size: 0.85 });
      cel(s, form([[-15, -30], [-10, -34], [-6, -28], [-7, -20], [-12, -18]]), SKIN, { size: 0.4, line: 1.6 });
      stroke(s, [[-12, -29], [-9, -27], [-10, -22]], css(SKIN.deep), 1.3);
      cel(s, oval(-10, -14, 2.9), GOLD, { size: 0.3, line: 1.5 });
      // Shadow that the helmet throws over the brow.
      inside(s, form([[-13, -50], [6, -56], [23, -48], [25.5, -36], [23.4, -28], [25.6, -20], [16, -1], [-1, -3], [-15, -28]]), () => { s.fillStyle = css(SKIN.low, 0.75); s.fill(form([[-16, -56], [28, -56], [28, -35], [10, -33.5], [-4, -32], [-10, -24], [-18, -24]]).path); });
      // Nose, cheeks, and two stripes of paint.
      stroke(s, [[18.4, -24], [20.8, -16.6], [17.2, -15.4]], css(SKIN.deep), 1.5);
      s.fillStyle = css('#ff7a5a', 0.3); s.fill(oval(1, -14.6, 5, 2.7).path);
      for (const y of [-15.4, -11.6]) brushed(s, [[-5, y - 1.4], [0, y], [5, y + 0.6]], '#e9fbff', 1.9, 0.4);
    }, 5);
    const eye = (x, w, h) => {
      const tall = h * (open * (1 - rage * 0.24)) + 0.3;
      const white = form([[x - w, -22.6, 1], [x - w * 0.5, -22.6 - tall * 0.9], [x + w * 0.5, -22.6 - tall * 0.9], [x + w, -22.4], [x + w * 0.5, -22.6 + tall * 0.8], [x - w * 0.5, -22.6 + tall * 0.8]]);
      g.fillStyle = '#fffaf2'; g.fill(white.path);
      inside(g, white, () => {
        g.fillStyle = '#0e3f78'; g.fill(oval(x + w * 0.22, -22.6, w * 0.56, h * 0.96).path);
        g.fillStyle = '#27b5ec'; g.fill(oval(x + w * 0.22, -20.9, w * 0.42, h * 0.6).path);
        g.fillStyle = '#071430'; g.fill(oval(x + w * 0.24, -22.8, w * 0.24, h * 0.5).path);
        g.fillStyle = css(SKIN.deep, 0.35); g.fillRect(x - w, -22.6 - h, w * 2, h * 0.5);
      });
      g.fillStyle = '#ffffff'; if (open > 0.5) { g.fill(oval(x + w * 0.44, -24.6, w * 0.17, h * 0.22).path); g.fill(oval(x + w * 0.04, -20.6, w * 0.09, h * 0.12).path); }
      stroke(g, [[x - w * 1.18, -21.8 - tall * 0.1], [x - w * 0.5, -23 - tall * 0.95], [x + w * 0.5, -23 - tall * 0.95], [x + w * 1.05, -22.6]], LINE, 2.3);
      stroke(g, [[x - w * 0.4, -22 + tall * 0.9], [x + w * 0.5, -22 + tall * 0.85]], css(SKIN.deep), 1.1);
    };
    eye(4.2, 5.9, 5.4); eye(18.8, 3.7, 5.2);
    const brow = rage * 2.6;
    brushed(g, [[-4, -31.6 - rage], [4, -33 + brow * 0.5], [10.4, -30.4 + brow]], css(HAIR.deep), 3.2, 0.5);
    brushed(g, [[15.4, -30.6 + brow], [19, -32.6 + brow * 0.4], [23, -31.4 - rage * 0.5]], css(HAIR.deep), 2.8, 0.5);
    if (shout > 0.05) {
      const mouth = form([[8.4, -9.4], [14, -10.6], [19.6, -9.8], [18.4, -9 + shout * 6.4], [13.4, -8.4 + shout * 8], [9.4, -9 + shout * 5]]);
      g.fillStyle = '#4a0f24'; g.fill(mouth.path); g.lineWidth = 1.5; g.strokeStyle = LINE; g.stroke(mouth.path);
      inside(g, mouth, () => { g.fillStyle = '#ffffff'; g.fillRect(6, -11.6, 16, 3.6); g.fillStyle = '#f0686c'; g.fill(oval(14, -1 + shout * 1, 5, 3.4).path); });
    } else stroke(g, rage > 0.5 ? [[9, -7.6], [14, -8.8], [19, -8.4]] : [[8.4, -8.8], [13.6, -7], [19.4, -10]], css('#5a1f30'), 1.8);
    // Hair that falls over the brow.
    cel(g, form([[-16, -50], [6, -56], [24, -49], [25, -38], [20, -31, 1], [17, -39], [12, -30, 1], [8, -39], [2, -30, 1], [-3, -39], [-8, -23, 1], [-13, -34]]), HAIR, { size: 0.6, line: 1.9, paint: () => { brushed(g, [[-12, -41], [4, -45], [22, -42]], css(HAIR.hi, 0.9), 2.4); } });
    sprite(g, 'saga-helm', [-50, -150, 140, 0], (s) => {
      const spine = [[14, -68], [46, -82], [82, -102], [124, -134]];
      cel(s, ribbon(spine, [20, 15, 9, 1], 12), CREAM, { size: 0.7, paint: () => {
        const line = curve(spine, 12);
        s.fillStyle = css(GOLD.base); s.fill(form([[86, -130, 1], [90, -92, 1], [130, -120, 1], [130, -150, 1]]).path);
        for (let i = 4; i < line.length - 10; i += 4) { const [[x, y], [nx, ny]] = [line[i], line[i + 1]]; at(s, [x, y], Math.atan2(ny - y, nx - x) + 0.5, () => { stroke(s, [[2, -12], [-1.6, 0], [2, 12]], css(CREAM.deep), 1.5); }); }
      } });
      for (const [x, y, w, l] of [[29, -41, 3.2, 10], [38, -42, 3.2, 9], [47, -43, 3.4, 12], [56, -46, 3, 8]]) cel(s, form([[x - w, y - 4], [x + w, y - 4], [x + w * 0.4, y + l * 0.4], [x - 1, y + l, 1], [x - w * 0.8, y + l * 0.4]]), CREAM, { size: 0.3, line: 1.6 });
      cel(s, form([[-26, -36, 1], [-27, -56], [-14, -73], [8, -80], [28, -75], [46, -66], [62, -58], [70, -50], [66, -43], [48, -42], [30, -42], [16, -46], [0, -46], [-12, -42]]), CREAM, { size: 1.1, paint: () => {
        brushed(s, [[24, -78], [30, -66], [27, -54], [31, -40]], css(BLUE.base), 5, 0.3); brushed(s, [[34, -76], [39, -64], [36, -53], [40, -40]], css(BLUE.hi), 2.6, 0.3);
        stroke(s, [[-6, -78], [-3, -70], [-8, -64]], css(CREAM.deep), 1.5);
      } });
      s.fillStyle = LINE; s.fill(form([[3, -58], [10, -66], [20, -63], [24, -56], [16, -50], [6, -52]]).path);
      s.fillStyle = '#48d4ff'; s.fill(oval(14, -57.4, 3).path); s.fillStyle = '#ffffff'; s.fill(oval(15, -58.4, 1.2).path);
      cel(s, form([[0, -62], [11, -71], [23, -67], [29, -58], [22, -61], [11, -65]]), CREAM, { size: 0.35, line: 1.7 });
      s.fillStyle = LINE; s.fill(form([[59, -54, 1], [66, -51], [60, -49]]).path);
      cel(s, ribbon([[-26, -40], [-12, -46], [0, -49], [16, -49]], [7, 7.6, 7, 5]), GOLD, { size: 0.4, line: 1.8 });
    }, 5);
  }, HEAD);
}

/** A cartoon wave: thick, curled, with foam at its edge. */
function wave(g, f) {
  const p = blowOf(f, 0.26);
  if (p === null) return;
  const out = ease(p * 4);
  const fade = 1 - ease((p - 0.35) / 0.65);
  at(g, spearAt(f.joints, 0, 0), f.joints.spear.turn, () => {
    const end = 206 + out * 62;
    for (const side of [-1, 1]) {
      const r = side * (36 + p * 20);
      const line = [[70 + p * 110, r * 0.9], [116 + p * 74, r * 1.02], [172 + p * 24, r * 0.72], [end, 0]];
      for (const [k, c] of [[1.3, LINE], [1, '#1f83dc'], [0.66, '#5ed3fb'], [0.3, '#ffffff']]) { g.fillStyle = c; g.fill(ribbon(line, [0, 24, 20, 1].map((w) => w * k * fade + (k > 1 && fade > 0.05 && w > 1 ? 1 : 0))).path); }
      for (let i = 0; i < 6; i++) {
        const q = between(line[0], line[1], i / 5);
        const size = (4 + luck(i + side) * 5) * fade;
        const c = oval(q[0] - 4, q[1] + side * (9 + luck(i * 3) * 7), size);
        g.fillStyle = LINE; g.fill(oval(q[0] - 4, q[1] + side * (9 + luck(i * 3) * 7), size + 1.8 * fade).path); g.fillStyle = '#ffffff'; g.fill(c.path);
      }
    }
    // A star where the tip lands.
    const star = ease(p * 5) * (1 - ease((p - 0.15) / 0.3));
    if (star > 0.02) at(g, [end - 10, 0], 0.2, () => { for (const [k, c] of [[1.14, LINE], [1, '#ffffff'], [0.6, '#aef0ff']]) { g.fillStyle = c; g.fill(form(Array.from({ length: 16 }, (_, i) => { const r = (i % 2 ? 12 : i % 4 ? 30 : 46) * star * k; const a = (i / 16) * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r, 1]; })).path); } });
    for (let i = 0; i < 14; i++) {
      const a = (luck(i) - 0.5) * 2.3;
      const d = (36 + luck(i * 3) * 80) * (out * 0.6 + p * 0.7);
      const r = (2 + luck(i * 5) * 4) * fade;
      const [x, y] = [end - 20 + Math.cos(a) * d, Math.sin(a) * d + p * p * 70];
      g.fillStyle = LINE; g.fill(oval(x, y, r * 1.5 + 1.6 * fade, r + 1.6 * fade, a).path); g.fillStyle = i % 3 ? '#5ed3fb' : '#ffffff'; g.fill(oval(x, y, r * 1.5, r, a).path);
    }
  });
}

function draw(g, f) {
  const j = f.joints;
  cape(g, f);
  arm(g, j.far, true);
  leg(g, j.farLeg, true);
  leg(g, j.nearLeg, false);
  strip(g, f.line('skirt0'), CREAM, 17, CORAL.base); strip(g, f.line('skirt2'), CREAM, 16, CORAL.base); strip(g, f.line('skirt1'), BLUE, 19, '#ffffff');
  torso(g, j);
  braid(g, f);
  face(g, f);
  spear(g, f);
  hand(g, j, j.far.end, true);
  arm(g, j.near, false);
  pauldron(g, j);
  hand(g, j, j.near.end, false);
}

export const saga = { name: 'Island saga', build, chains, draw, over: wave, outline: [{ width: 2.1, color: LINE }], rim: [{ x: -1.6, y: 1.5, color: '#fff6cf', alpha: 0.7 }] };
