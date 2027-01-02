// Style 2, "Moonlit ink". A tall, lean shadow, painted with a wet brush by the light of the moon. Nearly everything is
// black. Only edges burn in the blue of the water, the bone is pale, and one long scarf is red.
import { clamp, ease, turned } from './rig.js';
import { blinkOf, blowOf, chestAt, fistForms, footForm, headAt, hipAt, lagOf, spearAt } from './body.js';
import { at, between, blendOf, bristles, brushed, crescent, css, curve, form, halo, inner, inside, luck, muscle, oval, ribbon, shine, sprite, stroke, textured } from './paint.js';

const [NIGHT, INK, EDGE, RED] = ['#1b2547', '#070812', '#5fd0ff', '#d3303a'];
const HEAD = 0.92;
const build = { leg: 98, foot: 20, ankle: 9, torso: 62, shoulders: 50, hips: 32, arm: 84, neck: 6 };
const head = headAt(HEAD);

/** Black, with a little night in it, and an edge of light that is cut with a knife. */
function ink(g, s, { from = NIGHT, edge = EDGE, light = 1, width = 1, paint, drop = true } = {}) {
  if (drop) { g.save(); g.globalCompositeOperation = 'source-atop'; g.lineWidth = 3.4; g.strokeStyle = '#020207'; g.stroke(s.path); g.restore(); }
  const [x0, y0, x1, y1] = s.box;
  g.fillStyle = blendOf(g, [x1, y0, x0 + (x1 - x0) * 0.25, y1], [from, INK, INK]);
  g.fill(s.path);
  inside(g, s, () => {
    textured(g, bristles(g, { seed: 9, count: 700, long: 60, width: 2, alpha: 0.3 }), { origin: [x0, y0], turn: 1.2, scale: 0.35, mode: 'overlay', box: s.box });
    paint?.();
    if (light > 0) {
      crescent(g, s, -3.4 * width, 2.6 * width, css('#2b62b8', 0.5 * light));
      crescent(g, s, -1.7 * width, 1.3 * width, css(edge, 0.95 * light));
    }
  });
}

const cloakChain = (k) => ({ count: 9, long: [116, 134, 144, 142, 124][k], stiff: 48, drag: 5, weight: 700, wind: 1.5 + k * 0.25, curl: 0.035, bend: 0.34, at: (j) => chestAt(j, [2, -8, -16, -22, -24][k], [2, -3, -4, 0, 9][k]), turn: (j) => Math.PI / 2 + 0.08 + k * 0.23 + j.lean * 0.4 });
const skirt = (x, turn, long) => ({ count: 7, long, stiff: 70, drag: 7, weight: 900, wind: 0.9, bend: 0.3, at: (j) => hipAt(j, x, 0), turn: (j) => Math.PI / 2 + turn + j.hipLean });
const scarf = (long, turn, wind) => ({ count: 13, long, stiff: 26, drag: 3.4, weight: 300, wind, bend: 0.42, at: (j) => chestAt(j, -12, -9), turn: () => turn });
const chains = {
  ...Object.fromEntries([0, 1, 2, 3, 4].map((k) => [`cloak${k}`, cloakChain(k)])),
  skirt0: skirt(-9, 0.2, 74), skirt1: skirt(3, 0, 84), skirt2: skirt(11, -0.16, 66),
  scarf0: scarf(178, 2.95, 3.4), scarf1: scarf(140, 2.7, 3),
  crest: { count: 4, long: 60, stiff: 260, drag: 11, weight: 0, wind: 0.4, bend: 0.14, at: (j) => head(j, -14, -50), turn: (j) => -2.4 + j.head },
};

function cloak(g, f) {
  const lines = [0, 1, 2, 3, 4].map((k) => f.line(`cloak${k}`));
  const across = (q, n) => { const k = Math.min(3, Math.floor(q)); return between(lines[k][n], lines[k + 1][n], q - k); };
  // The hem dissolves into strokes of a dry brush.
  for (let i = 0; i < 30; i++) {
    const q = (i / 29) * 4;
    const more = 1.1 + luck(i) * 1.5;
    const line = [3, 5, 7, 8].map((n) => across(q, n));
    const [a, b] = [line[2], line[3]];
    line.push([b[0] + (b[0] - a[0]) * more, b[1] + (b[1] - a[1]) * more + luck(i * 3) * 4]);
    g.fillStyle = css(i % 6 === 2 ? '#25427c' : INK, 0.96);
    g.fill(ribbon(line, [14, 13, 9 + luck(i * 7) * 5, 4 + luck(i * 5) * 5, 0.4]).path);
  }
  const body = form([chestAt(f.joints, 6, -8), lines[0][1], lines[0][3], lines[0][5], lines[0][7], across(0.5, 7), across(1, 8), across(1.5, 7), across(2, 8), across(2.5, 7), across(3, 8), across(3.5, 7), lines[4][8], lines[4][6], lines[4][4], lines[4][2], lines[4][1], chestAt(f.joints, -26, -2)]);
  ink(g, body, {
    drop: false, from: '#24365f',
    paint: () => {
      for (const q of [0.45, 0.95, 1.4, 1.9, 2.4, 2.85, 3.4]) {
        const fold = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => across(q, n));
        brushed(g, fold, css('#000004', 0.85), 13, 0.8);
        brushed(g, fold.map(([x, y]) => [x + 5, y - 1]), css('#3a64a8', 0.5), 3.4, 0.9);
      }
    },
  });
  // Moonlight along the back edge.
  brushed(g, lines[4].slice(1), css(EDGE, 0.9), 2.6, 0.7);
  brushed(g, lines[4].slice(2).map(([x, y]) => [x + 5, y + 1]), css('#2f6cc4', 0.7), 3, 0.8);
}

function leg(g, l, isFar) {
  const { from, joint, end } = l;
  const light = isFar ? 0.35 : 1;
  const { shape } = footForm(l, build, { thick: 0.9, toe: 1.15 });
  ink(g, shape, { light });
  ink(g, muscle(joint, end, [[-0.05, 6, 7], [0.24, 9.6, 5.6], [0.52, 7, 5], [0.82, 4.4, 4.4], [1.04, 5, 5]]), { light });
  // Wraps are only hinted at.
  for (let i = 0; i < 5; i++) { const [x, y] = between(joint, end, 0.36 + i * 0.13); at(g, [x, y], Math.atan2(end[1] - joint[1], end[0] - joint[0]), () => { brushed(g, [[-1, -6], [1, 0], [-1.4, 7]], css('#8fb7dc', isFar ? 0.3 : 0.75), 1.9, 0.5); }); }
  ink(g, muscle(from, joint, [[-0.06, 9, 11], [0.25, 11, 11.4], [0.6, 8.6, 8.8], [0.94, 6.6, 7.4], [1.06, 5, 6]]), { light });
  if (!isFar) at(g, joint, 0.1, () => { ink(g, form([[-6, -8], [4, -11], [9, -2], [6, 9], [-1, 13, 1], [-6, 6]]), { from: '#8fa4c0', light: 1 }); });
}

function torso(g, j) {
  at(g, j.hip, j.hipLean + j.lean * 0.25, () => {
    ink(g, form([[-20, -66], [0, -71], [20, -66], [20, -44], [13, -20], [16, 6], [0, 12], [-16, 6], [-13, -20], [-20, -44]]), {
      width: 1.3, from: '#25365f',
      paint: () => {
        // Cloth that crosses over the chest, and ribs of bone beneath.
        brushed(g, [[-24, -62], [-4, -40], [16, -20]], '#02020a', 11); brushed(g, [[-22, -66], [0, -43], [18, -25]], css('#6f96cc', 0.8), 2);
        for (let i = 0; i < 4; i++) { const y = -52 + i * 8; brushed(g, [[17, y - 4], [8, y], [2, y + 5]], css('#cfe2f0', 0.85), 2.8, 0.7); }
      },
    });
    for (const [y, c, w] of [[-8, '#0a0a16', 9], [-10.5, '#9cb6d0', 1.8], [-4.4, RED, 2.4]]) brushed(g, [[-16, y - 1], [0, y + 3], [16, y - 1]], c, w, 0.2);
    ink(g, form([[2, -14, 1], [12, -12], [15, -4], [9, 5, 1], [1, -2]]), { from: '#dbe9f4', light: 1 });
  }, 0.84 + clamp(j.yaw) * 0.16, 1);
}

function strip(g, line, w, red) {
  for (const k of [-0.4, 0.05, 0.45]) {
    const more = line.map(([x, y], i) => [x + k * w * (1 + i * 0.1), y + (i === line.length - 1 ? 8 * (0.5 - Math.abs(k)) : 0)]);
    g.fillStyle = INK; g.fill(ribbon(more, [w * 0.7, w * 0.75, w * 0.7, w * 0.66, w * 0.56, w * 0.36, 0.5]).path);
  }
  brushed(g, line.map(([x, y]) => [x + w * 0.55, y]), css(EDGE, 0.85), 1.9);
  brushed(g, line.map(([x, y]) => [x - w * 0.1, y]), css('#2f4f8c', 0.8), 2.4);
  if (red) brushed(g, line.slice(2).map(([x, y]) => [x + w * 0.2, y]), css(RED, 0.9), 2.8);
}

function arm(g, l, isFar) {
  const { from, joint, end } = l;
  const light = isFar ? 0.3 : 1;
  ink(g, muscle(from, joint, [[-0.14, 7, 8], [0.14, 9.4, 8.8], [0.45, 8, 7.4], [0.82, 5.6, 6], [1.06, 4.6, 5]]), { light });
  ink(g, muscle(joint, end, [[-0.05, 5.6, 5.8], [0.24, 7.6, 6.6], [0.6, 5.6, 5.2], [1, 4, 4]]), { light });
  const turn = Math.atan2(end[1] - joint[1], end[0] - joint[0]);
  at(g, joint, turn, () => { for (const [x, c] of [[11, '#a9c4de'], [16, '#a9c4de'], [21, '#a9c4de'], [26, '#a9c4de'], [34, RED]]) brushed(g, [[x, -7.4], [x + 2.6, 0], [x - 1, 7.6]], css(c, isFar ? 0.3 : 0.85), 2.2, 0.5); });
}

function pauldron(g, j) {
  const turn = Math.atan2(j.near.joint[1] - j.near.from[1], j.near.joint[0] - j.near.from[0]) - Math.PI / 2;
  at(g, j.near.from, clamp(turn * 0.45, -0.4, 0.55), () => {
    // The ribs of something large, one over the other like feathers.
    for (const [y, w] of [[13, 10], [5, 13], [-4, 15]]) ink(g, form([[-w - 7, y - 2, 1], [-w * 0.5, y - 9], [w * 0.4, y - 10], [w, y - 3], [w * 0.8, y + 6], [0, y + 9], [-w * 0.7, y + 5]]), { from: '#c4d6e6', width: 0.8, paint: () => { for (let i = 0; i < 4; i++) brushed(g, [[-2 + i * 4, y - 9], [-4 + i * 4, y], [-7 + i * 4, y + 7]], css('#05060e', 0.7), 1.3); } });
  });
}

function spear(g, f) {
  const { at: hold, turn } = f.joints.spear;
  at(g, hold, turn, () => {
    sprite(g, 'ink-spear', [-110, -60, 236, 60], (s) => {
      ink(s, ribbon([[-104, 0], [0, -0.6], [130, 0]], [3, 6.4, 6]), { width: 0.7, drop: false });
      for (const x of [-64, -58, -52, 34, 40, 46]) brushed(s, [[x - 1, -4.4], [x + 1, 0], [x - 1, 4.4]], '#a9c4de', 2, 0.4);
      for (const x of [24, 29, 106, 112, 118]) brushed(s, [[x - 1, -5], [x + 1, 0], [x - 1, 5]], RED, 2.8, 0.4);
      halo(s, 168, 0, 44, '#2f9dff', 0.85);
      // A blade like a thin moon with a hook at its back.
      const blade = form([[118, 0, 1], [126, -9], [120, -22], [110, -32, 1], [132, -25], [146, -13], [176, -9], [220, 2, 1], [182, 7], [150, 9], [132, 8]]);
      s.save(); s.shadowColor = '#38b6ff'; s.shadowBlur = 34; s.fillStyle = '#0d2c66'; s.fill(blade.path); s.restore();
      inside(s, blade, () => {
        s.fillStyle = blendOf(s, [150, 12, 156, -16], ['#04102e', '#123f8c', '#59c9ff', '#ffffff']); s.fillRect(100, -40, 130, 60);
        brushed(s, [[122, 3], [160, 3], [214, 2]], '#020512', 5); brushed(s, [[128, -1], [164, -1.6], [216, 1]], '#ffffff', 1.7);
        for (let i = 0; i < 9; i++) brushed(s, [[132 + i * 8, 1], [136 + i * 8, -4], [142 + i * 8, -12]], css('#06122e', 0.65), 1.2);
        crescent(s, blade, 0.8, 1.6, '#f4fdff');
      });
      brushed(s, [[108, -1], [118, 0], [130, 1]], '#05060e', 13, 0.3);
    }, 4);
    // Water gathers below the blade and falls.
    for (let i = 0; i < 3; i++) { const fall = (f.time * 0.5 + i / 3) % 1; const [dx, dy] = turned([0, 1], -turn); shine(g, oval(136 + i * 24 + dx * fall ** 2 * 70, 8 + dy * fall ** 2 * 70, 1.7 * (1 - fall * 0.6), 3 * (1 - fall * 0.5)), css('#a8ecff', 1 - fall), '#38b6ff', 5); }
  });
}

function hand(g, j, p) {
  at(g, p, j.spear.turn, () => sprite(g, 'ink-fist', [-14, -14, 14, 14], (s) => {
    const { fingers, palm } = fistForms(8, 3.2);
    ink(s, palm, { drop: false, width: 0.6 });
    for (const one of fingers) ink(s, one, { width: 0.45, from: '#34486f' });
  }, 4));
}

function scarves(g, f) {
  for (const [name, w, dark] of [['scarf1', 12, true], ['scarf0', 15, false]]) {
    const line = f.line(name);
    const s = ribbon(line, line.map((_, i) => w * (0.55 + 0.5 * Math.sin((i / 12) * Math.PI)) * (1 + 0.3 * Math.sin(i * 1.3 + f.time * 2)) * (i === 12 ? 0.1 : 1)));
    g.fillStyle = dark ? '#6d1226' : blendOf(g, [...line[0], ...line[12]], ['#f04a46', RED, '#8c1730']); g.fill(s.path);
    inside(g, s, () => {
      brushed(g, line.map(([x, y]) => [x, y + w * 0.3]), css('#2a0614', 0.8), w * 0.55, 0.3);
      if (!dark) brushed(g, line.map(([x, y]) => [x, y - w * 0.28]), css('#ffb3a0', 0.9), 1.8);
      textured(g, bristles(g, { seed: 9, count: 700, long: 60, width: 2, alpha: 0.3 }), { origin: line[0], turn: 3, scale: 0.4, mode: 'overlay', box: s.box });
    });
    // Loose threads of wet ink at the end.
    const [a, b] = [line[10], line[12]];
    for (let i = 0; i < 4; i++) brushed(g, [a, b, [b[0] + (b[0] - a[0]) * (0.6 + luck(i) * 0.9), b[1] + (b[1] - a[1]) * 0.7 + (i - 1.5) * 7]], dark ? '#6d1226' : RED, 3.4, 0.8);
  }
}

function skull(g, f) {
  const j = f.joints;
  const lag = lagOf(f, 'crest', -2.4, HEAD);
  at(g, j.neck, j.head, () => {
    // A crest like torn sails.
    for (const [x, y, k, w] of [[-62, -14, 0.8, 15], [-80, -42, 1, 17], [-78, -74, 1, 17], [-50, -104, 0.9, 15]]) {
      const tip = [x + lag[0] * k, y + lag[1] * k];
      const spine = [[-14, -46], between([-14, -46], [tip[0] + 4, tip[1] - 7], 0.55), tip];
      g.fillStyle = INK; g.fill(ribbon(spine, [w * 1.5, w, 0.5]).path);
      brushed(g, spine.map(([a, b]) => [a + 2, b - w * 0.22]), css('#2f6cc4', 0.9), 4.6); brushed(g, spine.map(([a, b]) => [a + 2, b - w * 0.34]), css(EDGE), 1.9);
    }
    sprite(g, 'ink-head', [-60, -215, 165, 30], (s) => {
      ink(s, form([[-22, 6], [-34, -12], [-36, -40], [-25, -64], [-2, -74], [20, -66], [31, -44], [29, -20], [17, -3], [2, 6]]), {
        width: 1.5, paint: () => { for (const [x, w] of [[-26, 5], [-17, 7]]) { brushed(s, [[x + 16, -72], [x, -46], [x - 1, -16], [x + 8, 6]], '#010108', w); brushed(s, [[x + 20, -72], [x + 5, -46], [x + 4, -16], [x + 12, 6]], css('#4c7cc0', 0.7), 1.7); } },
      });
      const hollow = form([[-6, -44], [8, -47], [26, -42], [28, -24], [18, -5], [7, 2, 1], [-7, -11], [-12, -28]]);
      s.fillStyle = '#010106'; s.fill(hollow.path);
      // The horn is the moon itself.
      const spine = [[10, -64], [50, -76], [88, -106], [104, -150], [100, -182]];
      const horn = ribbon(spine, [20, 17, 12, 6, 0.6], 14);
      halo(s, 92, -140, 60, '#3a9dff', 0.28);
      const pale = (shape, paint) => {
        s.fillStyle = blendOf(s, [shape.box[2], shape.box[1], shape.box[0], shape.box[3]], ['#ffffff', '#dfeefa', '#9db4cf', '#4d5f86']); s.fill(shape.path);
        inside(s, shape, () => { textured(s, bristles(s, { seed: 4, count: 500, long: 50, width: 1.5, alpha: 0.35 }), { turn: -0.3, scale: 0.4, mode: 'multiply', alpha: 0.5, box: shape.box }); paint(); });
        s.lineWidth = 1.5; s.strokeStyle = INK; s.stroke(shape.path);
      };
      pale(horn, () => {
        const line = curve(spine, 14);
        brushed(s, line.filter((_, i) => i % 4 === 0).map(([x, y], i) => [x + 2 + i * 0.25, y + 6.5 - i * 0.2]), css('#0a1024', 0.92), 7.5, 0.5);
        for (let i = 3; i < line.length - 4; i += 3) { const [[x, y], [nx, ny]] = [line[i], line[i + 1]]; const w = 10 * (1 - i / line.length) + 1; at(s, [x, y], Math.atan2(ny - y, nx - x) + 0.5, () => { brushed(s, [[1, w * 1.1], [-1, 0], [0, -w * 0.5]], css('#0b1228', 0.9), 1.5); }); }
      });
      brushed(s, [[13, -76], [17, -65], [15, -54]], RED, 4, 0.3); brushed(s, [[21, -77], [24, -66], [22, -57]], '#0a0a16', 3, 0.3);
      for (const [x, y, w, l] of [[20, -32, 3, 9], [28, -31, 3.2, 13], [37, -31, 3, 10], [46, -32, 3.6, 17], [56, -34, 3, 10], [65, -36, 3, 13]]) pale(form([[x - w, y - 3], [x + w, y - 3], [x + w * 0.4, y + l * 0.5], [x - 2, y + l, 1], [x - w * 0.9, y + l * 0.5]]), () => { brushed(s, [[x - w, y - 2], [x - 2, y + l]], css(INK, 0.8), 2); });
      const face = form([[-20, -43], [-18, -60], [-4, -72], [14, -74], [32, -67], [50, -59], [66, -52], [80, -42], [78, -35], [64, -32], [48, -32], [34, -30], [22, -32], [8, -35], [-6, -35]]);
      pale(face, () => {
        // Half of it is lost in the dark.
        s.fillStyle = css('#0a1126', 0.94); s.fill(form([[-24, -60], [-14, -50], [0, -42], [16, -39], [34, -41], [52, -39], [66, -41], [84, -36], [70, -26], [20, -24], [-26, -30]]).path);
        for (let i = 0; i < 15; i++) brushed(s, [[-13 + i * 5.6, -44 + (i % 2)], [-10 + i * 5.6, -49], [-6 + i * 5.6, -54 + luck(i) * 4]], css('#0a1126', 0.85), 1.3);
        for (const p of [[[2, -74], [5, -67], [0, -62], [5, -56]], [[46, -61], [49, -55], [46, -50], [51, -46]], [[5, -67], [-6, -64], [-12, -58]]]) stroke(s, p, INK, 1.3);
        brushed(s, [[39, -66], [45, -56], [42, -46], [46, -36]], RED, 3.4, 0.4);
      });
      s.fillStyle = '#010106'; s.fill(form([[6, -53], [16, -62], [30, -58], [37, -48, 1], [26, -42], [12, -43]]).path);
      brushed(s, [[2, -56], [15, -65], [31, -61], [41, -50]], '#f6fbff', 4); brushed(s, [[2, -53], [15, -62.4], [31, -58], [40, -48]], INK, 1.6);
      s.fillStyle = INK; s.fill(form([[66, -46, 1], [75, -42], [68, -40]]).path);
      // A thin line of moonlight on the hood.
      brushed(s, [[28, -40], [30, -24], [21, -6], [8, 4]], css(EDGE, 0.9), 2);
    }, 4);
    const open = blinkOf(f);
    const rage = f.action === 'attack' ? ease((f.phase - 0.1) / 0.25) * (1 - ease((f.phase - 0.7) / 0.2)) : 0;
    shine(g, oval(23, -51, 2.1), '#f2fdff', '#3fbcff', 8);
    halo(g, 23, -51, 16, '#3fbcff', 0.7);
    for (const [x, w, tilt] of [[1, 7.6, 0.34], [17, 6.6, -0.3]]) at(g, [x, -21], tilt, () => {
      halo(g, 0, 0, 20 + rage * 8, '#2fa8ff', 0.75);
      shine(g, form([[-w, -1.6 * open, 1], [w * 0.3, -1.2 * open], [w, 0.6, 1], [0, 2.3 * open + 0.2]]), '#e9fbff', '#2fa8ff', 6);
    });
    // Light trails from the eyes when it lunges.
    const p = blowOf(f, 0.3);
    if (p !== null) for (const y of [-21, -51]) brushed(g, [[14, y], [-30, y - 2], [-90 * (1 - p * 0.4), y + 5]], css('#7fdcff', 0.8 * (1 - p)), 4.4 * (1 - p), 0.9);
  }, HEAD);
}

/** One stroke of a huge brush, and everything that drips from it. */
function strokeOfInk(g, f) {
  const p = blowOf(f, 0.32);
  if (p === null) return;
  const out = ease(p * 4.5);
  const fade = 1 - ease((p - 0.3) / 0.7);
  at(g, spearAt(f.joints, 0, 0), f.joints.spear.turn, () => {
    const end = 214 + out * 70;
    for (let i = 0; i < 26; i++) {
      const y = (i / 25 - 0.5) * 2;
      const start = -40 + luck(i) * 90 + p * 150 * (0.6 + luck(i * 3) * 0.6);
      const stop = end - 20 - Math.abs(y) ** 1.5 * 100 - luck(i * 7) * 14;
      if (stop - start < 10) continue;
      const bow = (t) => y * 30 * (1 - t ** 3 * 0.85) + Math.sin(t * 4 + i) * 1.5;
      const line = [0, 0.25, 0.5, 0.75, 1].map((t) => [start + (stop - start) * t, bow(t)]);
      const blue = i % 4 === 1;
      brushed(g, line, css(blue ? '#3fb4ff' : i % 7 === 3 ? '#dff6ff' : INK, (blue ? 0.95 : 0.93) * Math.min(1, fade * 1.3)), (blue ? 3.4 : 6.5) * (0.35 + 0.65 * fade), 0.5);
    }
    halo(g, end - 20, 0, 66 * fade + 1, '#58c8ff', 0.85 * fade);
    brushed(g, [[120, 0], [200, 0], [end + 6, 0]], css('#ffffff', fade), 6 * fade, 0.8);
    for (let i = 0; i < 34; i++) {
      const a = (luck(i) - 0.5) * 1.9;
      const far = (30 + luck(i * 3) * 110) * (out * 0.7 + p * 0.5);
      const r = (0.8 + luck(i * 5) ** 2 * 6) * (1 - p * 0.7);
      const [x, y] = [end - 34 + Math.cos(a) * far, Math.sin(a) * far * 0.8 + p * p * 60];
      g.fillStyle = css(i % 3 ? INK : '#56c4ff', fade); g.fill(oval(x, y, r * 1.7, r, a).path);
    }
  });
}

function draw(g, f) {
  const j = f.joints;
  cloak(g, f);
  arm(g, j.far, true);
  leg(g, j.farLeg, true);
  leg(g, j.nearLeg, false);
  strip(g, f.line('skirt0'), 13, false); strip(g, f.line('skirt2'), 12, false); strip(g, f.line('skirt1'), 15, true);
  torso(g, j);
  scarves(g, f);
  skull(g, f);
  // The scarf around the neck.
  const wrap = ribbon([chestAt(j, -18, -12), chestAt(j, -2, -3), chestAt(j, 17, -11)], [13, 16, 11]);
  g.fillStyle = blendOf(g, [...chestAt(j, 18, -18), ...chestAt(j, -18, 0)], ['#f2514c', RED, '#7a1229']); g.fill(wrap.path);
  inside(g, wrap, () => { inner(g, wrap, 3, -5, 6, css('#2a0614', 0.9)); for (const y of [-10, -5]) brushed(g, [chestAt(j, -18, y - 3), chestAt(j, -2, y + 6), chestAt(j, 17, y - 2)], css('#4a0a1c', 0.8), 1.8); });
  spear(g, f);
  hand(g, j, j.far.end);
  arm(g, j.near, false);
  pauldron(g, j);
  hand(g, j, j.near.end);
}

/** Wisps of night that rise from the cloak. */
function wisps(g, f) {
  const [x, y] = f.line('cloak2').at(-1);
  for (let i = 0; i < 7; i++) {
    const up = (f.time * 0.4 + luck(i) + i / 7) % 1;
    const a = [x - 14 + luck(i * 3) * 46 - up * 40, y + 12 - up * 34];
    brushed(g, [a, [a[0] - 12, a[1] - 5 + Math.sin(f.time * 2 + i) * 4], [a[0] - 27, a[1] - 3]], css(i % 3 ? INK : '#3a7fd0', 0.85 * Math.sin(up * Math.PI)), 5 * (1 - up), 0.8);
  }
}

export const inked = { name: 'Moonlit ink', build, chains, draw, under: wisps, over: strokeOfInk, outline: [{ width: 1.3, color: '#04040b' }], rim: [{ x: -1.5, y: 1.3, color: '#8fe4ff', alpha: 0.85 }] };
