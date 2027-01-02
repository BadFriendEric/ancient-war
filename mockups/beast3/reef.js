// Style 4, "Reef spirit". Not a person in a cloak any more: the tide itself has put on a skull. A body of deep water
// that you can see into, bones of light, a cloak like a jellyfish, and horns of living coral.
import { clamp, ease } from './rig.js';
import { blinkOf, blowOf, chestAt, fistForms, footForm, headAt, hipAt, lagOf, spearAt } from './body.js';
import { at, between, blendOf, brushed, css, curve, form, halo, inner, inside, luck, mix, muscle, oval, ribbon, shine, sprite, stroke } from './paint.js';

const [AQUA, PINK, GOLD, PALE] = ['#4ff2e6', '#ff6ec7', '#ffd98a', '#e6fffb'];
const HEAD = 1.04;
const build = { leg: 82, foot: 20, ankle: 9, torso: 56, shoulders: 48, hips: 32, arm: 80, neck: 4 };
const head = headAt(HEAD);

/** Deep water with light caught along its edges. */
function water(g, s, { top = '#1fa7c4', mid = '#14508f', low = '#2a1f6e', edge = AQUA, alpha = 0.95, size = 1, paint, dim = 1 } = {}) {
  const [x0, y0, x1, y1] = s.box;
  g.save(); g.globalAlpha *= alpha; g.fillStyle = blendOf(g, [x1, y0, x0, y1], [top, mid, low]); g.fill(s.path); g.restore();
  inside(g, s, () => {
    paint?.();
    inner(g, s, 0, 0, 9 * size, css(edge, 0.62 * dim));
    inner(g, s, -2 * size, 2 * size, 3 * size, css(PALE, 0.85 * dim));
    inner(g, s, 1.4 * size, -1 * size, 2 * size, css(PINK, 0.5 * dim));
  });
}

/** Small lights along a line, as on a fish of the deep. */
function lights(g, points, { color = AQUA, r = 1.7, time = 0, every = 2 } = {}) {
  curve(points, 4).forEach(([x, y], i) => {
    if (i % every) return;
    const on = 0.45 + 0.55 * Math.sin(time * Math.PI * 2 - i * 0.5) ** 2;
    halo(g, x, y, r * 4.4, color, 0.6 * on);
    g.fillStyle = css(PALE, 0.5 + 0.5 * on); g.fill(oval(x, y, r * (0.7 + 0.3 * on)).path);
  });
}

/** A bone of light inside a limb. */
function bone(g, a, b, w, color = '#bffcff', alpha = 0.8) {
  g.save(); g.globalAlpha *= alpha; g.shadowColor = AQUA; g.shadowBlur = 14;
  g.fillStyle = color;
  g.fill(ribbon([a, between(a, b, 0.2), between(a, b, 0.5), between(a, b, 0.8), b], [w * 1.7, w * 0.9, w * 0.66, w * 0.9, w * 1.7]).path);
  g.restore();
}

const bell = (k) => ({ count: 7, long: [70, 84, 90, 86, 68][k], stiff: 60, drag: 7, weight: 480, wind: 1.2, curl: 0.05, bend: 0.3, at: (j) => chestAt(j, [6, -7, -16, -22, -24][k], [0, -5, -5, 0, 9][k]), turn: (j) => Math.PI / 2 + 0.02 + k * 0.27 + j.lean * 0.4 });
const arms = (k) => ({ count: 11, long: 92 + luck(k) * 60, stiff: 18, drag: 5, weight: 220, wind: 1.7 + luck(k * 3), bend: 0.5, at: (j) => chestAt(j, -8 - k * 3.2, 50 - k * 2), turn: (j) => Math.PI / 2 + 0.3 + k * 0.19 + j.lean * 0.3 });
const strip = (x, turn, long) => ({ count: 8, long, stiff: 46, drag: 7, weight: 420, wind: 1, bend: 0.34, at: (j) => hipAt(j, x, 0), turn: (j) => Math.PI / 2 + turn + j.hipLean });
const chains = {
  ...Object.fromEntries([0, 1, 2, 3, 4].map((k) => [`bell${k}`, bell(k)])),
  ...Object.fromEntries([0, 1, 2, 3, 4, 5].map((k) => [`arm${k}`, arms(k)])),
  strip0: strip(-12, 0.24, 62), strip1: strip(0, 0.02, 74), strip2: strip(12, -0.2, 58),
  crest: { count: 4, long: 58, stiff: 190, drag: 10, weight: 0, wind: 0.6, bend: 0.2, at: (j) => head(j, -16, -50), turn: (j) => -2.3 + j.head },
  swirl: { count: 9, long: 70, stiff: 26, drag: 4.5, weight: 260, wind: 1.6, bend: 0.5, at: (j) => spearAt(j, 110, 3), turn: () => 2.5 },
};

function tendrils(g, f) {
  for (let k = 0; k < 6; k++) {
    const l = f.line(`arm${k}`);
    const color = k % 2 ? PINK : AQUA;
    g.save(); g.shadowColor = color; g.shadowBlur = 14;
    g.fillStyle = css(mix(color, '#3a2a90', 0.3), 0.8); g.fill(ribbon(l, l.map((_, i) => 5.6 * (1 - i / 11) + 0.9 * Math.sin(i * 2 + f.time * 3))).path); g.restore();
    brushed(g, l, css(PALE, 0.75), 1.5);
    halo(g, ...l.at(-1), 10, color, 0.9);
    g.fillStyle = PALE; g.fill(oval(...l.at(-1), 1.8).path);
  }
}

function cloak(g, f) {
  const l = [0, 1, 2, 3, 4].map((k) => f.line(`bell${k}`));
  const across = (q, n) => { const k = Math.min(3, Math.floor(q)); return between(l[k][n], l[k + 1][n], q - k); };
  // Its hem breathes like a jellyfish.
  const hem = Array.from({ length: 17 }, (_, i) => { const q = (i / 16) * 4; const [a, b] = [across(q, 5), across(q, 6)]; const k = (i % 2 ? 1.5 : 0.7) + 0.2 * Math.sin(f.time * Math.PI + i); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; });
  const s = form([chestAt(f.joints, 8, -8), l[0][2], l[0][4], ...hem, l[4][4], l[4][2], chestAt(f.joints, -27, -2)]);
  const top = chestAt(f.joints, 0, 0);
  const tail = across(2, 6);
  g.fillStyle = blendOf(g, [...top, ...tail], ['#1a4fa0', '#2d3fb0', '#7a3fc0', '#ff7ccc']);
  g.save(); g.globalAlpha = 0.9; g.fill(s.path); g.restore();
  inside(g, s, () => {
    for (let i = 0; i < 9; i++) {
      const q = 0.22 + i * 0.44;
      const rib = [1, 2, 3, 4, 5, 6].map((n) => across(q, n));
      brushed(g, rib, css('#120c48', 0.5), 9); brushed(g, rib.map(([x, y]) => [x + 2.5, y]), css(i % 2 ? '#9ff5ff' : '#ffc4ee', 0.6), 2.4);
    }
    halo(g, ...across(1.6, 3), 38, '#5fd8ff', 0.6);
    for (let i = 0; i < 26; i++) { const p = across(luck(i) * 3.99, 1 + Math.floor(luck(i * 3) * 5)); const on = 0.5 + 0.5 * Math.sin(f.time * Math.PI * 2 * (i % 2 ? 1 : 0.5) + i); halo(g, p[0] + luck(i * 7) * 8, p[1] + luck(i * 9) * 8, 4 + luck(i * 5) * 4, i % 3 ? AQUA : GOLD, 0.35 + on * 0.5); }
    inner(g, s, 0, 0, 12, css('#8ff8ff', 0.7)); inner(g, s, 0, -3, 5, css('#ffd6f2', 0.9));
  });
  stroke(g, hem, css('#ffe6f8', 0.95), 1.8);
}

function leg(g, f, l, isFar) {
  const dim = isFar ? 0.45 : 1;
  const { from, joint, end } = l;
  const deep = isFar ? { top: '#175a8c', mid: '#14356f', low: '#1e1654' } : {};
  const { shape, tip } = footForm(l, build, { toe: 1.3, thick: 0.8 });
  water(g, shape, { ...deep, dim, size: 0.6 });
  water(g, muscle(joint, end, [[-0.05, 6.4, 7], [0.24, 10, 6], [0.52, 7.4, 5.4], [0.84, 4.6, 4.6], [1.04, 5, 5]]), { ...deep, dim, size: 0.7, paint: () => { bone(g, joint, end, 3.4, '#bffcff', dim * 0.8); } });
  water(g, muscle(from, joint, [[-0.06, 9.4, 11.6], [0.25, 12, 11.6], [0.6, 9.2, 9.2], [0.94, 7, 7.6], [1.08, 5, 6]]), { ...deep, dim, paint: () => { bone(g, between(from, joint, 0.12), joint, 4.2, '#bffcff', dim * 0.8); } });
  // A fin at the calf.
  const back = between(joint, end, 0.3);
  const fin = form([back, [back[0] - 15, back[1] + 1, 1], [back[0] - 9, back[1] + 9], [back[0] - 12, back[1] + 18, 1], between(joint, end, 0.75)]);
  g.save(); g.globalAlpha = dim; g.fillStyle = blendOf(g, [back[0] - 16, back[1], back[0], back[1]], [PINK, '#4a3fc0']); g.fill(fin.path); g.restore();
  halo(g, ...joint, 11, GOLD, 0.7 * dim); g.fillStyle = css(mix(GOLD, '#4a3fa0', 1 - dim)); g.fill(oval(joint[0] + 2, joint[1], 3.6).path);
  if (!isFar) lights(g, [tip([8, 3]), tip([16, 5]), tip([22, 7])], { r: 1.1, time: f.time, every: 3 });
}

function torso(g, f) {
  const j = f.joints;
  at(g, j.hip, j.hipLean + j.lean * 0.25, () => {
    water(g, form([[-19, -60], [0, -66], [19, -60], [20, -42], [13, -20], [15, 4], [0, 11], [-15, 4], [-13, -20], [-20, -42]]), {
      size: 1.3, paint: () => {
        // A heart of light behind ribs.
        const beat = 1 + 0.16 * Math.sin(f.time * Math.PI * 2) ** 8;
        halo(g, 3, -42, 27 * beat, GOLD, 0.9); halo(g, 3, -42, 12 * beat, '#ffffff', 1);
        for (const y of [-54, -46, -38, -30]) for (const side of [-1, 1]) brushed(g, [[3, y], [3 + side * 9, y - 1], [3 + side * 14, y + 6]], css('#d6fffb', 0.85), 2.6, 0.7);
        bone(g, [2, -62], [1, 2], 2.8, '#d6fffb', 0.9);
      },
    });
    // Shells and pearls instead of a belt.
    for (let i = 0; i < 9; i++) { const k = i / 8 - 0.5; const [x, y] = [k * 33, -3 + (0.25 - k * k) * 14]; const r = i % 2 ? 2.6 : 3.7; halo(g, x, y, r * 2.6, i % 2 ? PINK : AQUA, 0.6); g.fillStyle = blendOf(g, [x + r, y - r, x - r, y + r], ['#ffffff', i % 2 ? '#ffc4e6' : '#bff3f0', '#6a5fb8']); g.fill(oval(x, y, r).path); }
  }, 0.84 + clamp(j.yaw) * 0.16, 1);
}

function weed(g, line, a, b, w) {
  const edge = line.map((_, i) => w * (0.6 + 0.5 * Math.sin((i / (line.length - 1)) * Math.PI * 0.9 + 0.3)) * (i === line.length - 1 ? 0.05 : 1) * (1 + 0.16 * Math.sin(i * 2.6)));
  const s = ribbon(line, edge);
  g.save(); g.globalAlpha = 0.92; g.fillStyle = blendOf(g, [...line[0], ...line.at(-1)], [a, b]); g.fill(s.path); g.restore();
  inside(g, s, () => { inner(g, s, 0, 0, 6, css(PALE, 0.6)); brushed(g, line, css('#ffffff', 0.7), 1.8); });
}

function arm(g, f, l, isFar) {
  const dim = isFar ? 0.4 : 1;
  const deep = isFar ? { top: '#175a8c', mid: '#14356f', low: '#1e1654' } : {};
  const { from, joint, end } = l;
  const turn = Math.atan2(end[1] - joint[1], end[0] - joint[0]);
  at(g, joint, turn, () => { const fin = form([[4, 3], [2, 17, 1], [13, 11], [15, 19, 1], [23, 9], [28, 12, 1], [30, 2]]); g.save(); g.globalAlpha = dim; g.fillStyle = blendOf(g, [0, 18, 10, 0], [PINK, '#5b46cc']); g.fill(fin.path); g.restore(); if (!isFar) for (const x of [6, 15, 24]) brushed(g, [[x, 2], [x - 1, 8], [x + 1, 14]], css('#ffe2f6', 0.7), 1.3); });
  water(g, muscle(joint, end, [[-0.05, 5.8, 5.8], [0.24, 8, 6.8], [0.6, 5.8, 5.4], [1, 4.2, 4.2]]), { ...deep, dim, size: 0.6, paint: () => { bone(g, joint, end, 3, '#bffcff', dim * 0.8); } });
  water(g, muscle(from, joint, [[-0.14, 7, 8], [0.14, 9.4, 9], [0.45, 8.2, 7.6], [0.82, 5.8, 6.2], [1.06, 4.8, 5.2]]), { ...deep, dim, size: 0.7, paint: () => { bone(g, from, joint, 3.2, '#bffcff', dim * 0.8); } });
  if (!isFar) lights(g, [between(from, joint, 0.3), joint, between(joint, end, 0.7)], { r: 1.2, time: f.time, every: 2 });
}

/** Coral that branches again and again. */
function coral(g, [x, y], turn, long, w, depth, seed) {
  const end = [x + Math.cos(turn) * long, y + Math.sin(turn) * long];
  const bow = between([x, y], end, 0.55);
  const s = ribbon([[x, y], [bow[0] - Math.sin(turn) * long * 0.07, bow[1] + Math.cos(turn) * long * 0.07], end], [w, w * 0.84, w * 0.62]);
  if (depth > 0) for (const [k, side] of [[0.45, 1], [0.72, -1]].slice(0, depth > 1 ? 2 : 1)) coral(g, between([x, y], end, k), turn + side * (0.6 + luck(seed + k) * 0.3), long * (0.5 - k * 0.1), w * 0.6, depth - 1, seed + side * 3 + 5);
  g.fillStyle = blendOf(g, [x, y, ...end], [depth === 3 ? '#fff0e2' : '#ffb0b8', '#ff74a8']); g.fill(s.path);
  inside(g, s, () => { inner(g, s, 3, -2, 5, css('#7a2a8c', 0.75)); inner(g, s, -1.4, 1.2, 2, css('#fff6ea', 0.95)); });
  if (depth > 2) { coral(g, end, turn - 0.1, long * 0.8, w * 0.66, 2, seed + 11); return; }
  halo(g, ...end, w * 1.9, GOLD, 0.95); g.fillStyle = '#fffbe8'; g.fill(oval(...end, w * 0.4).path);
}

function mask(g, f) {
  const j = f.joints;
  const lag = lagOf(f, 'crest', -2.3, HEAD);
  at(g, j.neck, j.head, () => {
    const root = [[-18, -14], [-24, -32], [-20, -50], [-8, -64]];
    const tip = [[-56, 2], [-78, -30], [-74, -70], [-40, -102]].map(([x, y], i) => [x + lag[0] * (0.7 + i * 0.1) + 2 * Math.sin(f.time * Math.PI + i), y + lag[1] * (0.7 + i * 0.1) + 2 * Math.cos(f.time * Math.PI + i)]);
    const dip = (i) => between(between(tip[i], tip[i + 1], 0.5), [-16, -42], 0.3);
    const sail = form([[-8, -4], tip[0], dip(0), tip[1], dip(1), tip[2], dip(2), tip[3], [10, -62]]);
    g.fillStyle = blendOf(g, [-8, -40, -80, -52], ['#1a5fae', '#5a46cf', '#ff7ccc', '#ffd0a8']); g.save(); g.globalAlpha = 0.93; g.fill(sail.path); g.restore();
    inside(g, sail, () => {
      for (let i = 0; i < 4; i++) { halo(g, ...between(root[i], tip[i], 0.72), 15, '#1a1060', 0.75); halo(g, ...between(root[i], tip[i], 0.72), 8, GOLD, 0.95); brushed(g, [root[i], tip[i]], css('#fff0fa', 0.85), 3); }
      for (let i = 0; i < 3; i++) for (const k of [0.25, 0.5, 0.75]) brushed(g, [between(root[i], root[i + 1], k), between(tip[i], tip[i + 1], k)], css('#ffe2f6', 0.3), 1.8);
      inner(g, sail, 0, 0, 7, css('#fff0fa', 0.85));
    });
    sprite(g, 'reef-head', [-60, -170, 140, 24], (s) => {
      // A head of water, darker inside.
      water(s, form([[-20, 3], [-31, -14], [-33, -40], [-22, -62], [-2, -72], [20, -64], [30, -44], [29, -20], [17, -3], [2, 5]]), { top: '#1f8fc0', mid: '#153f88', low: '#2a1f6e', size: 1.3, alpha: 1 });
      const hollow = form([[-8, -44], [8, -48], [26, -42], [28, -24], [18, -7], [4, -3], [-9, -12], [-13, -28]]);
      s.fillStyle = blendOf(s, [10, -46, 8, 0], ['#04041c', '#0a0e3c', '#1a3a86']); s.fill(hollow.path);
      inside(s, hollow, () => { inner(s, hollow, 0, 0, 7, css('#3ad4e8', 0.55)); });
      coral(s, [10, -62], -0.5, 46, 15, 3, 4);
      const pearl = (shape, paint) => {
        s.save(); s.shadowColor = 'rgba(10,8,60,0.8)'; s.shadowBlur = 18; s.shadowOffsetY = 8; s.fillStyle = blendOf(s, [shape.box[2], shape.box[1], shape.box[0], shape.box[3]], ['#ffffff', '#fdf1ff', '#c9f5f4', '#b7a6ec', '#6f5cc0']); s.fill(shape.path); s.restore();
        inside(s, shape, () => { paint?.(); inner(s, shape, 5, -4, 9, css('#5a46b0', 0.7)); inner(s, shape, -2, 2, 3, css('#ffffff', 1)); });
      };
      for (const [x, y, w, l] of [[22, -33, 2.8, 9], [29, -32, 3, 12], [37, -32, 3, 9], [45, -33, 3.4, 15], [54, -35, 3, 9], [62, -37, 3, 12]]) pearl(form([[x - w, y - 3], [x + w, y - 3], [x + w * 0.5, y + l * 0.5], [x - 1.4, y + l, 1], [x - w * 0.9, y + l * 0.5]]));
      pearl(form([[-21, -42], [-19, -60], [-4, -73], [16, -75], [33, -68], [48, -60], [62, -54], [73, -46], [73, -38], [63, -33], [50, -32], [36, -30], [24, -31], [10, -35], [-6, -34]]), () => {
        // The shimmer of a shell.
        for (const [x, y, r, c] of [[-4, -62, 20, '#ffb3e0'], [22, -42, 20, '#8ff5ea'], [48, -52, 18, '#ffe0a0'], [60, -38, 14, '#c0a0ff']]) halo(s, x, y, r, c, 0.75);
        for (let i = 0; i < 6; i++) brushed(s, [[-22 + i * 3, -44 - i * 4], [6 + i * 6, -62 - i * 1.4], [40 + i * 5, -58 + i * 2.6]], css(i % 2 ? '#ffffff' : '#8f7ad8', 0.45), 1.5);
        // Lines that the sea has written.
        for (const p of [[[38, -64], [43, -57], [40, -50], [45, -42]], [[46, -61], [51, -54], [48, -48], [53, -40]]]) { stroke(s, p, css('#19b8cc'), 3); stroke(s, p, '#e2fffb', 1.1); }
        brushed(s, [[-16, -52], [-10, -60], [-2, -58], [-3, -51], [-9, -50]], css('#19b8cc'), 2.4);
      });
      const socket = form([[8, -52], [16, -61], [29, -57], [34, -49], [26, -42], [12, -43]]);
      s.fillStyle = blendOf(s, [10, -58, 30, -42], ['#06041e', '#141048', '#3a2f9c']); s.fill(socket.path);
      pearl(form([[5, -57], [15, -66], [29, -62], [38, -52], [36, -48], [28, -56], [16, -59], [8, -52]]));
      s.fillStyle = css('#1c1250', 0.9); s.fill(form([[61, -49], [69, -45], [63, -42]]).path);
      // Small things live on it.
      for (const [x, y, r, c] of [[-13, -66, 4, PINK], [-6, -73, 5, AQUA], [3, -76, 3.4, GOLD], [-18, -58, 3, GOLD]]) { halo(s, x, y, r * 2.4, c, 0.8); for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; s.fillStyle = css(mix(c, '#ffffff', 0.25)); s.fill(oval(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7, r * 0.42).path); } s.fillStyle = '#ffffff'; s.fill(oval(x, y, r * 0.34).path); }
    }, 4);
    const open = blinkOf(f);
    const rage = f.action === 'attack' ? ease((f.phase - 0.1) / 0.25) * (1 - ease((f.phase - 0.7) / 0.2)) : 0;
    const glow = mix(AQUA, PINK, rage);
    halo(g, 23, -51, 17, glow, 0.9); shine(g, oval(23, -51, 2.8), '#ffffff', css(glow), 8);
    for (const [x, r, tilt] of [[1, 5.4, 0.3], [18, 4.6, -0.26]]) at(g, [x, -24], tilt, () => {
      halo(g, 0, 0, 21, glow, 0.8 + rage * 0.2);
      shine(g, oval(0, 0, r, r * 0.86 * open * (1 - rage * 0.4) + 0.2), css(mix(glow, '#ffffff', 0.35)), css(glow), 7);
      g.fillStyle = '#ffffff'; g.fill(oval(r * 0.15, 0, r * 0.55, r * 0.5 * open * (1 - rage * 0.4)).path);
    });
  }, HEAD);
}

function spear(g, f) {
  const { at: hold, turn } = f.joints.spear;
  weed(g, f.line('swirl'), '#4ff2e6', '#ff7ccc', 9);
  at(g, hold, turn, () => {
    sprite(g, 'reef-spear', [-90, -60, 230, 60], (s) => {
      // A rod of old coral with a vine of light around it.
      const rod = ribbon([[-82, 1], [-40, -1], [0, 0.8], [60, -0.8], [122, 0]], [4, 7.4, 6.4, 7.4, 8]);
      s.fillStyle = blendOf(s, [0, -5, 0, 5], ['#fff0ea', '#f09ab4', '#8a4aa4']); s.fill(rod.path);
      inside(s, rod, () => { for (let i = 0; i < 60; i++) { s.fillStyle = css('#6a2f8c', 0.4); s.fill(oval(-80 + luck(i) * 200, -4 + luck(i * 3) * 8, 0.8 + luck(i * 5)).path); } });
      for (const x of [-60, -34, 30, 84]) { const r = 3.4; halo(s, x, -4, 9, AQUA, 0.8); s.fillStyle = '#d6fffb'; s.fill(oval(x, -4, r * 0.8).path); }
      const vine = Array.from({ length: 40 }, (_, i) => [-70 + i * 4.7, Math.sin(i * 0.9) * 5]);
      for (let i = 0; i < 39; i++) if (Math.cos(i * 0.9 + 0.45) > -0.1) stroke(s, [vine[i], vine[i + 1]], AQUA, 2.2);
      for (const side of [-1, 1]) coral(s, [112, side * 2], side * 0.75, 20, 7, 1, side + 4);
      halo(s, 158, 0, 46, '#3aa8ff', 0.6);
    }, 4);
    // The blade is water that never stops turning.
    const t = f.time * Math.PI * 2;
    const edge = (side) => Array.from({ length: 9 }, (_, i) => { const k = i / 8; return [114 + k * 88, side * (13.5 * Math.sin(Math.min(1, k * 1.15 + 0.1) * Math.PI) ** 0.75 * (1 - k * 0.35) + Math.sin(k * 7 - t + side) * 1.1 * (1 - k))]; });
    const blade = form([...edge(-1), [206, 0, 1], ...edge(1).reverse()]);
    g.save(); g.shadowColor = '#3ad4ff'; g.shadowBlur = 26; g.fillStyle = blendOf(g, [114, 0, 206, 0], ['#3a2fb0', '#1f86dc', '#4ff2e6', '#ffffff']); g.fill(blade.path); g.restore();
    inside(g, blade, () => {
      for (let i = 0; i < 4; i++) { const line = Array.from({ length: 9 }, (_, n) => { const k = n / 8; return [112 + k * 92, Math.sin(k * 6.5 - t + i * 1.57) * 11 * (1 - k * 0.8)]; }); brushed(g, line, css(i % 2 ? '#ffffff' : '#9ffcf4', 0.85), i % 2 ? 2.2 : 4); }
      inner(g, blade, 0, 0, 4, css('#ffffff', 0.95));
    });
  });
}

function hand(g, j, p, isFar) {
  at(g, p, j.spear.turn, () => sprite(g, `reef-fist-${isFar}`, [-14, -14, 14, 14], (s) => {
    const { fingers, palm } = fistForms(8, 3.2);
    const deep = isFar ? { top: '#175a8c', mid: '#14356f', low: '#1e1654', dim: 0.5 } : {};
    water(s, palm, { ...deep, size: 0.5, alpha: 1 });
    for (const one of fingers) water(s, one, { ...deep, size: 0.3, alpha: 1, top: isFar ? '#1a6a9c' : '#3fc8d8' });
  }, 4));
}

/** Small fish that swim around it, behind and in front. */
function shoal(g, f, front) {
  const [cx, cy] = [f.joints.chest[0] - 4, f.joints.chest[1] + 22];
  for (let i = 0; i < 6; i++) {
    const a = f.time * (i % 2 ? 1.05 : 0.8) + i * 1.05;
    if (Math.sin(a) > 0 !== front) continue;
    const r = 62 + luck(i) * 30;
    const [x, y] = [cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.3 + (luck(i * 3) - 0.5) * 90 + Math.sin(f.time * 2 + i) * 4];
    const way = -Math.sin(a);
    const color = [AQUA, PINK, GOLD][i % 3];
    at(g, [x, y], Math.sin(f.time * 2 + i) * 0.15, () => {
      halo(g, 0, 0, 13, color, 0.7);
      const flick = Math.sin(f.time * 11 + i) * 2.4;
      g.fillStyle = css(mix(color, '#ffffff', 0.3)); g.fill(form([[8, 0, 1], [2, -3.4], [-5, -0.8], [-10, -3.6 + flick, 1], [-8.4, flick * 0.5], [-10, 3.6 + flick, 1], [-5, 0.8], [2, 3.4]]).path);
      g.fillStyle = '#14104a'; g.fill(oval(4.6, -0.8, 0.9).path);
    }, Math.abs(way) < 0.25 ? 0.25 * Math.sign(way || 1) : way, 1);
  }
}

/** The thrust becomes a great fish of light. */
function charge(g, f) {
  shoal(g, f, true);
  const p = blowOf(f, 0.34);
  if (p === null) return;
  const out = ease(p * 2.2);
  const fade = 1 - ease((p - 0.35) / 0.65);
  at(g, spearAt(f.joints, 0, 0), f.joints.spear.turn, () => {
    const nose = 186 + out * 92;
    const swim = (k) => Math.sin(k * 6 - p * 16) * 9 * k;
    const spine = Array.from({ length: 9 }, (_, i) => [nose - i * 19, swim(i / 8)]);
    g.save(); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.92 * fade;
    halo(g, nose - 60, 0, 120, '#3ac8ff', 0.6);
    const tail = spine[8];
    g.fillStyle = blendOf(g, [nose, 0, ...tail], ['#ffffff', '#4ff2e6', '#3a6ff0', '#ff6ec7']);
    g.fill(form([between(tail, spine[7], 0.6), [tail[0] - 36, tail[1] - 30, 1], [tail[0] - 20, tail[1]], [tail[0] - 36, tail[1] + 30, 1]]).path);
    for (const side of [-1, 1]) g.fill(form([[nose - 52, side * 14], [nose - 96, side * 48, 1], [nose - 86, side * 16]]).path);
    const body = ribbon(spine, [1, 21, 31, 33, 29, 22, 15, 10, 7]);
    g.fill(body.path);
    inside(g, body, () => { inner(g, body, 0, 0, 9, css('#ffffff', 0.9)); for (let i = 2; i < 8; i++) brushed(g, [[spine[i][0] + 4, spine[i][1] - 14], [spine[i][0] - 5, spine[i][1]], [spine[i][0] + 4, spine[i][1] + 14]], css('#ffffff', 0.8), 2.4); });
    g.fillStyle = '#ffffff'; for (const y of [-6.4]) { halo(g, nose - 23, y, 10, '#ffffff', 1); g.fillStyle = '#1a1060'; g.fill(oval(nose - 23, y, 2.6).path); }
    for (let i = 0; i < 22; i++) { const a = (luck(i) - 0.5) * 2.6; const d = (20 + luck(i * 3) * 110) * (0.3 + p); const [x, y] = [nose - 60 + Math.cos(a) * d, Math.sin(a) * d - p * 20]; const r = 1.6 + luck(i * 5) * 4; g.lineWidth = 1.3; g.strokeStyle = css(i % 3 ? '#c9fffb' : '#ffc4ee', 0.95); g.stroke(oval(x, y, r).path); g.fillStyle = '#ffffff'; g.fill(oval(x + r * 0.35, y - r * 0.35, r * 0.24).path); }
    g.restore();
  });
}

function draw(g, f) {
  const j = f.joints;
  tendrils(g, f);
  cloak(g, f);
  arm(g, f, j.far, true);
  leg(g, f, j.farLeg, true);
  leg(g, f, j.nearLeg, false);
  weed(g, f.line('strip0'), '#1fa7c4', '#7a5cf0', 13); weed(g, f.line('strip2'), '#1fa7c4', '#7a5cf0', 12); weed(g, f.line('strip1'), '#ff6ec7', '#ffd0a0', 15);
  torso(g, f);
  mask(g, f);
  spear(g, f);
  hand(g, j, j.far.end, true);
  arm(g, f, j.near, false);
  at(g, j.near.from, 0, () => sprite(g, 'reef-shell', [-24, -24, 24, 24], (s) => {
    // A nautilus on the shoulder.
    const shell = form([[-15, 4], [-13, -10], [0, -16], [13, -10], [16, 3], [9, 13], [-4, 14]]);
    s.fillStyle = blendOf(s, [14, -14, -14, 14], ['#ffffff', '#ffd6ea', '#d09ae0', '#5a46b8']); s.fill(shell.path);
    inside(s, shell, () => { for (let i = 0; i < 9; i++) { const a = -2.9 + i * 0.5; brushed(s, [[2, 2], [2 + Math.cos(a) * 9, 2 + Math.sin(a) * 9], [2 + Math.cos(a + 0.4) * 19, 2 + Math.sin(a + 0.4) * 19]], css('#e0588c', 0.85), 2.8); } inner(s, shell, 5, -4, 8, css('#3a2a90', 0.7)); inner(s, shell, -2, 2, 3, css('#ffffff', 0.95)); });
    halo(s, 2, 2, 9, GOLD, 0.9);
  }, 4));
  hand(g, j, j.near.end, false);
}

function under(g, f) {
  halo(g, f.joints.hip[0] - 10, -120, 165, '#2a6fe0', 0.22);
  shoal(g, f, false);
}

export const reef = { name: 'Reef spirit', build, chains, draw, under, over: charge, outline: [{ width: 1.1, color: 'rgba(24,18,92,0.75)' }], rim: [{ x: -1.6, y: 1.6, color: '#d8fffa', alpha: 0.8 }] };
