// Lodges, gathering sites and the land they stand on.
import { blob, disc, lerp, line, mix, Pen, poly, seeded, tube, css } from './draw.js';
import { baseOf, ELEMENTS, LIGHTS, STYLES } from './styles.js';

export const W = 1280;
export const H = 720;
const WOOD = '#8f5a34';
const PLANK = '#a8703f';
const BONE = '#f2e3c2';
const HIDE = '#c08a58';
const DARK = '#1a1220';
const { fire: F, earth: E } = ELEMENTS;

export const penFor = (g, style, light, small) => new Pen(g, STYLES[style].look, LIGHTS[light], small);

// ---------- An ember lodge: 75 Fire, 25 Earth. About 300 wide and 280 tall ----------

export function drawLodge(pen, style, t) {
  ({ carved: carvedLodge, wild: wildLodge, beast: beastLodge })[baseOf(style)](pen, t);
}

const warm = (pen, path) => pen.fill(path, '#ffb648', { glow: true, ink: '#5a1c10' });

/** The building wears a mask of its own. The door is its mouth. */
function carvedLodge(pen, t) {
  pen.fill(disc(0, 2, 168, 20), '#3a2a20', { line: false, rim: 0, shade: 0 });
  for (let i = 0; i < 9; i++) {
    const x = -112 + i * 28;
    pen.fill(poly([[x - 14, 6 - Math.abs(i - 4) * 2], [x - 13, -118], [x + 13, -118], [x + 14, 6 - Math.abs(i - 4) * 2]]), i % 2 ? WOOD : PLANK);
  }
  // Mouth, teeth and eyes.
  pen.fill(blob([[-46, 6], [-50, -44], [0, -62], [50, -44], [46, 6]], 7), DARK);
  warm(pen, blob([[-34, 5], [-37, -34], [0, -48], [37, -34], [34, 5]], 7));
  [-30, -10, 10, 30].forEach((x) => pen.fill(poly([[x - 9, -58 + Math.abs(x) * 0.25], [x + 9, -58 + Math.abs(x) * 0.25], [x, -36]]), BONE, { line: 0.7 }));
  for (const side of [-1, 1]) {
    pen.fill(poly([[side * 34, -78], [side * 84, -98], [side * 82, -70], [side * 46, -64]]), DARK);
    warm(pen, poly([[side * 44, -78], [side * 76, -89], [side * 74, -74], [side * 50, -69]]));
    // Posts painted in the second element.
    pen.fill(tube([[side * 134, 10], [side * 136, -70], [side * 132, -146]], [26, 24, 22]), E.main);
    for (const y of [-20, -58, -96]) pen.stroke(line([[side * 134 - 12, y], [side * 134, y + 8], [side * 134 + 12, y]]), E.soft, 5);
    pen.fill(disc(side * 132, -152, 17), F.soft);
  }
  // Oversized shingles, larger at the bottom.
  [[5, 62, -112, F.main, 0], [4, 58, -152, F.soft, 1], [3, 54, -190, F.main, 2], [2, 48, -226, F.soft, 3]].forEach(([n, w, y, color]) => {
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * w;
      pen.fill(blob([[x - w * 0.56, y - 48], [x + w * 0.56, y - 48], [x + w * 0.58, y + 2], [x, y + 20], [x - w * 0.58, y + 2]], 9), color);
    }
  });
  pen.fill(poly([[-40, -262], [40, -262], [26, -244], [-26, -244]]), WOOD);
  pen.flame(0, -258, 64, 78, t, F.glow, 6);
}

/** A sweeping roof of stitched hides, tied to crossed poles. */
function wildLodge(pen, t) {
  const sway = (k) => Math.sin(t * 2.2 + k) * 3;
  pen.fill(disc(0, 3, 176, 20), '#3b2a22', { line: false, rim: 0, shade: 0 });
  for (const side of [-1, 1]) {
    pen.fill(tube([[side * -40, -30], [side * 10, -190], [side * 40, -286]], [12, 11, 8]), WOOD);
    pen.fill(tube([[side * 150, 8], [side * 138, -60], [side * 118, -110]], [14, 12, 11]), WOOD);
  }
  pen.fill(blob([[-92, 8], [-98, -70], [0, -130], [98, -70], [92, 8]], 8), mix(PLANK, '#6a3c26', 0.35));
  // Doorway with light and a cloth pulled aside.
  warm(pen, blob([[-34, 8], [-36, -58], [0, -92], [36, -58], [34, 8]], 7));
  pen.fill(blob([[-36, 6], [-38, -58], [-6, -90], [-14, -44], [-26 + sway(0), 2]], 8), F.deep);
  pen.fill(poly([[-3, 8], [30, 8], [22, -34], [8, -34]]), '#ffe9a8', { glow: true, line: false });
  // The roof, with upswept ends and its own patches.
  pen.fill(blob([[-196, -78], [-150, -98], [-70, -176], [-6, -248], [6, -248], [70, -176], [150, -98], [196, -78], [168, -58], [104, -74], [0, -124], [-104, -74], [-168, -58]], 7), F.main);
  pen.fill(blob([[-6, -246], [-66, -172], [-120, -118], [-84, -102], [-46, -146], [-10, -196]], 7), F.soft, { line: 0.8 });
  pen.fill(poly([[36, -178], [74, -140], [58, -112], [20, -140]]), HIDE, { line: 0.8 });
  for (const [x, y] of [[36, -168], [52, -152], [66, -136], [26, -146], [40, -130]]) pen.stroke(line([[x - 4, y - 4], [x + 5, y + 4]]), '#5c2a1c', 2.6);
  pen.fill(blob([[92, -128], [130, -94], [106, -88], [78, -106]]), E.main, { line: 0.8 });
  // A painted flame, our own mark for the element.
  pen.fill(blob([[0, -138], [-15, -156], [-9, -176], [-3, -166], [3, -198], [16, -168], [14, -148]], 7), F.glow[0], { bright: true, line: 0.6 });
  // A garland of leaves: the quarter of earth.
  for (let i = 0; i < 11; i++) {
    const x = -100 + i * 20;
    const y = -72 - Math.sqrt(Math.max(0, 1 - (x / 116) ** 2)) * 34 + sway(i) * 0.5;
    pen.fill(blob([[x - 8, y], [x, y - 7], [x + 8, y], [x + sway(i) * 0.6, y + 17]]), i % 3 ? E.main : E.soft, { line: 0.7 });
  }
  for (const side of [-1, 1]) {
    pen.stroke(line([[side * 172, -74], [side * 172 + sway(side), -44]]), '#5a3a26', 3);
    pen.fill(blob([[side * 172 - 12 + sway(side), -44], [side * 172 + 12 + sway(side), -44], [side * 172 + 9 + sway(side), -18], [side * 172 - 9 + sway(side), -18]], 7), F.glow[1], { glow: true });
  }
  pen.fill(blob([[-22, -250], [22, -250], [14, -232], [-14, -232]], 7), WOOD);
  pen.flame(0, -246, 44, 58, t, F.glow, 5);
}

/** Hides stretched over the ribs of something enormous. */
function beastLodge(pen, t) {
  pen.fill(disc(0, 4, 176, 20), '#0e0a16', { line: false, rim: 0, shade: 0, glow: true });
  pen.fill(blob([[-150, 8], [-136, -84], [-74, -168], [10, -196], [92, -160], [142, -80], [152, 8]], 7), F.main);
  pen.fill(poly([[-150, 8], [-138, -60], [-104, 8]]), E.main);
  pen.fill(poly([[152, 8], [140, -60], [108, 8]]), E.main);
  for (const [x, top, lean] of [[-128, -150, -20], [-84, -216, -26], [92, -212, 26], [134, -146, 22]]) {
    pen.fill(tube([[x, 10], [x * 1.12, top * 0.55], [x * 0.86, top * 0.95], [x * 0.55 - lean, top * 1.14]], [17, 15, 12, 2]), BONE);
  }
  pen.fill(poly([[-46, 10], [-40, -66], [0, -84], [42, -66], [48, 10]]), '#0b0713', { glow: true, line: false });
  pen.fill(poly([[-30, 10], [-26, -48], [0, -62], [28, -48], [32, 10]]), F.glow[2], { glow: true, line: false });
  pen.fill(poly([[-17, 10], [-14, -32], [0, -42], [16, -32], [19, 10]]), F.glow[1], { glow: true, line: false });
  // A great invented skull watches the door.
  for (const side of [-1, 1]) pen.fill(tube([[side * 46, -146], [side * 104, -170], [side * 122, -226]], [28, 20, 3]), BONE);
  pen.fill(poly([[-60, -140], [-44, -186], [0, -202], [44, -186], [60, -140], [34, -108], [20, -72], [0, -64], [-20, -72], [-34, -108]]), BONE);
  for (const side of [-1, 1]) {
    pen.fill(poly([[side * 44, -152], [side * 14, -136], [side * 18, -118], [side * 38, -124]]), '#0b0713', { glow: true, line: false });
    pen.fill(poly([[side * 37, -143], [side * 20, -134], [side * 22, -125], [side * 33, -129]]), F.glow[1], { glow: true, line: false });
    pen.fill(poly([[side * 6, -92], [side * 13, -84], [side * 5, -78]]), '#0b0713', { glow: true, line: false });
    pen.fill(poly([[side * 22, -80], [side * 32, -98], [side * 30, -50]]), BONE);
  }
  for (const [x, y] of [[-16, -180], [0, -186], [16, -180]]) pen.stroke(line([[x, y], [x, y + 18]]), F.glow[2], 5, { glow: true });
  pen.flame(-112, -166, 24, 40, t, F.glow, -4);
  pen.flame(114, -162, 24, 40, t + 2, F.glow, 4);
}

// ---------- Ember vent, where the gatherer works. About 150 wide ----------

export function drawVent(pen, style, t) {
  const rock = style === 'wild' ? '#7a5a58' : '#6b5560';
  const shape = style === 'wild' ? (p) => blob(p, 8) : poly;
  pen.fill(disc(0, 2, 88, 14), '#2a1a20', { line: false, rim: 0, shade: 0 });
  pen.flame(8, -34, 62, 74, t, F.glow, 5);
  pen.fill(shape([[-80, 6], [-64, -26], [-42, -30], [-26, -46], [-6, -30], [22, -32], [40, -50], [56, -28], [78, 6]]), rock);
  pen.fill(shape([[-30, -44], [-8, -30], [22, -32], [38, -46], [30, -22], [-22, -20]]), F.glow[1], { glow: true });
  for (const points of [[[-56, -12], [-40, -18], [-32, -4]], [[-6, -14], [4, -4], [18, -8]], [[44, -22], [50, -10], [64, -4]]]) pen.stroke(line(points), F.glow[1], 5, { glow: true });
}

// ---------- The land ----------

const SKY = {
  dusk: ['#141a48', '#3a3f86', '#8a5c96'],
  sunset: ['#4a2a72', '#d8586a', '#ffb765'],
  day: ['#3f9fe0', '#8fd0ee', '#e6f3cf'],
};
const LAND = {
  dusk: { hills: ['#3c3f78', '#2c3f66', '#21414f'], ground: ['#33605a', '#1d3f47'], path: '#6d6178', edge: '#2b2a45', leaf: ['#1d5450', '#2b6e5c'], water: ['#123a78', '#3f9ad8'] },
  sunset: { hills: ['#a24a72', '#7a3f68', '#5a4458'], ground: ['#8f8a48', '#5d5a40'], path: '#d99a68', edge: '#6b3f3c', leaf: ['#4c6a3c', '#7f8f3e'], water: ['#5a4a8c', '#ff9c78'] },
  day: { hills: ['#8fc4c8', '#6fae92', '#559a5c'], ground: ['#8cc45a', '#5f9c46'], path: '#ecca8c', edge: '#a87a48', leaf: ['#3f8a42', '#6fb648'], water: ['#2a86cc', '#a6ecff'] },
};

/** The scenery already has its light mixed in, so it is painted without the pen's own light. */
const scenery = (g, style) => new Pen(g, { ...STYLES[style].look, line: { carved: 3, wild: 1.4, beast: 0 }[baseOf(style)], deepen: 0, gradient: 0, selfRim: false, rim: 0, shade: 0.28 }, { ...LIGHTS.day, shadow: '#101030' });

export function drawTree(pen, style, x, y, s, [dark, light], random) {
  pen.at(x, y, 0, () => {
    pen.g.fillStyle = 'rgba(12, 10, 34, 0.32)';
    pen.g.fill(disc(3, 2, 22, 6.5));
    if (style === 'carved') {
      // Stacked bowls of leaves on a stout trunk.
      pen.fill(tube([[0, 4], [0, -14], [0, -26]], [15, 11, 11]), WOOD);
      [[30, -26], [24, -48], [16, -68]].forEach(([w, top], i) => pen.fill(blob([[-w, top], [-w * 0.8, top - 24], [0, top - 34], [w * 0.8, top - 24], [w, top], [0, top + 9]], 8), i % 2 ? light : dark));
    } else if (style === 'wild') {
      // Bent trunk, and leaves that swirl like a wave.
      const lean = random(-10, 10);
      pen.fill(tube([[0, 4], [lean * 0.2, -26], [lean, -50]], [13, 9, 7]), WOOD);
      pen.fill(blob([[lean - 36, -44], [lean - 30, -70], [lean - 6, -92], [lean + 22, -84], [lean + 38, -56], [lean + 20, -42], [lean - 8, -38]], 7), dark);
      pen.fill(blob([[lean - 24, -62], [lean - 10, -84], [lean + 14, -80], [lean + 24, -64], [lean + 4, -70]], 7), light, { line: false });
    } else {
      // Sharp, layered blades.
      pen.fill(poly([[-4, 4], [4, 4], [3, -30], [-3, -30]]), '#2a2030');
      [[26, -14, -58], [20, -36, -80], [13, -60, -104]].forEach(([w, base, tip], i) => pen.fill(poly([[-w, base], [-w * 0.3, base - 8], [random(-5, 5), tip], [w * 0.3, base - 8], [w, base], [0, base + 7]]), i % 2 ? light : dark));
    }
  }, s);
}

function ridge(random, y, height, step, sharp) {
  const points = [[-60, H], [-60, y]];
  for (let x = -20; x <= W + 60; x += step) points.push([x, y - random(0.1, 1) * height]);
  points.push([W + 60, y], [W + 60, H]);
  return sharp ? poly(points) : blob(points, 6);
}

/** Behind the large characters: a village on a hillside. */
export function paintCloseUp(g, style, light) {
  const random = seeded(77);
  const pen = scenery(g, style);
  const land = LAND[light];
  const sky = g.createLinearGradient(0, 0, 0, 380);
  SKY[light].forEach((color, i) => sky.addColorStop(i / 2, color));
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  if (light === 'dusk') for (let i = 0; i < 90; i++) pen.fill(disc(random(0, W), random(0, 240), random(0.5, 1.9)), '#dfe8ff', { glow: true, line: false });
  const [sx, sy, r, color] = { dusk: [700, 120, 46, '#e8ecff'], sunset: [690, 270, 74, '#ffe08a'], day: [720, 100, 48, '#fffbe0'] }[light];
  const halo = g.createRadialGradient(sx, sy, r * 0.5, sx, sy, r * 5);
  halo.addColorStop(0, css(color, 0.55));
  halo.addColorStop(1, css(color, 0));
  g.fillStyle = halo;
  g.fillRect(0, 0, W, H);
  pen.fill(disc(sx, sy, r), color, { glow: true, line: false });
  const sharp = baseOf(style) === 'beast';
  land.hills.forEach((hill, i) => pen.fill(ridge(random, 300 + i * 46, [130, 90, 50][i], sharp ? 90 - i * 10 : 170 - i * 30, sharp), hill, { rim: 0, line: 0.6 }));
  const ground = g.createLinearGradient(0, 350, 0, H);
  land.ground.forEach((c, i) => ground.addColorStop(i, c));
  g.fillStyle = ground;
  g.fill(blob([[-60, H + 60], [-60, 372], [300, 384], [640, 376], [980, 388], [W + 60, 370], [W + 60, H + 60]], 7));
  // Little huts and trees in the distance.
  for (const [x, y] of [[566, 392], [640, 382], [708, 396]]) {
    pen.fill(blob([[x - 26, y], [x - 17, y - 24], [x, y - 40], [x + 17, y - 24], [x + 26, y]], 7), mix(land.hills[2], F.main, 0.45), { line: 0.6 });
    pen.fill(disc(x, y - 7, 5, 8), '#ffc45c', { glow: true, line: false });
  }
  for (const [x, y, s] of [[24, 420, 1.5], [92, 398, 1.1], [500, 402, 0.9], [792, 402, 0.85], [838, 416, 1.15], [1180, 404, 1.2], [1252, 428, 1.6]]) drawTree(pen, style, x, y, s, land.leaf, random);
  // A trodden path for the front row, then the road at game size.
  pen.fill(blob([[-80, 500], [W / 2, 486], [W + 80, 500], [W + 80, 606], [W / 2, 616], [-80, 606]], 9), land.path, { line: 1.4, ink: land.edge });
  speckle(pen, random, 500, 600, land.edge, 130);
  pen.fill(poly([[-10, 640], [W + 10, 640], [W + 10, H + 10], [-10, H + 10]]), mix(land.path, land.edge, 0.3), { line: 1.2, ink: land.edge, shade: 0 });
  speckle(pen, random, 648, 716, land.edge, 70);
}

function speckle(pen, random, top, bottom, color, count) {
  for (let i = 0; i < count; i++) {
    const [x, y, w] = [random(0, W), random(top, bottom), random(3, 15)];
    pen.g.fillStyle = css(color, random(0.08, 0.26));
    pen.g.fill(disc(x, y, w, w * 0.3));
  }
}

export const ROAD_Y = 372;
export const riverX = (y) => 640 + 46 * Math.sin(y / 118 + 0.7);

/** The battlefield at the size the game would really show it. */
export function paintBattle(g, style, light) {
  const random = seeded(31);
  const pen = scenery(g, style);
  const land = LAND[light];
  const ground = g.createRadialGradient(640, 340, 60, 640, 360, 820);
  land.ground.forEach((c, i) => ground.addColorStop(i, c));
  g.fillStyle = ground;
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) {
    const [x, y, w] = [random(0, W), random(0, H), random(8, 60)];
    g.fillStyle = css(i % 2 ? land.leaf[1] : land.ground[1], random(0.05, 0.2));
    g.fill(disc(x, y, w, w * 0.3));
  }
  const along = Array.from({ length: 13 }, (_, i) => [riverX(i * 64 - 24), i * 64 - 24]);
  pen.fill(tube(along, along.map(() => 104)), land.edge, { line: false, shade: 0 });
  pen.fill(tube(along, along.map(() => 90)), land.water[0], { shade: 0.6 });
  for (let i = 0; i < 46; i++) {
    const y = random(0, H);
    const x = riverX(y) + random(-34, 34);
    pen.stroke(line([[x - 2, y - random(8, 18)], [x + 3, y], [x - 1, y + random(8, 18)]]), land.water[1], random(1.5, 3.4), { alpha: 0.5 });
  }
  // The road and the paths to the lodges and the vent.
  const edge = { line: 1.2, ink: land.edge };
  for (const [from, to] of [[[262, 262], [280, 340]], [[470, 262], [456, 340]], [[268, 560], [180, 420]], [[818, 262], [826, 340]], [[1020, 262], [1010, 340]]]) pen.fill(tube([from, [lerp(from[0], to[0], 0.5) + 8, lerp(from[1], to[1], 0.5)], to], [30, 34, 40]), land.path, edge);
  pen.fill(blob([[-80, 316], [320, 308], [W / 2, 314], [960, 308], [W + 80, 316], [W + 80, 430], [960, 436], [W / 2, 430], [320, 436], [-80, 430]], 8), land.path, edge);
  speckle(pen, random, 318, 426, land.edge, 150);
  for (let i = 0; i < 9; i++) {
    const x = 566 + i * 17;
    pen.fill(poly([[x, 306 + (i % 2) * 3], [x + 15, 307], [x + 15, 438], [x, 440 - (i % 2) * 3]]), mix(i % 2 ? PLANK : WOOD, land.edge, 0.3), { line: 0.8 });
  }
  for (const y of [304, 440]) pen.fill(tube([[552, y], [640, y + 7], [730, y]], [7, 5, 7]), mix(BONE, land.edge, 0.25), { line: 0.8 });
  const free = ([x, y]) => (y < 268 || y > 476) && Math.abs(x - riverX(y)) > 92 && !(y < 280 && x > 170 && x < 570) && !(y > 470 && x > 130 && x < 440) && !(y < 280 && x > 720 && x < 1120);
  const spots = [];
  for (let i = 0; i < 700 && spots.length < 56; i++) {
    const spot = [random(10, W - 10), random(90, H + 20)];
    if (free(spot) && spots.every(([x, y]) => Math.hypot(x - spot[0], (y - spot[1]) * 1.6) > 46)) spots.push(spot);
  }
  spots.sort((a, b) => a[1] - b[1]).forEach(([x, y]) => drawTree(pen, style, x, y, random(0.55, 0.85), land.leaf, random));
}

/** The carved stone at the heart of each village. */
export function drawStone(pen, style, t) {
  pen.fill(disc(0, 4, 66, 14), '#16121f', { line: false, shade: 0, rim: 0 });
  pen.fill((style === 'wild' ? (p) => blob(p, 9) : poly)([[-46, 6], [-52, -58], [-30, -122], [2, -150], [32, -118], [50, -56], [44, 6]]), '#8d8898');
  ['fire', 'air', 'earth', 'water'].forEach((name, i) => {
    const pulse = 1 + Math.sin(t * 2 + i * 1.6) * 0.12;
    const [x, y] = [[0, -118], [-20, -84], [20, -62], [-10, -32]][i];
    pen.fill(blob([[x - 11 * pulse, y], [x, y - 13 * pulse], [x + 11 * pulse, y], [x, y + 13 * pulse]], i % 2 ? 6 : 14), ELEMENTS[name].glow[1], { glow: true });
  });
}

