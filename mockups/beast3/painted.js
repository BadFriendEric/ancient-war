// Style 1, "Sunpainted". The same hooded hunter as today, as a painting: soft light from the upper right, brush strokes
// that follow each form, scales, fur and lashings that are painted one by one. No lines.
import { clamp, ease, plus, turned } from './rig.js';
import { footForm, fistForms } from './body.js';
import { at, between, blendOf, bristles, brushed, cast, css, curve, form, halo, inner, inside, luck, mix, muscle, oval, ribbon, shine, sprite, stroke, textured } from './paint.js';

const HIDE = { hi: '#4f9fd6', base: '#24659f', low: '#173f74', deep: '#0b1c44' };
const DEEP = { hi: '#37699c', base: '#1c3f72', low: '#122a55', deep: '#080f2c' };
const BONE = { hi: '#fff6dd', base: '#ecd5a8', low: '#b98f63', deep: '#5a3527' };
const LEATHER = { hi: '#c98a55', base: '#8f5433', low: '#5d3022', deep: '#2a1218' };
const ROPE = { hi: '#f0cf8e', base: '#c79a58', low: '#8b6136', deep: '#3f2318' };
const TEAL = { hi: '#a6f0dd', base: '#3fb5ac', low: '#1f7480', deep: '#0c3350' };
const CORAL = { hi: '#ffb283', base: '#ee6d47', low: '#a83a37', deep: '#4c1526' };
const far = (m) => Object.fromEntries(Object.entries(m).map(([k, c]) => [k, mix(c, '#101a42', 0.42)]));

/** One painted form: a turn of colour, bristles, then shadow and light from its edges. */
function part(g, s, m, { size = 1, paint, drop = 5, grain = 0.5, turn = -0.9, origin, glow = 0.85 } = {}) {
  if (drop > 0) cast(g, s, -drop * 0.7, drop, drop * 1.5, 'rgba(6,8,34,0.6)');
  const [x0, y0, x1, y1] = s.box;
  g.fillStyle = blendOf(g, [x1, y0, x0, y1], [m.hi, m.base, m.base, m.low]);
  g.fill(s.path);
  inside(g, s, () => {
    textured(g, bristles(g, { seed: 3, count: 1100, long: 40, width: 3.4, alpha: 0.2 }), { origin: origin ?? [x0, y0], turn, scale: 0.34, mode: 'overlay', alpha: grain, box: [x0, y0, x1, y1] });
    paint?.();
    inner(g, s, 9 * size, -6 * size, 13 * size, css(m.deep, 0.85));
    inner(g, s, 3 * size, -2.4 * size, 4 * size, css(m.deep, 0.5));
    inner(g, s, -3.2 * size, 3 * size, 5 * size, css(m.hi, 0.6 * glow));
    inner(g, s, -1.1 * size, 1.1 * size, 1.1, css('#fff4d2', 0.75 * glow));
  });
}

const build = { leg: 76, foot: 21, ankle: 9, torso: 55, shoulders: 50, hips: 36, arm: 78, neck: 3 };
const chestAt = (j, x, y) => plus(j.chest, turned([x, y], j.lean));
const hipAt = (j, x, y) => plus(j.hip, turned([x, y], j.hipLean));
const headAt = (j, x, y) => plus(j.neck, turned([x * 1.08, y * 1.08], j.head));

const cloakChain = (k) => ({ count: 8, long: [112, 124, 126, 104][k], stiff: 70, drag: 6, weight: 900, wind: 1 + k * 0.2, curl: 0.03, bend: 0.3, at: (j) => chestAt(j, [-4, -15, -23, -25][k], [4, 0, 4, 14][k]), turn: (j) => Math.PI / 2 + 0.1 + k * 0.24 + j.lean * 0.5 });
const skirt = (x, turn, long) => ({ count: 6, long, stiff: 90, drag: 8, weight: 1100, wind: 0.6, bend: 0.28, at: (j) => hipAt(j, x, 0), turn: (j) => Math.PI / 2 + turn + j.hipLean });
const chains = {
  cloak0: cloakChain(0), cloak1: cloakChain(1), cloak2: cloakChain(2), cloak3: cloakChain(3),
  skirt0: skirt(-13, 0.16, 50), skirt1: skirt(-1, 0.02, 56), skirt2: skirt(12, -0.14, 48),
  crest: { count: 4, long: 64, stiff: 300, drag: 12, weight: 0, wind: 0.3, bend: 0.12, at: (j) => headAt(j, -16, -52), turn: (j) => -2.25 + j.head },
  tassel: { count: 7, long: 46, stiff: 40, drag: 4, weight: 1000, wind: 1, at: (j) => plus(j.spear.at, turned([112, 3], j.spear.turn)), turn: () => 2.2 },
  tassel2: { count: 7, long: 36, stiff: 34, drag: 4, weight: 1000, wind: 1.1, at: (j) => plus(j.spear.at, turned([108, 3], j.spear.turn)), turn: () => 1.9 },
};

function cloak(g, f) {
  const lines = [0, 1, 2, 3].map((k) => f.line(`cloak${k}`));
  const [a, b, c, d] = lines;
  const top = chestAt(f.joints, -4, -6);
  const notch = (p, q, k) => between(between(p.at(-1), q.at(-1), 0.5), between(p[5], q[5], 0.5), k);
  const s = form([top, a[1], a[3], a[5], [...a[7], 1], [...notch(a, b, 0.7), 1], [...b[7], 1], [...notch(b, c, 0.62), 1], [...c[7], 1], [...notch(c, d, 0.66), 1], [...d[7], 1], d[5], d[3], d[1], chestAt(f.joints, -27, 4)]);
  part(g, s, HIDE, {
    drop: 0, size: 1.5, origin: top, turn: 1.9, grain: 0.7,
    paint: () => {
      // Folds run down between the bones of the fin that this hide once was.
      for (const [p, q, k] of [[a, b, 0.5], [b, c, 0.5], [c, d, 0.55]]) {
        const fold = p.map((v, i) => between(v, q[i], k));
        brushed(g, fold, css('#071436', 0.5), 15, 0.8);
        brushed(g, fold.map(([x, y]) => [x + 5, y - 2]), css('#7cc4ee', 0.35), 6, 0.8);
      }
      for (const l of [b, c]) {
        brushed(g, l, css('#0a1a44', 0.55), 7, 0.5);
        brushed(g, l.map(([x, y]) => [x + 1.4, y - 1]), css('#8fd6e8'), 3, 0.5);
      }
      // Pale spots like those of a whale shark.
      for (let i = 0; i < 34; i++) {
        const [q, k] = [luck(i * 3) * 2.999, 1 + luck(i * 3 + 1) * 5.4];
        const [l, r] = [lines[Math.floor(q)], lines[Math.floor(q) + 1]];
        const n = Math.floor(k);
        const p = between(between(l[n], l[n + 1], k - n), between(r[n], r[n + 1], k - n), q % 1);
        g.fillStyle = css('#bfeaf5', 0.35 + luck(i) * 0.4);
        g.fill(oval(...p, 1.1 + luck(i * 5) * 1.9).path);
      }
      // The hem is darker and wet.
      for (const l of lines) halo(g, ...l[7], 30, '#06122f', 0.6);
    },
  });
}

function leg(g, l, isFar) {
  const tone = isFar ? far : (m) => m;
  const { from, joint, end } = l;
  part(g, muscle(joint, end, [[-0.06, 7.5, 8], [0.22, 10.5, 7], [0.5, 8.6, 6.2], [0.8, 5.8, 5.4], [1.02, 6, 6]]), tone(LEATHER), {
    drop: 0, size: 0.8,
    paint: () => {
      // Wrapped up to the knee with cord, one turn over the other.
      for (let i = 0; i < 6; i++) {
        const k = 0.24 + i * 0.13;
        const [x, y] = between(joint, end, k);
        const turn = Math.atan2(end[1] - joint[1], end[0] - joint[0]);
        at(g, [x, y], turn, () => {
          brushed(g, [[-2.6, -14], [0, -4], [1.5, 4], [-1, 14]], css(tone(ROPE).low), 5.4, 0.3);
          brushed(g, [[-3, -14], [-0.6, -4], [0.8, 4], [-1.6, 14]], css(i === 0 ? tone(CORAL).base : tone(ROPE).hi), 3.4, 0.3);
        });
      }
    },
  });
  part(g, muscle(from, joint, [[-0.08, 11, 12], [0.25, 13, 12], [0.6, 10.5, 10.5], [0.95, 8, 8.6], [1.08, 6, 7]]), tone(DEEP), { drop: 3, size: 0.9, turn: 1.4 });
  const knee = oval(joint[0] + 2, joint[1], 7.6, 8.6, 0.2);
  part(g, knee, tone(BONE), { drop: 2, size: 0.5 });
  const { shape, put } = footForm(l, build);
  part(g, shape, tone(LEATHER), { drop: 2, size: 0.6 });
  stroke(g, [put([-3, 7]), put([6, 0]), put([13, 2])], css(tone(ROPE).hi, 0.9), 2.4);
  stroke(g, [put([2, -5]), put([7, 2]), put([8, 8])], css(tone(ROPE).base, 0.9), 2.2);
}

function torso(g, j) {
  at(g, j.hip, j.hipLean + j.lean * 0.25, () => {
    sprite(g, 'painted-torso', [-50, -84, 50, 30], (s) => {
      part(s, form([[-22, -58], [0, -64], [22, -58], [21, -34], [17, -14], [19, 6], [0, 12], [-19, 6], [-17, -14], [-21, -34]]), DEEP, { drop: 0, size: 1.3, turn: 1.5 });
      // Scales from the bottom up, so that each lies over the one below.
      const chest = form([[-27, -56], [-12, -66], [12, -66], [27, -56], [25, -32], [12, -17], [0, -13], [-12, -17], [-25, -32]]);
      cast(s, chest, -3, 5, 7, 'rgba(4,6,30,0.7)');
      s.fillStyle = css(HIDE.deep); s.fill(chest.path);
      inside(s, chest, () => {
        for (let row = 6; row >= 0; row--) for (let n = -4; n <= 4; n++) {
          const [x, y] = [n * 8.4 + (row % 2) * 4.2, -62 + row * 7.6];
          const light = clamp(0.5 + x / 58 - row * 0.05 + (luck(row * 11 + n) - 0.5) * 0.3);
          const one = form([[x - 5, y - 4], [x + 5, y - 4], [x + 4.8, y + 4], [x, y + 9.4, 1], [x - 4.8, y + 4]]);
          part(s, one, { hi: mix(HIDE.base, '#a8e6f2', light), base: mix(HIDE.low, HIDE.hi, light), low: HIDE.low, deep: HIDE.deep }, { drop: 2, size: 0.34, grain: 0.3 });
        }
        inner(s, chest, 12, -8, 16, css('#060c2c', 0.8));
      });
      // A belt of rope around a shell.
      for (const [y, m] of [[-9, ROPE], [-3.4, CORAL], [2.2, ROPE]]) {
        part(s, ribbon([[-20, y - 1], [0, y + 2.6], [20, y - 1]], [5.6, 6.4, 5.6]), m, {
          drop: 2, size: 0.3, paint: () => { for (let i = -9; i < 10; i++) stroke(s, [[i * 2.4 - 2, y + 6], [i * 2.4 + 2, y - 4]], css(m.deep, 0.45), 0.9); },
        });
      }
      const shell = form([[6, -12], [16, -13], [22, -5], [18, 5], [11, 9, 1], [4, 5], [0, -4]]);
      part(s, shell, { hi: '#fff3e6', base: '#f5c8b4', low: '#b9778c', deep: '#4a2450' }, { drop: 3, size: 0.5, paint: () => { for (let i = 0; i < 6; i++) stroke(s, [[11, 9], [1 + i * 4.2, -14]], css('#8f4f70', 0.5), 1.1); } });
      // Teeth of a shark on a cord.
      stroke(s, [[-20, -56], [-8, -42], [8, -39], [23, -52]], css(LEATHER.low), 2.6);
      for (const [x, y, r] of [[-13, -47, 0.3], [-5, -41, 0.1], [4, -39, 0], [13, -43, -0.25]]) at(s, [x, y], r, () => { part(s, form([[-3.8, -1, 1], [3.8, -1, 1], [1.8, 6], [0, 12, 1], [-1.8, 6]]), BONE, { drop: 2, size: 0.28, grain: 0.2 }); });
    });
  }, 0.84 + clamp(j.yaw) * 0.16);
}

function strip(g, line, m, width, k) {
  const s = ribbon(line, line.map((_, i) => width * (1 + 0.1 * i - (i === line.length - 1 ? 0.35 : 0))));
  part(g, s, m, {
    drop: 4, size: 0.7, origin: line[0], turn: 1.5,
    paint: () => {
      // Woven bands that bend with the cloth.
      for (const [n, c] of [[2.4, k ? '#f2c98a' : '#9fe6dd'], [3.1, k ? '#8c2f33' : '#f0794c'], [3.8, k ? '#f2c98a' : '#9fe6dd']]) {
        const i = Math.floor(n);
        const p = between(line[i], line[i + 1], n - i);
        at(g, p, Math.atan2(line[i + 1][1] - line[i][1], line[i + 1][0] - line[i][0]), () => {
          stroke(g, Array.from({ length: 7 }, (_, q) => [q % 2 ? 1.8 : -1.8, -width * 0.7 + (q * width * 1.4) / 6]), css(c, 0.95), 1.9, false);
        });
      }
    },
  });
}

function arm(g, l, isFar) {
  const tone = isFar ? far : (m) => m;
  const { from, joint, end } = l;
  part(g, muscle(joint, end, [[-0.05, 6.6, 6.6], [0.25, 8.4, 7.4], [0.6, 6.6, 6.2], [1, 5, 5]]), tone(DEEP), { drop: isFar ? 0 : 5, size: 0.7 });
  // A guard of hide, tied twice.
  const turn = Math.atan2(end[1] - joint[1], end[0] - joint[0]);
  at(g, joint, turn, () => {
    const s = form([[9, -9.6], [20, -10], [33, -7.4], [33, 7], [20, 8.6], [9, 8.6]]);
    part(g, s, tone(TEAL), {
      drop: 2, size: 0.55, paint: () => {
        for (const x of [13, 29]) { stroke(g, [[x, -12], [x + 1.6, 0], [x, 12]], css(tone(LEATHER).deep), 4.4); stroke(g, [[x - 0.4, -12], [x + 1.2, 0], [x - 0.4, 12]], css(tone(ROPE).hi), 2.6); }
        stroke(g, [[17, -6], [21, 0], [17, 6]], css(tone(TEAL).hi, 0.8), 1.6, false); stroke(g, [[22, -6], [26, 0], [22, 6]], css(tone(TEAL).hi, 0.8), 1.6, false);
      },
    });
  });
  part(g, muscle(from, joint, [[-0.16, 7, 8], [0.12, 10, 9.6], [0.45, 8.8, 8.4], [0.8, 6.8, 7], [1.1, 5, 5.6]]), tone(DEEP), { drop: isFar ? 0 : 5, size: 0.8, turn: 1.1 });
}

function shoulder(g, j) {
  // Three plates of hide over the near shoulder.
  const { from, joint } = j.near;
  const turn = Math.atan2(joint[1] - from[1], joint[0] - from[0]) - Math.PI / 2;
  at(g, from, clamp(turn * 0.45, -0.4, 0.55), () => {
    for (const [y, w, m] of [[13, 11.5, TEAL], [6, 13.4, HIDE], [-3, 14, BONE]]) part(g, form([[-w, y - 6], [-w * 0.5, y - 12], [w * 0.5, y - 12], [w, y - 6], [w * 0.86, y + 5], [0, y + 9], [-w * 0.86, y + 5]]), m, { drop: 4, size: 0.6 });
  });
}

function hand(g, j, [x, y], isFar) {
  at(g, [x, y], j.spear.turn, () => sprite(g, `painted-fist-${isFar}`, [-14, -14, 14, 14], (s) => {
    const m = isFar ? far({ hi: '#8a6a62', base: '#5d3f46', low: '#3a2434', deep: '#170c20' }) : { hi: '#a8796a', base: '#6e4849', low: '#442838', deep: '#1a0d22' };
    const { fingers, palm } = fistForms(9, 3.4);
    part(s, palm, m, { drop: 0, size: 0.5 });
    for (const one of fingers) part(s, one, m, { drop: 1.5, size: 0.28 });
    part(s, ribbon([[-9, -5], [0, -7], [9, -5]], [4, 4.6, 4]), ROPE, { drop: 1, size: 0.25 });
  }, 4));
}

function spear(g, f) {
  const { spear: { at: hold, turn } } = f.joints;
  at(g, hold, turn, () => {
    sprite(g, 'painted-spear', [-84, -34, 196, 34], (s) => {
      part(s, ribbon([[-76, 0.6], [-30, -0.8], [30, 0.6], [80, -0.5], [126, 0]], [6.4, 7.2, 6.8, 7.2, 7.4]), { hi: '#d9a46a', base: '#9a643b', low: '#623723', deep: '#28121a' }, {
        drop: 0, size: 0.4, turn: 0, grain: 1,
        paint: () => { for (let i = 0; i < 16; i++) { const x = -74 + i * 12.6; stroke(s, [[x, luck(i) * 5 - 2.5], [x + 9, luck(i + 9) * 5 - 2.5]], css('#3a1c18', 0.5), 0.9); } },
      });
      for (const [x, w] of [[-58, 10], [-22, 26], [28, 18], [84, 14]]) for (let i = 0; i < w / 2.7; i++) part(s, ribbon([[x + i * 2.7 - 0.8, -4.6], [x + i * 2.7 + 0.8, 4.6]], [2.8, 2.8]), x === 28 ? CORAL : ROPE, { drop: 1, size: 0.16, grain: 0 });
      part(s, form([[-84, 0, 1], [-76, -6], [-68, -4.4], [-68, 4.4], [-76, 6]]), BONE, { drop: 2, size: 0.3 });
      // The jaw of a fish holds the blade.
      for (const side of [-1, 1]) part(s, form([[102, side * 2], [112, side * 9], [128, side * 15], [146, side * 21, 1], [136, side * 10], [126, side * 4]]), BONE, { drop: 2, size: 0.35, paint: () => { for (const x of [114, 121, 128]) stroke(s, [[x, side * 3], [x + 3, side * 16]], css(BONE.deep, 0.4), 0.9); } });
      halo(s, 150, 0, 34, '#56c8ff', 0.5);
      const blade = form([[112, 0], [126, -10], [144, -12.5], [166, -8], [194, 0, 1], [166, 7], [146, 11], [126, 9]]);
      s.fillStyle = blendOf(s, [112, -8, 194, 6], ['#1368b8', '#3fb4f2', '#b9f3ff', '#ffffff']);
      s.fill(blade.path);
      inside(s, blade, () => {
        // Cut like glass: planes that catch the light differently.
        s.fillStyle = css('#0c4f9c', 0.55); s.fill(form([[110, 0, 1], [140, 1, 1], [194, 0, 1], [166, 9, 1], [140, 14, 1], [120, 12, 1]]).path);
        for (const [p, c, a] of [[[[116, -2], [136, -12], [146, -3]], '#ffffff', 0.55], [[[146, -3], [150, -13], [174, -6]], '#8fe4ff', 0.7], [[[140, 2], [152, 11], [160, 2]], '#56c6ff', 0.7], [[[160, 2], [170, 7], [194, 0]], '#d9fbff', 0.6], [[[120, 2], [132, 9], [138, 2]], '#2a86d4', 0.8]]) { s.fillStyle = css(c, a); s.fill(form(p.map((q) => [...q, 1])).path); }
        stroke(s, [[114, 0], [150, -0.6], [192, 0]], css('#ffffff', 0.9), 1.3, false);
        inner(s, blade, 0, 0, 3, css('#ffffff', 0.9));
      });
      for (let i = 0; i < 6; i++) part(s, ribbon([[103 + i * 2.8, -6], [105 + i * 2.8, 6]], [3, 3]), i % 3 === 1 ? CORAL : ROPE, { drop: 1, size: 0.18, grain: 0 });
    }, 4);
    // Light runs along the edge.
    const run = (f.time * 0.6) % 1;
    halo(g, 118 + run * 74, -6 * Math.sin(run * Math.PI), 9, '#ffffff', 0.9 * Math.sin(run * Math.PI));
  });
  const tassel = (name, m) => { const l = f.line(name); part(g, ribbon(l, [4, 6, 7, 6.6, 6, 4.4, 1]), m, { drop: 2, size: 0.4 }); };
  tassel('tassel2', CORAL); tassel('tassel', TEAL);
}

function head(g, f) {
  const j = f.joints;
  const c = f.line('crest');
  const rest = plus(c[0], turned([64, 0], -2.25 + j.head));
  const lag = turned([c[3][0] - rest[0], c[3][1] - rest[1]], -j.head);
  at(g, j.neck, j.head, () => {
    // A fin with light shining through its skin.
    const tip = (x, y, k) => [x + lag[0] * k, y + lag[1] * k];
    const tips = [tip(-58, -22, 0.7), tip(-68, -56, 0.9), tip(-56, -92, 1), tip(-24, -112, 0.9)];
    const roots = [[-22, -26], [-26, -42], [-18, -58], [-4, -66]];
    const dip = (i) => between(between(tips[i], tips[i + 1], 0.5), [-16, -50], 0.2);
    const sail = form([[-14, -18], [...tips[0], 1], dip(0), [...tips[1], 1], dip(1), [...tips[2], 1], dip(2), [...tips[3], 1], [8, -62]]);
    part(g, sail, { hi: '#c9fff0', base: '#4cc4c6', low: '#1f6fa4', deep: '#0e2a66' }, {
      drop: 0, size: 1, turn: 0.6, grain: 0.6,
      paint: () => {
        tips.forEach((t, i) => { halo(g, ...between(roots[i], t, 0.86), 20, '#ffa26b', 0.55); });
        for (let i = 0; i < 3; i++) for (const k of [0.3, 0.5, 0.7]) brushed(g, [roots[i], between(between(roots[i], roots[i + 1], k), between(tips[i], tips[i + 1], k), 0.5), between(tips[i], tips[i + 1], k)], css('#e9fff6', 0.28), 1.6);
      },
    });
    tips.forEach((t, i) => { part(g, ribbon([roots[i], between(roots[i], t, 0.5), t], [6, 4, 1]), i % 2 ? BONE : { hi: '#ffd7a8', base: '#e8935f', low: '#9a4b46', deep: '#3e1a30' }, { drop: 2, size: 0.35 }); });
    sprite(g, 'painted-head', [-60, -140, 140, 24], (s) => {
      // The hood.
      part(s, form([[-25, 4], [-36, -14], [-38, -40], [-27, -64], [-4, -74], [20, -66], [32, -44], [31, -20], [20, -2], [4, 7]]), HIDE, {
        drop: 0, size: 1.5, turn: 2, paint: () => {
          for (const [p, w, a] of [[[[-4, -74], [-20, -50], [-22, -20], [-12, 6]], 9, 0.45], [[[-20, -66], [-33, -40], [-32, -14]], 6, 0.35]]) { brushed(s, p, css('#071436', a), w, 0.8); brushed(s, p.map(([x, y]) => [x + 5, y]), css('#8fd0ee', a * 0.8), w * 0.35, 0.8); }
          for (let i = 0; i < 20; i++) { s.fillStyle = css('#c7eef7', 0.35 + luck(i) * 0.35); s.fill(oval(-36 + luck(i * 3) * 30, -66 + luck(i * 3 + 1) * 64, 0.9 + luck(i * 7) * 1.5).path); }
        },
      });
      // Nobody knows who is inside.
      const hollow = form([[-7, -44], [8, -48], [27, -42], [30, -24], [20, -6], [4, -2], [-9, -12], [-13, -28]]);
      s.fillStyle = blendOf(s, [10, -46, 10, 0], ['#05030f', '#0a0a22', '#152a55']);
      s.fill(hollow.path);
      // Fur around the opening, hair by hair.
      const edge = curve([[-7, -44], [-13, -28], [-9, -12], [4, -2], [20, -6], [30, -24]], 16);
      edge.forEach(([x, y], i) => {
        for (let n = 0; n < 3; n++) {
          const k = luck(i * 3 + n);
          const out = Math.atan2(y + 24, x - 10) + (k - 0.5) * 0.9 + 0.3;
          const l = 4 + luck(i * 5 + n) * 5;
          brushed(s, [[x - Math.cos(out) * 3, y - Math.sin(out) * 3], [x + Math.cos(out) * l * 0.6, y + Math.sin(out) * l * 0.6], [x + Math.cos(out + 0.35) * l, y + Math.sin(out + 0.35) * l]], css(mix('#173158', '#7fa9c8', clamp(-0.15 + x / 60 + k * 0.5))), 2);
        }
      });
      skull(s);
    }, 4);
    eyes(g, f);
  }, 1.08);
}

function skull(s) {
  // Horn first: it grows out of the forehead, and its grooves turn around it.
  const spine = [[12, -66], [42, -80], [80, -100], [126, -131]];
  const widths = [19, 14.5, 9, 0.8];
  part(s, ribbon(spine, widths, 14), BONE, {
    drop: 4, size: 0.7, grain: 0.7, turn: -0.55,
    paint: () => {
      const line = curve(spine, 14);
      for (let i = 2; i < line.length - 3; i += 2) {
        const [[x, y], [nx, ny]] = [line[i], line[i + 1]];
        const w = 11 * (1 - i / line.length) + 1;
        at(s, [x, y], Math.atan2(ny - y, nx - x) + 0.62, () => { brushed(s, [[1.5, -w * 1.2], [-1.2, 0], [1.5, w * 1.2]], css('#7c4f38', 0.62), 1.9); brushed(s, [[3, -w * 1.2], [0.4, 0], [3, w * 1.2]], css('#fffbe8', 0.8), 1.3); });
      }
      halo(s, 124, -129, 30, '#8fdcff', 0.55);
    },
  });
  for (const [k, m] of [[0.17, CORAL], [0.215, TEAL], [0.26, CORAL]]) {
    const line = curve(spine, 14);
    const i = Math.floor(k * line.length);
    at(s, line[i], Math.atan2(line[i + 1][1] - line[i][1], line[i + 1][0] - line[i][0]), () => { part(s, ribbon([[0, -9.6 + k * 6], [0.8, 0], [0, 9.6 - k * 6]], [4, 4.4, 4]), m, { drop: 2, size: 0.25 }); });
  }
  // Teeth, each with its own root.
  const teeth = [[22, -33, 3, 8], [29, -32, 3.3, 10], [37, -32, 3.2, 9], [45, -33, 3.6, 13], [54, -35, 3, 9], [62, -37, 3.4, 12]];
  for (const [x, y, w, l] of teeth) part(s, form([[x - w, y - 3], [x + w, y - 3], [x + w * 0.5, y + l * 0.5], [x - 1.6, y + l, 1], [x - w * 0.9, y + l * 0.5]]), BONE, { drop: 2, size: 0.26, grain: 0.2 });
  part(s, form([[-21, -42], [-19, -60], [-4, -73], [16, -75], [33, -68], [47, -60], [60, -54], [72, -46], [73, -38], [64, -33], [50, -32], [36, -30], [24, -31], [10, -35], [-6, -34]]), BONE, {
    size: 1.15, drop: 6, grain: 0.85, turn: -0.3,
    paint: () => {
      // Planes: the cheek, the bridge of the nose and the temple.
      brushed(s, [[-18, -40], [6, -40], [30, -38], [58, -40], [74, -42]], css('#9a6a4b', 0.6), 9, 0.6);
      brushed(s, [[14, -74], [34, -65], [52, -56], [70, -46]], css('#fffdf0', 0.9), 6, 0.7);
      brushed(s, [[-16, -56], [-8, -48], [-8, -40]], css('#a8774f', 0.5), 7, 0.6);
      // Seams where the plates of a skull have grown together.
      for (const [p, w] of [[[[0, -74], [3, -69], [-1, -65], [3, -60], [0, -55]], 1.1], [[[3, -60], [-4, -59], [-9, -62], [-14, -58]], 0.9], [[[42, -62], [44, -57], [41, -53], [45, -49]], 1], [[[24, -71], [27, -67], [25, -64]], 0.8]]) { stroke(s, p, css('#6e4130', 0.75), w); stroke(s, p.map(([x, y]) => [x + 1, y + 0.8]), css('#fffbe6', 0.8), 0.7); }
      for (let i = 0; i < 26; i++) { s.fillStyle = css('#7c4c36', 0.14 + luck(i) * 0.2); s.fill(oval(-18 + luck(i * 3 + 2) * 88, -72 + luck(i * 3 + 1) * 40, 0.5 + luck(i * 7) * 1.1).path); }
      // War paint in the colours of the tide.
      for (const [p, c, w] of [[[[36, -66], [41, -58], [38, -50], [42, -40]], '#1f78b4', 4], [[[43, -62], [48, -55], [45, -47], [48, -40]], '#3fc0c4', 2.6]]) brushed(s, p, css(c, 0.85), w, 0.3);
    },
  });
  // The socket, deep and soft, under a heavy brow.
  const socket = form([[9, -52], [16, -60], [28, -57], [33, -49], [26, -42], [13, -43]]);
  cast(s, socket, 0, 0, 5, 'rgba(70,30,20,0.9)');
  s.fillStyle = blendOf(s, [10, -58, 30, -42], ['#05020c', '#0d0a20', '#24305c']); s.fill(socket.path);
  part(s, form([[5, -57], [15, -66], [29, -62], [38, -52], [36, -48], [28, -56], [16, -59], [8, -52]]), BONE, { drop: 3, size: 0.45 });
  const nose = form([[60, -49], [68, -46], [69, -42], [62, -43]]);
  s.fillStyle = css('#2a1420', 0.9); s.fill(nose.path);
}

function eyes(g, f) {
  const beat = f.time % 4.3;
  const open = beat < 0.16 ? Math.abs(1 - beat / 0.08) : 1;
  const angry = f.action === 'attack' ? ease((f.phase - 0.1) / 0.2) * (1 - ease((f.phase - 0.7) / 0.2)) : 0;
  halo(g, 22, -50, 15, '#7fe0ff', 0.75);
  shine(g, oval(22, -50, 2.7), '#eaffff', '#49c8ff', 6);
  for (const [x, w, tilt] of [[1, 8, 0.28], [19, 7, -0.24]]) at(g, [x, -23], tilt, () => {
    halo(g, 0, 0, 20, '#39b6ff', 0.6 + angry * 0.3);
    const h = (4.6 - angry * 1.4) * open + 0.2;
    shine(g, form([[-w, -h * 0.6, 1], [w * 0.2, -h * 0.5], [w, h * 0.2, 1], [w * 0.2, h], [-w * 0.6, h * 0.7]]), '#4cc6ff', '#1f9dff', 5);
    g.fillStyle = '#effdff'; g.fill(form([[-w * 0.6, -h * 0.3, 1], [w * 0.2, -h * 0.25], [w * 0.66, h * 0.16, 1], [0, h * 0.6]]).path);
  });
}

/** Water that the thrust tears along. */
function splash(g, f) {
  if (f.action !== 'attack') return;
  const p = (f.phase - 0.452) / 0.25;
  if (p <= 0 || p >= 1) return;
  const { at: hold, turn } = f.joints.spear;
  const out = ease(p * 4);
  const fade = 1 - ease((p - 0.2) / 0.8);
  at(g, hold, turn, () => {
    const end = 196 + out * 58;
    halo(g, 200, 0, 80 * fade + 10, '#8fe2ff', 0.7 * fade);
    // Streaks beside the shaft that close in on the tip. Ragged behind, sharp in front.
    for (const [y, back, w] of [[-25, 64, 17], [23, 78, 15], [-12, 92, 9], [12, 104, 8]]) {
      const wave = (t) => Math.sin(t * 9 + p * 14 + y) * 3 * (1 - t);
      const line = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [back + p * 46 + t * (end - back - p * 46), y * (1 - t ** 2.6) * (1 + p * 0.5) + wave(t)]; });
      for (const [k, c, a] of [[1, '#0f56a8', 0.8], [0.72, '#2f9fee', 0.95], [0.4, '#9be9ff', 1], [0.15, '#ffffff', 1]]) {
        g.fillStyle = css(c, a);
        g.fill(ribbon(line, line.map((_, i) => w * k * fade * (i / 8) ** 0.8 * (1.02 - (i / 8) ** 5))).path);
      }
    }
    // Rings that burst open around the tip.
    for (const [x, late, size] of [[178, 0, 1], [214, 0.1, 0.62]]) {
      const q = clamp((p - late) / 0.6);
      if (q <= 0 || q >= 1) continue;
      const r = (14 + 46 * ease(q * 1.6)) * size;
      for (const [k, c] of [[1, '#2f9fee'], [0.5, '#e6fbff']]) for (const side of [-1, 1]) {
        const arc = Array.from({ length: 9 }, (_, i) => { const a = side * (0.25 + (i / 8) * 1.5); return [x + 20 * q + Math.cos(a) * r * 0.42 - r * 0.2, Math.sin(a) * r]; });
        brushed(g, arc, css(c, 1 - q), 9 * k * (1 - q) * size);
      }
    }
    for (let i = 0; i < 26; i++) {
      const a = (luck(i) - 0.5) * 2.2;
      const fast = 40 + luck(i * 3) * 90;
      const [x, y] = [196 + Math.cos(a) * fast * (out * 0.6 + p * 0.7), Math.sin(a) * fast * (out * 0.5 + p * 0.5) + p * p * 80];
      const r = (1.2 + luck(i * 5) * 3.6) * fade;
      g.fillStyle = css('#2a8fe0', 0.9); g.fill(oval(x, y, r * 1.4, r, a).path);
      g.fillStyle = css('#dffaff'); g.fill(oval(x + r * 0.3, y - r * 0.3, r * 0.7, r * 0.45, a).path);
    }
  });
}

function draw(g, f) {
  const j = f.joints;
  cloak(g, f);
  arm(g, j.far, true);
  leg(g, j.farLeg, true);
  leg(g, j.nearLeg, false);
  strip(g, f.line('skirt0'), TEAL, 15, 0);
  strip(g, f.line('skirt2'), TEAL, 14, 0);
  strip(g, f.line('skirt1'), CORAL, 17, 1);
  torso(g, j);
  head(g, f);
  spear(g, f);
  hand(g, j, j.far.end, true);
  arm(g, j.near, false);
  shoulder(g, j);
  hand(g, j, j.near.end, false);
}

export const painted = { name: 'Sunpainted', build, chains, draw, over: splash, rim: [{ x: -2.2, y: 2, color: '#ffe9b0', alpha: 0.75 }], shade: ['rgba(20,24,80,0)', 'rgba(14,20,74,0.34)'] };
