// The champion up close, in three designs. One rig, so that every staging can use every design.
// Origin at the hips, facing right, in the units of `drawFigure.ts`: the head is about 90 high.
import { blob, clamp, disc, LAND_LOOK, lerp, mix, Pen, poly, reach, tube } from '../../src/render/drawings/draw.ts';
import { BONE, FOUR, HIDE, HOLLOW, PALETTES, WOOD } from '../../src/render/drawings/drawFigure.ts';

export const DESIGNS = {
  mask: { name: 'A: Bone Mask', note: 'The champion from the road, up close. A person hides under the skull, and only the eyes show. Taunts with eyes, head and weapon.' },
  face: { name: 'B: Face Beneath', note: 'The skull is pushed up like a crown, and there is a painted, scowling face under it. Taunts with a real expression and bared teeth.' },
  beast: { name: 'C: Living Beast', note: 'In the vision, champion and beast become one. The skull is its face, light burns inside, and the jaws open for a roar.' },
};

/** Your light is blue and the enemy's is red. */
export const LIGHT = [
  { hot: '#f1fbff', warm: '#7fd2ff', deep: '#2b7fe0', dark: '#0f2347' },
  { hot: '#fff1df', warm: '#ff7a55', deep: '#df2a2c', dark: '#430f1c' },
];
const CROWN = '#b23a5a';
const LOOK = {
  mask: { cloth: CROWN, deep: '#5a2140', skin: '#4d2038', fur: '#6b3a34' },
  face: { cloth: CROWN, deep: '#53253c', skin: '#8c5a5e', fur: '#6b3a34' },
  beast: { cloth: '#3a2142', deep: '#1c1228', skin: '#241832', fur: '#2a1a38' },
};
const lit = { glow: true };
const bright = { bright: true };
const TAU = Math.PI * 2;
const LEG = 84;
const TORSO = 78;
const WIDE = 84;
const ARM = 90;
export const HEAD = 1.26;

export const STAND = { lean: 0.04, head: 0, crouch: 0.95, near: [-34, 44], far: [62, 34], staff: -1.75, both: false, feet: [-44, 44], roar: 0, flare: 0.4, legs: true };

function halo(g, x, y, r, color, alpha) {
  if (alpha <= 0) return;
  const light = g.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, color);
  light.addColorStop(1, `${color}00`);
  g.save();
  g.globalAlpha *= clamp(alpha);
  g.fillStyle = light;
  g.fillRect(x - r, y - r, r * 2, r * 2);
  g.restore();
}

/** Its own shape for each element, so that nobody has to rely on colour. */
export function drawElement(pen, name, x, y, r, time) {
  const [hot, warm, deep] = PALETTES[name].glow;
  if (name === 'fire') pen.flame([x, y + r], r * 2, r * 3, time, [hot, warm, deep], 0);
  else if (name === 'water') {
    pen.fill(blob([[x, y - r * 1.7], [x + r, y + r * 0.1], [x, y + r], [x - r, y + r * 0.1]], 5), deep, lit);
    pen.fill(blob([[x, y - r], [x + r * 0.6, y + r * 0.1], [x, y + r * 0.65], [x - r * 0.6, y + r * 0.1]], 5), warm, lit);
    pen.fill(disc(x - r * 0.2, y, r * 0.22), hot, lit);
  } else if (name === 'earth') {
    pen.fill(poly([[x - r, y + r * 0.3], [x - r * 0.6, y - r * 0.8], [x + r * 0.4, y - r], [x + r, y], [x + r * 0.4, y + r], [x - r * 0.6, y + r * 0.9]]), '#77765f', bright);
    pen.stroke([[x - r * 0.6, y + r * 0.3], [x, y - r * 0.1], [x + r * 0.2, y + r * 0.4], [x + r * 0.6, y - r * 0.4]], warm, r * 0.35);
  } else {
    for (const [k, color] of [[1, deep], [0.62, hot]]) {
      const points = [];
      for (let i = 0; i <= 16; i++) {
        const a = -time * TAU + i * 0.55;
        points.push([x + Math.cos(a) * r * 1.2 * (i / 16), y + Math.sin(a) * r * 1.2 * (i / 16)]);
      }
      pen.stroke(points, color, r * 0.5 * k);
    }
  }
}

/** A tube with many more steps, so that it stays round in a close-up. */
function fine(points, widths, steps = 3) {
  const [path, wide] = [[], []];
  const smooth = curve(points, steps);
  smooth.forEach((point, i) => {
    // Where two pieces meet, the same point comes twice.
    if (i > 0 && i % (steps + 1) === 0) return;
    const segment = Math.floor(i / (steps + 1));
    path.push(point);
    wide.push(lerp(widths[segment], widths[segment + 1], (i % (steps + 1)) / steps));
  });
  return tube(path, wide);
}

function curve(points, steps = 8) {
  const out = [];
  const at = (i) => points[clamp(i, 0, points.length - 1)];
  for (let i = 0; i < points.length - 1; i++) {
    const [p, a, b, q] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k <= steps; k++) {
      const t = k / steps;
      out.push([0, 1].map((d) => 0.5 * (2 * a[d] + (b[d] - p[d]) * t + (2 * p[d] - 5 * a[d] + 4 * b[d] - q[d]) * t * t + (3 * a[d] - p[d] - 3 * b[d] + q[d]) * t * t * t)));
    }
  }
  return out;
}

/** War paint along a line: smooth with round dots, or jagged with teeth. */
function mark(pen, player, points, width) {
  const { warm, deep } = LIGHT[player];
  if (player === 0) {
    pen.stroke(curve(points), deep, width);
    pen.stroke(curve(points), warm, width * 0.5);
    return;
  }
  const jag = [];
  const path = curve(points, 3);
  path.forEach(([x, y], i) => jag.push([x, y + (i % 2 ? 1 : -1) * width * 0.75]));
  pen.stroke(jag, deep, width * 0.8);
  pen.stroke(jag, warm, width * 0.35);
}
function spots(pen, player, points, r) {
  const { warm } = LIGHT[player];
  for (const [x, y] of points) pen.fill(player === 0 ? disc(x, y, r) : poly([[x - r, y - r], [x + r, y - r], [x, y + r * 1.8]]), warm, lit);
}

// ---------- Head ----------

function antlers(pen, player, time, burning, power = 0) {
  const tines = [
    [[[13, -58], [34, -76], [47, -94], [38, -120], [54, -146]], [17, 17, 14, 11, 3]],
    [[[44, -90], [66, -96], [80, -122]], [13, 10, 2]],
    [[[40, -108], [58, -112], [66, -134]], [10, 8, 2]],
    [[[24, -68], [44, -68], [58, -78]], [10, 7, 2]],
  ];
  for (const side of [-1, 1]) {
    const flip = ([x, y]) => [4 + side * x, y];
    for (const [points, widths] of tines.slice(1)) pen.fill(fine(points.map(flip), widths), BONE, bright);
    pen.fill(fine(tines[0][0].map(flip), tines[0][1]), BONE, bright);
    // Grooves, and a wrapped cord.
    pen.stroke([[24, -68], [38, -82], [42, -96], [37, -112]].map(flip), '#cdb594', 1.6);
    pen.stroke([[21, -61], [33, -72], [39, -80]].map(flip), '#cdb594', 1.4);
    for (const k of [0, 1, 2]) pen.stroke([[24 + k * 5, -75 - k * 5], [36 + k * 5, -68 - k * 6]].map(flip), k === 1 ? LIGHT[player].warm : HIDE, 3.4);
    if (power > 0) {
      // Light rises through the grooves.
      for (const [width, color] of [[7 * power, LIGHT[player].deep], [3.4 * power, LIGHT[player].hot]]) pen.stroke(curve([[22, -65], [38, -82], [43, -97], [39, -114], [46, -132]].map(flip)), color, width);
      pen.stroke(curve([[46, -90], [62, -95], [73, -108]].map(flip)), LIGHT[player].warm, 3 * power);
    }
    // Something of each tribe hangs from it.
    const [hx, hy] = flip([62, -92]);
    const swing = Math.sin(time * 3 + side) * 2;
    pen.stroke([[hx, hy], [hx + swing, hy + 20]], HIDE, 1.6);
    pen.fill(player === 0 ? disc(hx + swing, hy + 23, 5) : poly([[hx + swing - 5, hy + 18], [hx + swing + 5, hy + 18], [hx + swing, hy + 34]]), LIGHT[player].warm, bright);
  }
  [['earth', -1, 80, -128], ['fire', -1, 54, -153], ['air', 1, 54, -154], ['water', 1, 80, -128]].forEach(([name, side, x, y]) => {
    drawElement(pen, name, 4 + side * x, y, 8 + burning * 3, time);
  });
}

/** A second, larger crown of antlers, made of light. Smooth for you, jagged for the enemy. */
function crownOfLight(c, power) {
  if (power <= 0) return;
  const { g, pen, player, time } = c;
  const base = g.globalAlpha;
  const beams = [
    [[10, -56], [44, -80], [70, -104], [62, -142], [88, -186]],
    [[62, -98], [96, -108], [122, -150]],
    [[64, -132], [92, -142], [106, -176]],
    [[30, -70], [70, -70], [98, -92]],
  ];
  g.save();
  for (const side of [-1, 1]) {
    beams.forEach((beam, b) => {
      const grown = beam.map(([x, y], i) => {
        const k = 0.45 + 0.55 * power;
        const wobble = (player === 0 ? Math.sin(time * 4 + i * 1.3 + b) * 3 : (i % 2 ? 7 : -7) + Math.sin(time * 9 + i + b) * 1.5) * (i > 0 ? 1 : 0);
        return [4 + side * (x * k + wobble), -56 + (y + 56) * k];
      });
      const path = player === 0 ? curve(grown) : grown;
      const thick = b === 0 ? 1 : 0.7;
      for (const [width, color, alpha] of [[24, LIGHT[player].deep, 0.35], [13, LIGHT[player].warm, 0.6], [4.5, LIGHT[player].hot, 0.95]]) {
        g.globalAlpha = base * alpha * power;
        pen.stroke(path, color, width * thick);
      }
    });
  }
  g.restore();
}

/** A mane of spirit fire that streams back from the head. Long smooth tongues, or jagged ones. */
function blaze(c, power) {
  if (power <= 0) return;
  const { g, pen, player, time, wind } = c;
  const { hot, warm, deep } = LIGHT[player];
  halo(g, -20, -34, 150, warm, 0.45 * power);
  const base = g.globalAlpha;
  g.save();
  [[1, deep, 0.9], [0.74, warm, 0.95], [0.42, hot, 0.95]].forEach(([size, color, alpha], layer) => {
    g.globalAlpha = base * alpha * Math.min(1, power * 1.5);
    for (let i = 0; i < 10; i++) {
      const a = 2 + i * 0.27;
      const flicker = 1 + 0.16 * Math.sin(time * (7 + (i % 3)) + i * 2.1 + layer);
      const long = (92 + ((i * 47) % 46)) * size * power * flicker * (1 + wind * 0.35);
      const [dx, dy] = [Math.cos(a), Math.sin(a)];
      const root = [-6 + dx * 18, -32 + dy * 18];
      // Everything bends back and up, like fire in the wind.
      const at = (k, off) => [root[0] + dx * long * k - k * k * 26 - dy * off, root[1] + dy * long * k - k * k * 40 + dx * off];
      const w = 27 * (0.55 + 0.45 * size);
      if (player === 0) {
        const s = (k) => Math.sin(time * 8 + i * 1.9 - k * 4) * 9 * k;
        pen.fill(fine([at(0, 0), at(0.36, s(0.4)), at(0.7, s(0.7)), at(1, s(1))], [w, w * 0.95, w * 0.5, 1]), color, lit);
      } else {
        const s = Math.sin(time * 10 + i * 1.9) * 4;
        pen.fill(poly([at(0, w * 0.5), at(0.34, w * 0.62 + s), at(0.42, w * 0.18), at(0.72, w * 0.42 - s), at(1, s), at(0.62, -w * 0.18), at(0.54, -w * 0.46), at(0.24, -w * 0.3), at(0, -w * 0.5)]), color, lit);
      }
    }
  });
  g.restore();
}

function eyes(pen, g, player, points, size, flare, lid = 1) {
  const { hot, warm, deep } = LIGHT[player];
  if (lid <= 0) return;
  for (const [x, y, side] of points) {
    halo(g, x, y, size * (2.2 + flare * 1.6), warm, 0.2 + flare * 0.3);
    pen.at([x, y], side * 0.3, () => {
      const [w, h] = [size * (1 + flare * 0.18) * side, size * (0.62 + flare * 0.3) * lid];
      [[1.18, deep], [0.8, warm], [0.42, hot]].forEach(([k, color]) => pen.fill(poly([[-w * k, -h * 0.6 * k], [w * k, h * 0.15 * k], [w * 0.45 * k, h * k], [-w * 0.8 * k, h * 0.7 * k]]), color, lit));
    });
    // Light streams off when it flares.
    if (flare > 0.5 && side === 1) pen.fill(tube([[x - size * 0.8, y - 3], [x - 18 * flare, y - 8], [x - 38 * flare, y - 20]], [size * 0.7, size * 0.45, 0.5]), warm, lit);
  }
}

const row = (n, from, to) => Array.from({ length: n }, (_, i) => [lerp(from[0], to[0], i / (n - 1)), lerp(from[1], to[1], i / (n - 1))]);
function teeth(pen, points, size, up = 1) {
  points.forEach(([x, y], i) => pen.fill(poly([[x - size * 0.5, y], [x + size * 0.5, y], [x - size * 0.05, y + up * size * (i % 3 === 1 ? 2 : 1.25)]]), BONE, bright));
}

/** The beast's skull, worn on a head: the shape from the road, with cracks, teeth and paint. */
function wornSkull(pen, player, gape) {
  teeth(pen, [[22, -36], [30, -35], [39, -35], [47, -35 - gape * 0.4], [55, -36 - gape * 0.8]], 7);
  pen.fill(blob([[-14, -44], [-6, -66], [12, -76], [30, -70], [46, -57], [58, -50 - gape * 0.6], [69, -42 - gape], [64, -33 - gape], [38, -33 - gape * 0.4], [12, -39], [-6, -38]], 8), BONE, bright);
  // Brow, cheekbone and nose.
  pen.fill(blob([[4, -61], [18, -67], [37, -57], [34, -52], [18, -58], [6, -54]], 7), '#fffaf0', bright);
  pen.fill(blob([[13, -55], [25, -57], [34, -49], [25, -45], [14, -47]], 6), HOLLOW, lit);
  pen.fill(disc(24, -51, 4), LIGHT[player].deep, lit);
  pen.fill(disc(24, -51, 2), LIGHT[player].hot, lit);
  pen.fill(blob([[55, -45 - gape * 0.7], [63, -42 - gape], [59, -39 - gape], [54, -41 - gape * 0.7]], 6), HOLLOW, lit);
  pen.stroke([[-2, -64], [3, -58], [0, -53], [4, -47]], '#a98f74', 1.4);
  pen.stroke([[36, -43], [44, -41], [48, -44], [55, -41 - gape * 0.5]], '#a98f74', 1.2);
  mark(pen, player, [[-7, -60], [4, -70], [18, -72]], 5);
  mark(pen, player, [[38, -52], [47, -48 - gape * 0.3], [56, -48 - gape * 0.7]], 4);
  spots(pen, player, [[-6, -49], [0, -44], [7, -43]], 2.1);
}

function hoodAndHollow(pen, look) {
  pen.fill(blob([[-34, 10], [-42, -34], [-28, -64], [4, -74], [36, -58], [31, -36], [-4, -37], [-14, 6]], 7), look.cloth);
  pen.stroke(curve([[-20, 5], [-26, -20], [-21, -40], [-8, -48]]), mix(look.cloth, '#ffffff', 0.25), 1.6);
  for (let i = 0; i < 7; i++) {
    const y = 4 - i * 7;
    pen.stroke([[-22 - Math.sin(i / 2.2) * 4, y], [-14 - Math.sin(i / 2.2) * 4, y - 3]], BONE, 1.7);
  }
}

function headMask(c) {
  const { pen, g, player, look, time, roar, flare } = c;
  antlers(pen, player, time, flare);
  hoodAndHollow(pen, look);
  pen.fill(blob([[-18, -2], [-16, -30], [4, -41], [30, -36], [35, -14 + roar * 5], [18, 8]], 7), HOLLOW, lit);
  // The outline of a face that you can barely see.
  pen.fill(blob([[24, -28], [33, -18], [26, -12], [29, -4 + roar * 4], [14, 4 + roar * 3], [4, 0]], 6), '#1d1226', lit);
  eyes(pen, g, player, [[4, -20, 1], [25, -20, -1]], 9, flare);
  wornSkull(pen, player, roar * 8);
  // Teeth on a cord under the chin.
  pen.stroke(curve([[-22, 8], [2, 16], [28, 6]]), HIDE, 4);
  teeth(pen, row(6, [-14, 11], [22, 9]), 7);
}

function headFace(c) {
  const { pen, g, player, look, time, roar, flare } = c;
  const { warm, deep } = LIGHT[player];
  const drop = roar * 15;
  // The skull sits further back, so that the face is free.
  pen.at([-5, -13], -0.17, () => antlers(pen, player, time, flare));
  pen.fill(blob([[-38, 14], [-46, -34], [-32, -70], [0, -82], [32, -68], [34, -48], [0, -46], [-14, 8]], 7), look.cloth);
  // Braids.
  for (const [x, k] of [[-20, 0], [-28, 1]]) {
    const w = Math.sin(time * 2.4 + k) * 2;
    pen.fill(tube([[x, -22], [x - 5 + w, 6], [x - 2 + w * 2, 34 - k * 6]], [11, 11, 5]), '#2b1722');
    for (const y of [-6, 8, 22]) pen.fill(tube([[x - 9 + w, y], [x + 3 + w, y + 2]], [4, 4]), y === 8 ? warm : BONE, bright);
  }
  pen.fill(blob([[-18, -10], [-16, -44], [6, -52], [32, -48], [39, -33], [38, -25], [48, -15], [41, -9], [40, -2 + drop * 0.4], [34, 13 + drop], [16, 16 + drop], [-6, 6]], 8), look.skin, bright);
  // Brow ridge and cheek.
  pen.fill(blob([[-12, -8], [0, 0], [12, 10 + drop], [2, 10 + drop * 0.7], [-10, 2]], 6), mix(look.skin, '#2c1228', 0.45), lit);
  pen.fill(blob([[-9, -31], [12, -35], [22, -27], [38, -36], [39, -22], [24, -17], [6, -16], [-8, -21]], 7), '#2a1020', lit);
  eyes(pen, g, player, [[7, -25, 1], [31, -25, -1]], 8, flare);
  pen.fill(poly([[-10, -37], [8, -36], [19, -26], [16, -24], [4, -31], [-10, -32]]), '#1e0d18', lit);
  pen.fill(poly([[42, -39], [32, -36], [23, -26], [26, -24], [34, -31], [42, -34]]), '#1e0d18', lit);
  // Nose, with a bone through it.
  pen.fill(blob([[25, -24], [33, -17], [36, -11], [26, -9], [20, -12]], 7), mix(look.skin, '#ffd9c0', 0.22), lit);
  pen.fill(tube([[17, -9], [28, -8], [40, -10]], [2, 4, 2]), BONE, bright);
  // Bared teeth.
  const open = 3 + roar * 13;
  pen.fill(blob([[6, -1], [16, -5], [34, -5], [40, -1], [36, 2 + open], [22, 5 + open], [10, 2 + open]], 7), '#180710', lit);
  teeth(pen, row(6, [12, -3], [36, -3]), 5);
  teeth(pen, row(5, [15, 3 + open], [33, 3 + open]), 5, -1);
  // Paint across the face.
  if (player === 0) {
    mark(pen, 0, [[-13, -12], [-2, -8], [6, 0]], 5);
    mark(pen, 0, [[-9, -4], [-1, 0], [3, 8]], 3.4);
    pen.stroke(curve([[14, 12 + drop], [22, 14 + drop], [30, 11 + drop]]), warm, 3.6);
    spots(pen, 0, [[18, -42], [18, -35], [36, -14]], 2.3);
  } else {
    for (const k of [0, 1]) pen.fill(poly([[-15 + k * 9, -16 + k * 3], [-4 + k * 9, -14 + k * 3], [-3 + k * 6, 8 + k * 2]]), k ? warm : deep, lit);
    pen.stroke([[12, 9 + drop], [17, 15 + drop], [21, 9 + drop], [26, 15 + drop], [31, 9 + drop]], warm, 2.8);
    pen.fill(poly([[12, -46], [26, -45], [20, -30]]), warm, lit);
  }
  pen.at([-5, -13], -0.17, () => wornSkull(pen, player, 2));
}

function headBeast(c) {
  const { pen, g, player, look, time, roar, flare } = c;
  const { hot, warm, deep } = LIGHT[player];
  const { power = 0, lid = 1 } = c.pose;
  pen.at([-2, 4], 0, () => crownOfLight(c, power), 1.1);
  blaze(c, power);
  pen.at([-2, 4], 0, () => antlers(pen, player, time, 0.4 + flare * 0.6, power), 1.1);
  // A wild mane instead of a hood.
  for (let i = 0; i < 9; i++) {
    const a = 1.75 + i * 0.3;
    const long = 54 + (i % 3) * 11 + Math.sin(time * 3 + i) * 3;
    pen.fill(tube([[-4, -30], [-4 + Math.cos(a) * 34, -26 - Math.sin(a) * -30], [-6 + Math.cos(a) * long, -20 + Math.sin(a) * long]], [30, 24, 1]), i % 2 ? look.cloth : look.fur);
  }
  const jaw = roar * 0.5;
  // Light burns in its throat.
  pen.fill(blob([[-6, -30], [20, -30], [48, -18], [52, -6 + roar * 16], [26, 4 + roar * 20], [0, 0]], 7), mix(deep, HOLLOW, 0.72 - roar * 0.4), lit);
  halo(g, 24, -6 + roar * 8, 34, warm, roar * 0.5);
  if (roar > 0.15) pen.flame([22, 8 + roar * 14], 34 * roar, 40 * roar, time, [hot, warm, deep], 14);
  pen.at([-4, -14], jaw, () => {
    teeth(pen, row(7, [16, 5], [62, 5]), 8, -1);
    pen.fill(blob([[-6, -10], [6, -4], [30, 5], [58, 3], [68, 0], [64, 11], [40, 17], [12, 14], [-6, 6]], 7), BONE, bright);
    mark(pen, player, [[14, 8], [32, 12], [50, 9]], 3.6);
  });
  teeth(pen, row(7, [20, -24], [68, -14]), 9);
  pen.fill(blob([[-24, -30], [-22, -58], [-4, -76], [24, -74], [44, -58], [62, -40], [80, -28], [77, -15], [56, -16], [34, -22], [12, -20], [2, -10], [-10, -12]], 8), BONE, bright);
  // Heavy brow over a deep, burning socket.
  pen.fill(blob([[6, -44], [22, -50], [38, -40], [30, -31], [14, -32]], 6), HOLLOW, lit);
  pen.fill(blob([[45, -48], [54, -42], [50, -37], [44, -40]], 6), HOLLOW, lit);
  eyes(pen, g, player, [[21, -39, 1]], 9 + power * 1.5, 0.3 + flare * 0.7, lid);
  if (lid > 0.3) pen.fill(disc(49, -42, 2.6), warm, lit);
  if (power > 0) {
    // Its eye burns over the brow.
    for (const [long, wide, color] of [[1, 9, deep], [0.72, 5.5, warm], [0.4, 2.6, hot]]) {
      const s = Math.sin(time * 9) * 3;
      pen.fill(fine([[17, -42], [2, -54 + s * 0.4], [-20 * long - 8, -62 * (0.7 + long * 0.35) + s], [-44 * long - 8, -72 * (0.6 + long * 0.5) - s]], [wide * power, wide * power, wide * 0.55 * power, 0.5]), color, lit);
    }
  }
  pen.fill(poly([[0, -52], [22, -57], [44, -42], [38, -39], [20, -48], [4, -46]]), '#fffaf0', bright);
  pen.fill(blob([[64, -30], [74, -26], [70, -21], [63, -24]], 6), HOLLOW, lit);
  // Cracks with light in them.
  for (const crack of [[[-14, -60], [-6, -52], [-9, -44], [-1, -36], [-4, -26]], [[32, -28], [42, -29], [48, -24], [58, -25]]]) {
    pen.stroke(crack, '#6a4a48', 3);
    pen.stroke(crack, warm, 1.3 + flare);
  }
  if (player === 0) {
    mark(pen, 0, [[-15, -42], [-10, -64], [8, -71], [24, -66]], 5);
    spots(pen, 0, [[46, -53], [54, -46], [61, -39]], 2.6);
  } else {
    mark(pen, 1, [[-16, -48], [-6, -66], [10, -70], [26, -66]], 5);
    spots(pen, 1, [[46, -54], [55, -47], [63, -40]], 3);
  }
}

// ---------- Body ----------

function cape(c) {
  const { pen, look, time, wind, design } = c;
  FOUR.forEach((name, i) => {
    const s = (k) => Math.sin(time * 3 + i + k) * 5;
    const x = -34 + i * 15;
    const color = design === 'beast' ? mix(PALETTES[name].glow[2], look.deep, 0.25) : PALETTES[name].main;
    pen.fill(tube([[x, -TORSO + 4], [x - 26 - wind * 26 + s(0), -34 - wind * 14], [x - 36 - wind * 70 + s(1), 24 - wind * 34], [x - 48 - wind * 112 + s(2) * 2, 78 - wind * 56 + (i % 2) * 12]], [22, 28, 28, 3]), color);
  });
}

function drawLeg(c, foot, isFar) {
  const { pen, look, pose, player } = c;
  const ground = LEG * pose.crouch;
  const { joint, end } = reach([isFar ? 12 : -10, 0], [foot[0], ground - 7 - foot[1]], LEG * 0.54, -1);
  const color = mix(look.deep, '#120a18', isFar ? 0.55 : 0.2);
  pen.fill(tube([[isFar ? 12 : -10, 0], joint, end], [30, 24, 15]), color);
  pen.fill(tube([joint, [lerp(joint[0], end[0], 0.5), lerp(joint[1], end[1], 0.5)], [lerp(joint[0], end[0], 0.85), lerp(joint[1], end[1], 0.85)]], [20, 21, 17]), isFar ? HIDE : BONE, isFar ? {} : bright);
  if (c.pose.power > 0) {
    const crack = [[lerp(isFar ? 12 : -10, joint[0], 0.3), joint[1] * 0.3], [lerp(isFar ? 12 : -10, joint[0], 0.5) + 6, joint[1] * 0.5], [lerp(isFar ? 12 : -10, joint[0], 0.7) - 3, joint[1] * 0.7], [joint[0] + 2, joint[1] - 4]];
    pen.stroke(crack, LIGHT[player].warm, 4 * c.pose.power);
    pen.stroke(crack, LIGHT[player].hot, 1.5 * c.pose.power);
  }
  if (!isFar) mark(pen, player, [[joint[0] - 7, joint[1] + 14], [joint[0] + 8, joint[1] + 13]], 3);
  const [x, y] = end;
  pen.fill(blob([[x - 11, y + 7], [x - 12, y - 8], [x + 4, y - 9], [x + 22, y], [x + 23, y + 7]]), HIDE);
}

function drawArm(c, { from, joint, end }, isFar) {
  const { pen, look, player, design } = c;
  const color = isFar ? mix(look.skin, '#120a18', 0.4) : look.skin;
  pen.fill(tube([from, joint, end], [25, 23, 15]), color, design === 'face' ? bright : {});
  const at = (k) => [lerp(joint[0], end[0], k), lerp(joint[1], end[1], k)];
  const a = Math.atan2(end[1] - joint[1], end[0] - joint[0]);
  // A bracer of bone with the marks of the tribe.
  pen.fill(tube([at(0.2), at(0.55), at(0.84)], [24, 24, 19]), isFar ? mix(BONE, '#33203a', 0.35) : BONE, bright);
  pen.at(at(0.52), a, () => {
    if (player === 0) {
      pen.stroke(curve([[-5, -11], [-2, 0], [-5, 11]]), LIGHT[0].deep, 3.4);
      pen.fill(disc(5, 0, 3.6), LIGHT[0].warm, lit);
    } else {
      pen.stroke([[-4, -11], [2, -5], [-4, 0], [2, 5], [-4, 11]], LIGHT[1].deep, 3);
      for (const x of [-8, 0, 8]) pen.fill(poly([[x - 4, -10], [x + 4, -10], [x, -20]]), BONE, bright);
    }
  });
  if (c.pose.power > 0) {
    const { warm, hot } = LIGHT[player];
    const between = (p, q, k, off) => [lerp(p[0], q[0], k) + off, lerp(p[1], q[1], k) + off * 0.6];
    const crack = [between(from, joint, 0.15, -4), between(from, joint, 0.35, 4), between(from, joint, 0.55, -3), between(from, joint, 0.9, 3)];
    pen.stroke(crack, warm, 4 * c.pose.power);
    pen.stroke(crack, hot, 1.6 * c.pose.power);
  }
  const upper = [lerp(from[0], joint[0], 0.62), lerp(from[1], joint[1], 0.62)];
  pen.at(upper, Math.atan2(joint[1] - from[1], joint[0] - from[0]), () => mark(pen, player, [[0, -11], [1.5, 0], [0, 11]], 3));
}

function hand(c, [x, y], angle, isFar) {
  const { pen, look } = c;
  const color = isFar ? mix(look.skin, '#120a18', 0.3) : mix(look.skin, '#ffffff', 0.08);
  pen.at([x, y], angle, () => {
    pen.fill(blob([[-11, -10], [9, -11], [12, 3], [6, 11], [-10, 10]], 6), color);
    for (const i of [0, 1, 2, 3]) pen.fill(disc(-8 + i * 5.8, 5, 3.8, 6.4), mix(color, '#ffffff', 0.1));
  });
}

function shoulder(c, [x, y], isFar) {
  const { pen, player } = c;
  const bone = isFar ? mix(BONE, '#33203a', 0.35) : BONE;
  if (player === 0) {
    // Round shells, one over the other.
    [[8, 14, 15], [1, 4, 19], [-4, -6, 21]].forEach(([dx, dy, r]) => {
      pen.fill(disc(x + dx, y + dy, r, r * 0.76), bone, bright);
      pen.stroke(curve([[x + dx - r * 0.6, y + dy + r * 0.1], [x + dx, y + dy + r * 0.4], [x + dx + r * 0.6, y + dy + r * 0.1]]), LIGHT[0].deep, 2.2);
    });
  } else {
    for (const [dx, dy, tx, ty] of [[-16, 4, -46, -16], [-6, -5, -26, -42], [7, -4, 6, -38]]) pen.fill(poly([[x + dx - 9, y + dy + 6], [x + tx, y + ty], [x + dx + 10, y + dy]]), bone, bright);
    pen.fill(poly([[x - 26, y + 8], [x - 16, y - 13], [x + 10, y - 15], [x + 21, y + 6], [x + 10, y + 22], [x + 2, y + 9], [x - 8, y + 23]]), bone, bright);
    pen.stroke([[x - 16, y + 2], [x - 8, y - 6], [x - 2, y + 3], [x + 6, y - 7], [x + 13, y + 2]], LIGHT[1].deep, 2.6);
  }
}

function torso(c) {
  const { pen, look, player, design, time, flare } = c;
  const { warm } = LIGHT[player];
  const sway = (k) => Math.sin(time * 2.4 + k) * 3;
  pen.fill(blob([[-20, 4], [-23, -26], [-42, -62], [-24, -84], [24, -84], [42, -62], [24, -26], [20, 4]], 7), look.deep);
  if (design === 'face') {
    pen.fill(blob([[-24, -60], [0, -56], [26, -62], [18, -22], [0, -12], [-17, -22]], 7), look.skin, bright);
    pen.stroke([[1, -54], [2, -20]], mix(look.skin, '#2c1228', 0.5), 2);
    for (const y of [-40, -28]) pen.stroke([[-12, y], [14, y]], mix(look.skin, '#2c1228', 0.4), 1.6);
  }
  if (design === 'beast') {
    for (const crack of [[[-14, -64], [-6, -52], [-10, -40], [2, -28], [-2, -10]], [[20, -58], [12, -46], [16, -34]]]) pen.stroke(crack, warm, 2 + flare * 1.6);
  }
  // The skirt, a strip for each element.
  FOUR.forEach((name, i) => {
    const x = -19 + i * 12.5;
    pen.fill(poly([[x - 7, -2], [x + 7, -2], [x + 9 + sway(i), 36], [x + 1 + sway(i), 50 + (i % 2) * 7], [x - 8 + sway(i), 36]]), design === 'beast' ? mix(PALETTES[name].main, look.deep, 0.25) : PALETTES[name].main);
  });
  pen.fill(tube([[-23, -3], [0, 1], [23, -3]], [13, 14, 13]), HIDE);
  pen.fill(disc(4, -1, 9), '#f2c14a', bright);
  // Straps, and the mantle.
  pen.fill(tube([[-26, -70], [0, -40], [20, -8]], [8, 8, 8]), HIDE);
  const ragged = [[-46, -46], [-50, -74], [-26, -94], [26, -94], [47, -74], [44, -48], [34, -61], [26, -42], [13, -58], [2, -36], [-9, -56], [-22, -38], [-30, -56]].map(([x, y], i) => [x, y + (i > 5 || i === 0 ? sway(i) * 0.7 : 0)]);
  pen.fill(poly(ragged), design === 'beast' ? look.fur : look.cloth);
  mark(pen, player, [[-36, -68], [-12, -61], [12, -61], [36, -68]], 4.4);
}

export function drawStaff(pen, length, time, player) {
  pen.fill(tube([[-length * 0.95, 0], [0, 0], [length, 0]], [8, 9.5, 10]), WOOD);
  for (const x of [-0.6, 0.45, 0.62]) for (const k of [0, 1, 2]) pen.stroke([[length * x + k * 5 - 2, -5], [length * x + k * 5 + 2, 5]], k === 1 ? LIGHT[player].warm : HIDE, 3.4);
  // Beast bone, like the antlers.
  pen.at([length, 0], 0, () => {
    pen.fill(blob([[-8, -7], [8, -34], [44, -46], [28, -26], [20, 0], [28, 26], [44, 46], [8, 34], [-8, 7]]), BONE, bright);
    pen.stroke(curve([[8, -26], [6, 0], [8, 26]]), LIGHT[player].warm, 3);
    FOUR.forEach((name, i) => {
      const a = time * 3 + (i / 4) * TAU;
      drawElement(pen, name, 40 + Math.cos(a) * 15, Math.sin(a) * 17, 7, time);
    });
  });
}

/** Where its head is, for a pose. */
export function headOf(pose) {
  const [c, s] = [Math.cos(pose.lean), Math.sin(pose.lean)];
  return [4 * c + TORSO * 1.02 * s, 4 * s - TORSO * 1.02 * c];
}

export function drawChampion(g, design, player, given, time, wind = 0) {
  const pose = { ...STAND, ...given };
  const look = LOOK[design];
  const pen = new Pen(g, { ...LAND_LOOK, deepen: 0.2, shade: 0.52, shadow: '#241a4e', shadeShift: [4, -3.4], light: LIGHT[player].warm, rim: 0.95, rimShift: [-1.5, 1.1] });
  const c = { pen, g, design, player, look, pose, time, wind, roar: pose.roar, flare: pose.flare };
  const local = (x, y) => [x * Math.cos(pose.lean) - y * Math.sin(pose.lean), x * Math.sin(pose.lean) + y * Math.cos(pose.lean)];
  const chest = local(0, -TORSO * 0.84);
  const near = [chest[0] + pose.near[0], chest[1] + pose.near[1]];
  const far = pose.both ? [near[0] + Math.cos(pose.staff) * 34, near[1] + Math.sin(pose.staff) * 34] : [chest[0] + pose.far[0], chest[1] + pose.far[1]];
  const nearArm = reach(local(-WIDE * 0.42, -TORSO * 0.82), near, ARM * 0.5, pose.near[1] < -20 ? -1 : 1);
  const farArm = reach(local(WIDE * 0.38, -TORSO * 0.82), far, ARM * 0.5, pose.far[1] < -20 && !pose.both ? -1 : 1);
  const staff = () => pen.at(nearArm.end, pose.staff, () => pen.at([pose.grip ?? 0, 0], 0, () => drawStaff(pen, 88, time, player)));

  pen.at([0, 0], pose.lean, () => cape(c));
  if (!pose.both) {
    shoulder(c, farArm.from, true);
    drawArm(c, farArm, true);
    hand(c, farArm.end, pose.farHand ?? 0.6, true);
  }
  if (pose.legs) {
    drawLeg(c, [pose.feet[1], pose.lift?.[1] ?? 0], true);
    drawLeg(c, [pose.feet[0], pose.lift?.[0] ?? 0], false);
  }
  pen.at([0, 0], pose.lean, () => torso(c));
  pen.at(headOf(pose), pose.lean * 0.4 + pose.head, () => ({ mask: headMask, face: headFace, beast: headBeast })[design](c), HEAD);
  staff();
  if (pose.both) {
    drawArm(c, farArm, true);
    hand(c, farArm.end, pose.staff, true);
  }
  drawArm(c, nearArm, false);
  shoulder(c, nearArm.from, false);
  hand(c, nearArm.end, pose.staff, false);
}
