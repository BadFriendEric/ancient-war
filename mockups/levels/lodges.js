// The Ember Dancer's lodge at each level, in the same three directions. About 300 wide, like today's.
import { blob, disc, mix, Pen, poly, tube } from '../../src/render/drawings/draw.ts';
import { BONE, HIDE, HOLLOW, ROCK, WOOD } from '../../src/render/drawings/drawFigure.ts';
import { CHAR, crescent, EARTH, FIRE, skull } from './dancer.js';

const lit = { glow: true };
const bright = { bright: true };
const GOLD = '#f2c14a';
const TAU = Math.PI * 2;

function tent(pen, { w = 1, h = 1, main = FIRE.main, flap = EARTH.main, ribs = 4, door = true }) {
  const p = (list) => list.map(([x, y]) => [x * w, y > 0 ? y : y * h]);
  pen.fill(blob(p([[-150, 8], [-136, -84], [-74, -168], [10, -196], [92, -160], [142, -80], [152, 8]]), 7), main);
  pen.fill(poly(p([[-112, -92], [-72, -112], [-58, -70], [-98, -52]])), mix(main, HIDE, 0.55));
  pen.fill(poly(p([[72, -128], [112, -98], [96, -64], [62, -88]])), mix(main, '#ffffff', 0.16));
  pen.fill(poly(p([[-150, 8], [-141, -62], [-96, -40], [-84, 8], [-104, -4], [-118, 8]])), flap);
  pen.fill(poly(p([[152, 8], [143, -62], [98, -40], [86, 8], [106, -4], [120, 8]])), flap);
  const all = [[-84, -216, -26], [92, -212, 26], [-128, -150, -20], [134, -146, 22]];
  for (const [x, top, lean] of all.slice(0, ribs)) pen.fill(tube(p([[x, 10], [x * 1.12, top * 0.55], [x * 0.86, top * 0.95], [x * 0.55 - lean, top * 1.14]]), [19, 17, 13, 3]), BONE, bright);
  if (door) doorway(pen, 1);
}

function doorway(pen, s) {
  const p = (list) => poly(list.map(([x, y]) => [x * s, y > 0 ? y : y * s]));
  pen.fill(p([[-50, 10], [-44, -66], [0, -88], [46, -66], [52, 10]]), HOLLOW, lit);
  pen.fill(p([[-32, 10], [-28, -48], [0, -64], [30, -48], [34, 10]]), FIRE.glow[2], lit);
  pen.fill(p([[-18, 10], [-15, -32], [0, -42], [17, -32], [20, 10]]), FIRE.glow[1], lit);
}

const ground = (pen, w) => pen.fill(disc(0, 6, w, 24), '#1a1626', lit);
const earsOn = (pen, sway, s = 1) => {
  pen.fill(poly([[-26, -44], [-30 + sway(0) * 0.4, -50 - 44 * s], [1, -50]]), FIRE.deep);
  pen.fill(poly([[-4, -50], [6 + sway(1) * 0.4, -56 - 46 * s], [23, -56]]), FIRE.main);
};
const head = (pen, at, scale, paint) => pen.at(at, 0, paint, scale);

const beast = (pen, level, time, sway) => {
  ground(pen, [150, 178, 196][level - 1]);
  if (level === 1) {
    tent(pen, { w: 0.86, h: 0.82, ribs: 2 });
    head(pen, [-20, -52], 1.35, () => { earsOn(pen, sway, 0.8); skull(pen, { long: 0.72, eyes: true }); });
    return;
  }
  if (level === 3) {
    // Tails of fire, and flames all along the back of the hide.
    [[-196, -196], [-214, -112]].forEach(([x, y], i) => {
      pen.flame([x + sway(i) + 6, y + 18], 58, 92, time + i * 0.5, FIRE.glow, -12);
      pen.fill(tube([[-110, -20], [-176, -30], [x * 1.02, y * 0.6], [x + sway(i), y]], [30, 38, 32, 9]), i ? FIRE.main : FIRE.deep);
      pen.fill(tube([[x * 0.98, y * 0.52], [x * 1.01, y * 0.64]], [36, 34]), EARTH.main);
    });
    [[-96, -196], [-34, -236], [104, -204]].forEach(([x, y], i) => pen.flame([x, y + 24], 74, 98, time + i * 0.33, FIRE.glow, -14));
  }
  tent(pen, { h: level === 3 ? 1.18 : 1.05, w: level === 3 ? 1.06 : 1, ribs: 4, door: level === 2 });
  const s = level === 2 ? 1.75 : 2.5;
  head(pen, level === 2 ? [-26, -74] : [-36, -84], s, () => {
    pen.flame([-20, -36], level === 2 ? 54 : 58, level === 2 ? 62 : 74, time, FIRE.glow, -28);
    earsOn(pen, sway);
    const h = level === 2 ? 0.75 : 0.95;
    for (const [x, y, dir] of [[-6, -54, -1], [22, -60, 1]]) {
      const at = (dx, dy) => [x + dir * dx * h, y + dy * h];
      pen.fill(tube([at(0, 0), at(30, -18), at(46, -44), at(34, -70)], [17 * h, 16 * h, 11 * h, 2]), BONE, bright);
      pen.fill(tube([at(20, -13), at(28, -17)], [17 * h, 17 * h]), EARTH.main);
    }
    if (level === 3) {
      // The way in is through its jaws.
      pen.fill(blob([[-14, -40], [10, -46], [50, -42], [54, -10], [40, 32], [-4, 34], [-14, 0]], 8), HOLLOW, lit);
      pen.flame([17, 36], 48, 58, time, FIRE.glow, 0);
    }
    skull(pen, { eyes: true });
    if (level === 3) for (const [x, y, tall] of [[-12, 36, 30], [2, 38, 20], [36, 38, 20], [50, 36, 28]]) pen.fill(poly([[x - 7, y], [x + 7, y], [x + (x < 20 ? 4 : -4), y - tall]]), BONE, bright);
  });
};

const axe = (pen, at, turn, s, time) => {
  pen.at(at, turn, () => {
    pen.fill(tube([[-30, 0], [50, 0], [110, 0]], [11, 12, 13]), WOOD);
    for (const side of [-1, 1]) pen.fill(crescent(108, side, 1.1), BONE, bright);
    pen.fill(tube([[62, 0], [78, 0]], [18, 18]), GOLD);
  }, s);
  const tip = [at[0] + Math.cos(turn) * 124 * s, at[1] + Math.sin(turn) * 124 * s];
  pen.flame([tip[0], tip[1] + 8], 46 * s, 66 * s, time, FIRE.glow, 0);
};

const gear = (pen, level, time, sway) => {
  ground(pen, [150, 180, 200][level - 1]);
  const banner = (x, top, color, k) => {
    pen.fill(tube([[x, 12], [x, top * 0.5], [x, top]], [10, 9, 8]), WOOD);
    const side = Math.sign(x);
    pen.fill(poly([[x, top + 4], [x + side * 44, top + 12 + sway(k)], [x + side * 34 + sway(k), top + 50], [x + side * 46 + sway(k + 1), top + 88], [x, top + 78]]), color);
  };
  if (level === 1) {
    tent(pen, { w: 0.86, h: 0.82, ribs: 2 });
    head(pen, [-20, -52], 1.35, () => { earsOn(pen, sway, 0.8); skull(pen, { eyes: true }); });
    return;
  }
  if (level === 2) {
    banner(-164, -206, EARTH.main, 0);
    banner(164, -206, FIRE.main, 1);
    tent(pen, { h: 1.05 });
    for (const x of [-168, -146, 146, 168]) pen.fill(poly([[x - 9, 16], [x - 8, -30], [x + 1, -54], [x + 9, -30], [x + 9, 16]]), mix(WOOD, BONE, 0.35));
  } else {
    // A second floor, ribs with flames, and two axes.
    [-2.5, -2.05, -1.57, -1.09, -0.64].forEach((a, i) => {
      const r = [0, 196, 214, 196, 0][i];
      if (!r) return;
      const at = (k) => [Math.cos(a) * r * k, -132 + Math.sin(a) * r * k];
      const tip = at(1);
      pen.flame([tip[0], tip[1] + 14], 42, 62, time + i * 0.23, FIRE.glow, 0);
      pen.fill(tube([at(0.2), at(0.6), tip], [20, 18, 6]), BONE, bright);
    });
    axe(pen, [-80, -86], -2.55, 1.2, time);
    axe(pen, [80, -86], -0.59, 1.2, time + 0.4);
    pen.fill(poly([[-92, -120], [-70, -236], [0, -262], [70, -236], [92, -120]]), FIRE.main);
    pen.fill(poly([[-40, -140], [-30, -226], [0, -240], [30, -226], [40, -140]]), EARTH.main);
    tent(pen, { h: 0.86, w: 1.04 });
    pen.fill(tube([[-122, -120], [0, -172], [122, -120]], [12, 15, 12]), GOLD);
    for (const x of [-190, -168, 168, 190]) pen.fill(poly([[x - 10, 18], [x - 9, -44], [x + 1, -74], [x + 10, -44], [x + 10, 18]]), BONE, bright);
  }
  const s = level === 2 ? 1.75 : 1.95;
  head(pen, level === 2 ? [-26, -74] : [-32, -68], s, () => {
    if (level === 2) pen.flame([-20, -36], 46, 52, time, FIRE.glow, -26);
    earsOn(pen, sway);
    skull(pen, { eyes: true });
    for (const [x, tall] of level === 2 ? [[2, 18], [18, 20]] : [[-10, 24], [6, 36], [23, 30], [38, 20]]) pen.fill(poly([[x - 7, -58], [x + 8, -58], [x - 6, -62 - tall]]), level === 3 ? GOLD : BONE, bright);
  });
};

const flame = (pen, level, time, sway) => {
  ground(pen, [150, 178, 190][level - 1]);
  if (level === 1) {
    tent(pen, { w: 0.86, h: 0.82, ribs: 2 });
    head(pen, [-20, -52], 1.35, () => { earsOn(pen, sway, 0.8); skull(pen, { eyes: true }); });
    return;
  }
  if (level === 2) {
    // The roof has caught fire.
    [[-60, -158], [4, -186], [66, -160]].forEach(([x, y], i) => pen.flame([x, y + 18], 78, i === 1 ? 120 : 92, time + i * 0.33, FIRE.glow, 0));
    tent(pen, { h: 1 });
    for (const p of [[[-112, -20], [-118, -60], [-96, -96]], [[112, -22], [116, -56], [98, -78]], [[-60, -140], [-40, -164]]]) pen.stroke(p, FIRE.glow[1], 7);
    head(pen, [-26, -70], 1.75, () => { pen.flame([-20, -36], 54, 62, time, FIRE.glow, -28); earsOn(pen, sway); skull(pen, { eyes: true }); });
    return;
  }
  // Only burnt ribs are left, around a fire that never goes out, with the wheel above it.
  const [cx, cy, r] = [0, -196, 92];
  const spin = (time * TAU) / 8;
  for (let i = 0; i < 8; i++) {
    const a = spin + (i / 8) * TAU;
    const at = (radius, o) => [cx + Math.cos(a + o) * radius, cy + Math.sin(a + o) * radius];
    pen.fill(blob([at(r - 14, -0.42), at(r + 9, -0.2), at(r + 15, 0.12), at(r + 44, 0.55), at(r + 1, 0.42), at(r - 15, 0.4)], 7), FIRE.glow[2], lit);
  }
  const ring = (wide, color) => pen.fill(tube(Array.from({ length: 25 }, (_, i) => [cx + Math.cos((i / 24) * TAU) * r, cy + Math.sin((i / 24) * TAU) * r]), Array(25).fill(wide)), color, lit);
  ring(26, FIRE.glow[2]);
  ring(15, FIRE.glow[1]);
  ring(5, FIRE.glow[0]);
  pen.fill(blob([[-142, 8], [-132, -70], [-84, -132], [0, -152], [84, -132], [132, -70], [142, 8]], 7), CHAR);
  pen.flame([0, 12], 230, 236, time, FIRE.glow, 0);
  for (const [x, top, lean] of [[-128, -160, -20], [-80, -200, -22], [84, -200, 22], [132, -160, 22]]) {
    const p = [[x, 10], [x * 1.16, top * 0.55], [x * 0.9, top * 0.95], [x * 0.55 - lean, top * 1.1]];
    pen.fill(tube(p, [30, 27, 20, 4]), CHAR);
    pen.fill(tube(p, [6, 7, 5, 1]), FIRE.glow[2], lit);
  }
  for (const [x, s] of [[-150, 1], [-108, 0.8], [112, 0.85], [152, 1]]) {
    pen.fill(poly([[x - 26 * s, 14], [x - 20 * s, -20 * s], [x + 4 * s, -34 * s], [x + 24 * s, -14 * s], [x + 28 * s, 14]]), ROCK);
    pen.fill(poly([[x - 20 * s, -20 * s], [x + 4 * s, -34 * s], [x + 24 * s, -14 * s], [x + 2 * s, -12 * s]]), EARTH.main);
  }
  head(pen, [-28, -54], 1.8, () => { earsOn(pen, sway, 0.8); skull(pen, { eyes: true }); });
};

const WAYS = { beast, gear, flame };
export function drawLevelLodge(g, way, level, time) {
  WAYS[way](new Pen(g), level, time, (k) => Math.sin(time * Math.PI + k) * 4);
}
