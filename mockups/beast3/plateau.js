/* global document, location, open, requestAnimationFrame, URLSearchParams */
// The owner's idea of 1 January 2027: your village from above as today, and the battle from the side on a plateau behind it.
import { drawIcon } from '/src/render/drawings/icons.ts';
import { INK } from '/src/render/drawings/ink/set.ts';
import { at, blendOf, brushed, css, curve, form, halo, inside, luck, oval, ribbon, TAU } from '/src/render/drawings/ink/paint.ts';
import { bush, ribs, stone, tree } from '/src/render/drawings/ink/wild.ts';

const [W, H, SHARP] = [1280, 720, 1.5];
/** The horizon, where the plateau begins, where units walk, its edge, and where the village begins. */
const Y = { sea: 176, shore: 204, road: 252, edge: 284, village: 338 };
const TREE = { x: 640, y: 652, size: 0.86 };
const SITES = { earth: [400, 566], water: [498, 676], fire: [782, 676], air: [880, 566] };
const PLOTS = [[78, 452], [218, 452], [78, 582], [218, 582], [1062, 452], [1202, 452], [1062, 582], [1202, 582]];
const CHAMPION = [356, 444];
const BRIDGE = { x: 640, half: 58 };
const ROCK = ['#070a1e', '#1a2450', '#33417a', '#5f74ae', '#a9c4ee'];

const query = new URLSearchParams(location.search);
const state = { scene: query.get('scene') ?? 'fight', size: Number(query.get('size') ?? 1.15) };

// ---------- The land, painted once ----------

function sky(g) {
  g.fillStyle = blendOf(g, [0, 0, 0, Y.sea], ['#0b1030', '#1c2f66', '#3f6ba8', '#86b2d0']); g.fillRect(0, 0, W, Y.sea + 2);
  const [mx, my] = [640, 92];
  halo(g, mx, my, 330, '#cfeaff', 0.75); g.fillStyle = '#f4fbff'; g.fill(oval(mx, my, 60).path);
  for (const [x, y, r] of [[-20, -18, 12], [16, 9, 16], [-13, 27, 8], [27, -25, 6]]) { g.fillStyle = css('#b9d6ec', 0.55); g.fill(oval(mx + x, my + y, r).path); }
  for (let i = 0; i < 90; i++) { g.fillStyle = css('#ffffff', luck(i * 3) * 0.9); g.fill(oval(luck(i) * W, luck(i * 5) * 130, 0.5 + luck(i * 7) * 0.9).path); }
  for (let i = 0; i < 30; i++) { const [x, y] = [luck(i * 9) * W, 50 + luck(i * 11) * 110]; brushed(g, [[x - 110, y + 4], [x, y - 3], [x + 120, y + 1]], css(i % 3 ? '#0e1740' : '#a9cbe6', 0.32), 5 + luck(i) * 12, 0.9); }
  for (const [high, color, seed] of [[62, '#25407c', 21], [36, '#111d48', 5]]) {
    const tops = Array.from({ length: 19 }, (_, i) => [i * 75 - 40, Y.sea + 2 - high * (0.15 + 0.85 * luck(seed + i * 3)) * (i % 2 ? 1 : 0.55)]);
    g.fillStyle = color; g.fill(form([...tops, [W + 60, Y.sea + 4, true], [-60, Y.sea + 4, true]]).path);
  }
  g.fillStyle = blendOf(g, [0, Y.sea, 0, Y.shore + 8], ['#4f8cc4', '#1d4f92', '#0f356f']); g.fillRect(0, Y.sea, W, 40);
  for (let i = 0; i < 300; i++) {
    const near = i < 170; const k = luck(i * 3); const y = Y.sea + 2 + k * 30;
    const x = near ? mx + (luck(i * 7) + luck(i * 5) - 1) * (70 + k * 70) : luck(i * 7) * W;
    const long = (5 + luck(i) * 12) * (0.6 + k * 0.7);
    brushed(g, [[x - long, y], [x, y - 0.6], [x + long, y]], css(near ? '#f4fbff' : '#62aee0', near ? 0.8 : 0.5), 1 + k, 0.8);
  }
}

function plateau(g) {
  const top = Array.from({ length: 34 }, (_, i) => [i * 40 - 20, Y.shore + (luck(i * 3) - 0.5) * 7]);
  const lip = Array.from({ length: 66 }, (_, i) => [i * 20 - 10, Y.edge + (luck(i * 7) - 0.5) * 7]);
  g.fillStyle = blendOf(g, [0, Y.shore, 0, Y.edge], ['#1e3f74', '#182c60', '#121d4a']);
  g.fill(form([...top, ...[...lip].reverse()]).path);
  // Sand where they fight, seen almost from the side.
  for (let i = 0; i < 700; i++) { const k = luck(i * 5) + luck(i * 11) - 1; const [x, y] = [luck(i) * W, Y.road + 4 + k * 21]; brushed(g, [[x - 26, y], [x, y - 1], [x + 26, y + 0.5]], css(['#46558c', '#6878ad', '#8a9bcb', '#bccdf0'][i % 4], 0.75 * (1 - Math.abs(k) * 0.6)), 3 + luck(i * 3) * 3, 0.8); }
  for (let i = 0; i < 46; i++) { const x = luck(i * 13) * W; if (Math.abs(x - BRIDGE.x) < 84 || x < 180 || x > 1100) continue; tuft(g, x, Y.shore + 8 + luck(i) * 10, 8 + luck(i * 3) * 6, i); }
}

function tuft(g, x, y, tall, seed) {
  const lit = Math.floor(luck(seed + 4) * 6);
  for (let n = 0; n < 6; n++) { const dx = (n - 2.5) * 1.9; brushed(g, [[x + dx, y + 1], [x + dx * 1.25, y - tall * 0.5], [x + dx * 2.3, y - tall * (0.65 + luck(seed * 3 + n) * 0.45)]], n === lit ? css('#7cc4f4', 0.85) : '#070b22', 2.2, 0.75); }
}

function cliff(g) {
  const shape = form([...Array.from({ length: 33 }, (_, i) => [i * 42 - 20, Y.edge + (luck(i * 7) - 0.5) * 8, true]), [W + 30, Y.village + 8, true], ...Array.from({ length: 33 }, (_, i) => [W + 20 - i * 42, Y.village + (luck(i * 5) - 0.5) * 12, true])]);
  g.fillStyle = blendOf(g, [0, Y.edge, 0, Y.village], ['#33417a', '#1a2450', '#0a0f2c']); g.fill(shape.path);
  inside(g, shape, () => {
    for (let i = 0; i < 190; i++) { const x = luck(i * 3) * W; const y = Y.edge + luck(i * 7) * 22; const long = 16 + luck(i * 5) * 34; brushed(g, [[x, y], [x + (luck(i) - 0.5) * 8, y + long * 0.5], [x + (luck(i * 9) - 0.5) * 12, y + long]], css(ROCK[i % 4], 0.75), 4 + luck(i) * 8, 0.5); }
    for (let i = 0; i < 90; i++) { const x = luck(i * 17) * W; brushed(g, [[x - 14, Y.edge + 2], [x, Y.edge + 1], [x + 14, Y.edge + 3]], css(ROCK[4], 0.6), 3, 0.7); }
  });
  for (let i = 0; i < 150; i++) { const x = luck(i * 31) * W; if (Math.abs(x - BRIDGE.x) < 46) continue; brushed(g, [[x, Y.edge - 3], [x + 2, Y.edge + 5], [x + 1, Y.edge + 9 + luck(i) * 14]], css(['#1e3f74', '#255687', '#3d8cae', '#62b0cc'][i % 4], 0.95), 3.4, 0.7); }
  // Steps from the village up to your castle.
  for (let i = 0; i < 7; i++) { const y = Y.village + 6 - i * 8.6; const w = 34 - i * 1.6; g.fillStyle = '#0a0f2c'; g.fillRect(176 - w, y - 8, w * 2, 9); g.fillStyle = css(['#6878ad', '#8a9bcb'][i % 2]); g.fillRect(176 - w, y - 8, w * 2, 4.5); }
}

function village(g) {
  g.fillStyle = blendOf(g, [0, Y.village, 0, H], ['#182c60', '#1e3f74', '#132452']); g.fillRect(0, Y.village - 6, W, H);
  const soft = (x, y) => 0.5 + 0.28 * Math.sin(x / 83 + y / 47) + 0.22 * Math.sin(x / 37 - y / 29 + 2);
  const greens = ['#121d4a', '#182c60', '#1e3f74', '#255687', '#2e6f99', '#3d8cae'];
  for (let row = 0; row < 48; row++) for (let i = 0; i < 250; i++) { const s = row * 977 + i * 7; const [x, y] = [i * 5.2 + luck(s) * 8, Y.village + row * 8.2 + luck(s + 1) * 8]; const tall = 6 + luck(s + 3) * 6; brushed(g, [[x, y], [x + 1, y - tall * 0.5], [x + 3, y - tall]], css(greens[Math.max(0, Math.min(5, Math.round(soft(x, y) * 3.4 + luck(s + 2) * 1.8)))], 0.85), 2.6, 0.7); }
  const way = (points, wide) => { const line = curve(points, 9); g.fillStyle = '#0c1233'; g.fill(ribbon(line, line.map((_, i) => wide + 8 + luck(i) * 4), 2).path); g.fillStyle = '#58699f'; g.fill(ribbon(line, line.map((_, i) => wide + luck(i + 9) * 4), 2).path); line.forEach(([x, y], i) => { for (let n = 0; n < 3; n++) { const o = (luck(i * 5 + n) - 0.5) * wide * 0.8; brushed(g, [[x - 9, y + o], [x, y + o - 1], [x + 9, y + o]], css(['#46568e', '#8193c6', '#a4b7e2'][n], 0.6), 3.5, 0.7); } }); };
  way([[176, 340], [158, 400], [150, 520], [290, 600], [460, 640], [640, 660]], 22);
  way([[148, 420], [260, 480], [356, 462]], 18);
  way([[640, 660], [820, 640], [960, 585], [1130, 520]], 22);
  way([[1130, 440], [1132, 520], [1130, 590]], 18);
  // The stream from the waterfall, behind the tree and out to the sea.
  const stream = curve([[640, 340], [650, 372], [760, 396], [900, 412], [972, 462], [976, 560], [952, 650], [964, 740]], 12);
  for (const [w, c] of [[46, '#0a0f2c'], [39, '#8a9bcb'], [34, '#081a44'], [26, '#0f356f'], [13, '#1c5c9f']]) { g.fillStyle = c; g.fill(ribbon(stream, stream.map((_, i) => w + luck(i) * 3), 2).path); }
  stream.forEach(([x, y], i) => { if (i % 2 === 0) { const o = (luck(i * 3) - 0.5) * 20; brushed(g, [[x - 8, y + o], [x, y + o - 1], [x + 8, y + o]], css('#e4f6ff', 0.6), 1.7, 0.8); } });
  for (const [x, y] of [[974, 585]]) for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#7f7f9f' : '#686c96'; g.fillRect(x - 30, y - 22 + i * 7, 60, 6); }
  const square = oval(TREE.x, TREE.y + 14, 128, 46); g.fillStyle = '#0c1233'; g.fill(oval(TREE.x, TREE.y + 17, 136, 50).path); g.fillStyle = '#58699f'; g.fill(square.path);
  inside(g, square, () => { for (let i = 0; i < 260; i++) { const a = luck(i * 3) * TAU; const r = Math.sqrt(luck(i * 7)); const p = (b) => [TREE.x + Math.cos(b) * 126 * r, TREE.y + 14 + Math.sin(b) * 45 * r]; brushed(g, [p(a - 0.1), p(a), p(a + 0.1)], css(['#46568e', '#6576ab', '#8193c6', '#a4b7e2'][i % 4], 0.55), 4, 0.8); } });
  for (let i = 0; i < 90; i++) tuft(g, luck(i * 7) * W, Y.village + 20 + luck(i * 11) * 360, 8 + luck(i) * 7, i);
  for (const [x, y, s] of [[26, 372, 0.72], [286, 372, 0.66], [470, 388, 0.74], [1262, 372, 0.7], [1010, 380, 0.64], [20, 700, 0.84], [1268, 708, 0.84]]) tree(g, [x, y], s, Math.round(x));
  for (const [x, y] of [[300, 700], [560, 372], [1130, 372]]) bush(g, [x, y], 1, x);
  for (const [x, y, s] of [[326, 356, 1], [520, 352, 0.8], [690, 350, 1.1], [606, 352, 0.9], [860, 352, 0.9], [1020, 640, 0.8]]) stone(g, [x, y], s, Math.round(x));
}

/** Seen from the side: a gap in the plateau, and planks across it. */
function gap(g, time) {
  const { x, half } = BRIDGE;
  const fall = form([[x - 30, Y.road - 4, true], [x + 30, Y.road - 4, true], [x + 36, Y.village + 14, true], [x - 36, Y.village + 14, true]]);
  g.fillStyle = '#050818'; g.fill(form([[x - half + 6, Y.road - 14, true], [x + half - 6, Y.road - 14, true], [x + 46, Y.village + 6, true], [x - 46, Y.village + 6, true]]).path);
  g.fillStyle = blendOf(g, [0, Y.road, 0, Y.village], ['#0f356f', '#1c5c9f', '#8fd0f4']); g.fill(fall.path);
  inside(g, fall, () => { for (let i = 0; i < 30; i++) { const t = (time * 0.9 + luck(i)) % 1; const px = x - 32 + i * 2.2; const y = Y.road - 30 + t * 130; brushed(g, [[px, y - 22], [px + 1, y], [px + (px - x) * 0.06, y + 24]], css(['#ffffff', '#62aee0', '#0f356f'][i % 3], 0.85), 4.5, 0.7); } });
  for (let i = 0; i < 16; i++) { const t = (time * 0.7 + i / 16) % 1; g.fillStyle = css('#eaf8ff', 0.7 * (1 - t)); g.fill(oval(x + (luck(i * 3) - 0.5) * 110 * (0.4 + t), Y.village + 12 - Math.sin(t * Math.PI) * 14, 9 * (0.5 + t), 5 * (0.5 + t)).path); }
  for (let i = 0; i < 17; i++) { g.fillStyle = i % 2 ? '#7f7f9f' : '#5f6390'; const px = x - half - 9 + i * 7.9; g.fillRect(px, Y.road + 3 + Math.sin((i / 16) * Math.PI) * 4, 7, 11); }
  const rope = (up, c, w) => { brushed(g, [[x - half - 6, Y.road - up], [x, Y.road - up + 9], [x + half + 6, Y.road - up]], c, w, 0.1); };
  rope(20, '#05060f', 5); rope(20, '#a9b8dc', 2.6);
  for (const k of [-1, 1]) { const line = [[x + k * (half + 6), Y.road + 14], [x + k * (half + 13), Y.road - 16], [x + k * (half + 4), Y.road - 42]]; g.fillStyle = '#070a1e'; g.fill(ribbon(line, [13, 11, 3]).path); g.fillStyle = '#c6d2ee'; g.fill(ribbon(line, [9, 7, 1]).path); }
}

const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.ceil(w), height: Math.ceil(h) });
const land = canvasOf(W * SHARP, H * SHARP);
{
  const g = land.getContext('2d'); g.scale(SHARP, SHARP); g.lineCap = g.lineJoin = 'round';
  sky(g); plateau(g); village(g); cliff(g);
  for (const [x, y, s] of [[250, 226, 0.5], [305, 222, 0.42], [1040, 224, 0.46], [420, 220, 0.4], [860, 221, 0.4]]) tree(g, [x, y], s, x);
  ribs(g, [770, 222], 0.34);
  const shade = g.createRadialGradient(W / 2, 360, 420, W / 2, 380, 860); shade.addColorStop(0, 'rgba(8,10,40,0)'); shade.addColorStop(1, 'rgba(8,10,40,0.5)'); g.fillStyle = shade; g.fillRect(0, 0, W, H);
}

// ---------- Everything that moves ----------

const baked = new Map();
/** One picture of a drawing, painted when it is first needed. */
function show(g, folder, x, y, { size = 1, move = 'idle', phase = 0, flip = false } = {}) {
  const art = INK.artOf(folder, 1);
  const movement = art.movements.find(({ name }) => name === move) ?? art.movements[0];
  const frame = Math.floor((((phase % 1) + 1) % 1) * movement.count);
  const key = `${folder} ${move} ${frame}`;
  const { left, up, right, down } = art.extent;
  const k = art.scale * SHARP * 1.15;
  let made = baked.get(key);
  if (made === undefined) {
    made = canvasOf((left + right) * k, (up + down) * k);
    const s = made.getContext('2d'); s.scale(k, k); s.translate(left, up); movement.paint(s, frame / movement.count);
    baked.set(key, made);
  }
  g.save(); g.translate(x, y); g.scale((flip ? -1 : 1) * art.scale * size, art.scale * size);
  g.drawImage(made, -left, -up, left + right, up + down); g.restore();
}

const KINDS = ['ember-dancer', 'tide-spear', 'wind-slinger', 'stone-bearer'];
const SECONDS = { 'ember-dancer': 1.1, 'tide-spear': 2.2, 'wind-slinger': 1.1, 'stone-bearer': 1.5 };
/** Who is there: `side` is 0 for yours, `back` the steps behind the front, and `row` from the back to the front. */
function army(count) {
  return [0, 1].flatMap((side) => Array.from({ length: count }, (_, i) => ({ side, back: Math.floor(i / 3), row: i % 3, kind: KINDS[Math.floor(luck(i * 7 + side * 50 + 3) * 4)], seed: i * 0.37 + side * 0.5 })));
}
const SCENES = { quiet: { people: army(2), plots: 2 }, fight: { people: army(12), plots: 5 }, crowd: { people: army(36), plots: 8 } };

function battle(g, time) {
  const { people } = SCENES[state.scene];
  show(g, 'spirit-tree', 1096, Y.road - 12, { size: 0.5 });
  for (const element of ['water', 'fire', 'earth', 'air']) show(g, `${element}-bough`, 1096, Y.road - 12, { size: 0.5, phase: time / 2 });
  show(g, 'spirit-face-enemy', 1096, Y.road - 12, { size: 0.5, phase: time / 2 });
  show(g, 'castle', 84, Y.road + 12, { phase: time / 2 }); show(g, 'castle-enemy', 1196, Y.road + 12, { phase: time / 2 });
  const quiet = state.scene === 'quiet';
  const walked = (time * 52) % 330;
  const list = people.map((one) => {
    const gapTo = quiet ? 46 : Math.min(40, 400 / (people.length / 6)) * state.size;
    const from = quiet ? 190 + walked - one.back * 50 - one.row * gapTo : 640 - 40 * state.size - one.back * gapTo - one.row * 9;
    return { ...one, x: one.side === 0 ? from : W - from, y: Y.road - 4 + one.row * 11 };
  });
  if (!quiet) for (const side of [0, 1]) list.push({ side, kind: side === 0 ? 'champion' : 'champion-enemy', back: 0, row: 3, seed: side * 0.5, x: 640 + (side === 0 ? -1 : 1) * 62 * state.size, y: Y.road + 21 });
  for (const { x, y, side, kind, back, seed } of list.sort((a, b) => a.y - b.y || b.back - a.back)) {
    const fights = !quiet && back < 2;
    g.strokeStyle = side === 0 ? '#7fd0ff' : '#ff5a4a'; g.lineWidth = 2; g.stroke(oval(x, y + 2, 24 * state.size, 6 * state.size).path);
    show(g, kind, x, y, { size: state.size * (kind.startsWith('champion') ? 0.9 : 1), flip: side === 1, move: quiet ? 'walk' : fights ? 'attack' : 'idle', phase: time / (quiet ? 0.84 : fights ? SECONDS[kind] ?? 1.1 : 2) + seed });
  }
}

const panel = (g, x, y, w, h, r = 18) => { g.fillStyle = 'rgba(16, 15, 24, 0.72)'; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
function words(g, text, x, y, size, color = '#f3ead8', align = 'left') { g.font = `600 ${size}px system-ui, sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; g.lineWidth = 4; g.strokeStyle = '#0b0913'; g.strokeText(text, x, y); g.fillStyle = color; g.fillText(text, x, y); }
function signs(g) {
  panel(g, 10, 8, 372, 46); panel(g, 1046, 8, 224, 46);
  ['fire', 'water', 'earth', 'air'].forEach((element, i) => { at(g, [34 + i * 92, 31], 0, () => { drawIcon(g, element); }, 0.9); words(g, '60', 54 + i * 92, 32, 25); });
  words(g, '7:30', 1120, 32, 28, '#f3ead8', 'center'); g.fillStyle = '#f3ead8'; g.fillRect(1204, 20, 7, 23); g.fillRect(1218, 20, 7, 23);
  for (const [x, color, side] of [[84, '#74b2d0', 'center'], [1196, '#c8483c', 'center']]) { g.fillStyle = '#0b0913'; g.fillRect(x - 53, Y.edge - 2, 106, 15); g.fillStyle = color; g.fillRect(x - 50, Y.edge + 1, 100, 9); words(g, '28000', x, Y.edge + 27, 24, '#f3ead8', side); }
}

const home = (g, time) => {
  const phase = time / 2;
  const built = SCENES[state.scene].plots;
  const things = [
    ...PLOTS.map(([x, y], i) => ({ y, paint: () => { show(g, i < built ? `${KINDS[i % 4]}-lodge` : 'plot', x, y, { phase: phase + i * 0.21, size: 1.04 }); if (i >= built) words(g, '+', x, y - 10, 34, '#f3ead8', 'center'); } })),
    { y: CHAMPION[1], paint: () => { show(g, 'champion-lodge', ...CHAMPION, { phase }); show(g, 'altar', CHAMPION[0] + 84, CHAMPION[1] + 6, {}); } },
    { y: TREE.y, paint: () => { for (const folder of ['spirit-tree', 'water-bough', 'fire-bough', 'earth-bough', 'air-bough', 'spirit-face']) show(g, folder, TREE.x, TREE.y, { size: TREE.size, phase }); } },
    ...Object.entries(SITES).map(([element, [x, y]], i) => ({ y, paint: () => { show(g, `${element}-site`, x, y, { phase: phase + i * 0.2 }); show(g, `${element}-gatherer`, x + (i < 2 ? -46 : 46), y + 20, { move: 'work', flip: i >= 2, phase: time / 1.5 + i * 0.3 }); } })),
  ];
  for (const { paint } of things.sort((a, b) => a.y - b.y)) paint();
};

const canvas = document.getElementById('view');
canvas.width = W * SHARP; canvas.height = H * SHARP;
const g = canvas.getContext('2d');
function draw(time) {
  g.setTransform(SHARP, 0, 0, SHARP, 0, 0); g.lineCap = g.lineJoin = 'round'; g.imageSmoothingQuality = 'high';
  g.drawImage(land, 0, 0, W, H);
  gap(g, time); battle(g, time); home(g, time); signs(g);
}

const today = document.getElementById('today');
const buttons = document.getElementById('buttons');
const choices = { scene: [['quiet', 'Quiet start'], ['fight', 'A fight'], ['crowd', 'Crowded fight']], size: [[0.9, 'Battle farther away'], [1.15, 'Medium'], [1.4, 'Battle closer']] };
function refresh() {
  buttons.replaceChildren(...Object.entries(choices).map(([name, list]) => {
    const group = document.createElement('div');
    group.append(...list.map(([value, text]) => { const b = document.createElement('button'); b.textContent = text; b.ariaPressed = String(state[name] === value); b.onclick = () => { state[name] = value; refresh(); }; return b; }));
    return group;
  }));
}
refresh();
today.onclick = () => { open('/ancient-war/mockups/battle.html?art=beast-cloaks-3&level=1#Skirmish'); };

const still = query.get('time');
if (still !== null) { draw(Number(still)); document.title = 'done'; } else requestAnimationFrame(function next(now) { draw(now / 1000); requestAnimationFrame(next); });
