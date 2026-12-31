/* global OffscreenCanvas */
// The first clash, "They meet". It is told a phase and how far through it is, like the real
// `AscensionCinematic`, and always draws the same picture for the same moment.
// The world is one place: the ground is at y = 400, and the camera moves. During the choice the
// camera stands still at 0,0, so that everything important is above the panel at 412.
import { Pen, tube } from '../../src/render/drawings/draw.ts';
import { drawFigure, FOUR, PALETTES } from '../../src/render/drawings/drawFigure.ts';
import { poseOf } from '../../src/render/drawings/poses.ts';
import { drawStronghold } from '../../src/render/drawings/buildings.ts';
import { drawUnit } from '../../src/render/drawings/levelUnits.ts';
import { CASTLES, roadPosition } from '../../src/render/map.ts';
import { addTerrain } from '../../src/render/Terrain.ts';
import { at, clamp, disc, ease, lit, poly } from '../evolving/common.js';
import { drawChampion, LIGHT } from './champion.js';
import { blow, contact, dusk, sides } from './stagings.js';

export const LENGTHS = { clash: 3, choosing: 7, reveal: 1.5 };
const [W, H, MID, TAU] = [1280, 720, 640, Math.PI * 2];
const GROUND = 400;
const SCALE = 1.12;
/** How far each stands from the middle when they are locked, and where their weapons meet. */
const LOCKED = 170;
const MEET = 146;
const MOON = { y: 176, r: 214 };

const part = (t, from, to) => clamp((t - from) / (to - from));
const soft = (k) => k * k * (3 - 2 * k);
const lerp = (a, b, k) => a + (b - a) * k;
const random = (i) => (Math.sin(i * 127.1) * 43758.5453) % 1 * 0.5 + 0.5;
const mirror = (player, x) => (player ? W - x : x);

function blend(a, b, k) {
  const out = { ...a };
  for (const [key, value] of Object.entries(b)) {
    const old = a[key];
    if (typeof value === 'number') out[key] = lerp(old ?? 0, value, k);
    else if (Array.isArray(value)) out[key] = value.map((v, i) => lerp(old?.[i] ?? v, v, k));
    else out[key] = k > 0.5 ? value : (old ?? value);
  }
  return out;
}

// ---------- Poses ----------

const WAIT = { lean: 0.05, head: 0, crouch: 0.94, near: [-34, 40], far: [58, 34], staff: -1.8, grip: 0, both: false, feet: [-46, 44], lift: [0, 0], roar: 0.05, flare: 0.3, lid: 1, power: 0, legs: true };
const COILED = { lean: 0.5, head: -0.3, crouch: 0.56, near: [-58, 26], far: [58, 48], staff: -2.65, feet: [-66, 50], roar: 0.7, flare: 1 };
const RAISED = { lean: -0.2, head: 0.05, crouch: 0.8, near: [-14, -58], far: [40, -50], staff: -2.35, both: true, grip: 20, feet: [-60, 22], lift: [22, 52], roar: 1, flare: 1 };
const CROSSED = { lean: 0.2, head: -0.06, crouch: 0.8, near: [50, 16], far: [60, 0], staff: -0.92, grip: 26, both: true, feet: [-78, 52], lift: [0, 0], roar: 0.4, flare: 0.7, power: 1 };
const THROWN = { lean: -0.12, head: 0.12, crouch: 0.7, near: [-52, 20], far: [66, -10], staff: -2.1, grip: 0, both: false, feet: [-70, 66], lift: [0, 0], roar: 0.3, flare: 0.8, power: 1 };
/** How each choice is shown at the reveal. */
const CHOSEN = {
  heavyStrike: { lean: -0.04, head: -0.12, crouch: 0.88, near: [-62, -58], far: [68, 6], staff: -1.3, both: false, grip: 10, feet: [-60, 54], roar: 1, flare: 1 },
  warleader: { lean: 0, head: -0.18, crouch: 0.96, near: [-64, 6], far: [76, -34], staff: -1.6, both: false, grip: 24, feet: [-44, 46], roar: 1, flare: 0.8 },
  harvest: { lean: -0.02, head: -0.22, crouch: 0.96, near: [-56, 10], far: [62, -34], staff: -1.75, both: false, grip: 0, feet: [-40, 40], roar: 0.2, flare: 1 },
};
export const THEMES = { heavyStrike: ['#fff0b0', '#ffb02c', '#ff5410'], warleader: ['#fff8d6', '#f6cf5a', '#c98a1c'], harvest: ['#f4ffc8', '#b4e84e', '#5f9c2c'] };

// ---------- The place ----------

const layer = (w = W, h = H) => new OffscreenCanvas(w, h);
const kept = new Map();
function once(name, w, h, paint) {
  let canvas = kept.get(name);
  if (canvas === undefined) {
    canvas = layer(w, h);
    paint(canvas.getContext('2d'));
    kept.set(name, canvas);
  }
  return canvas;
}

/** The road at 0:20: a few plain units. Afterwards, both champions stand in front of their castles. */
function road(withChampions) {
  return once(`road${withChampions}`, W, H, (g) => {
    addTerrain({ textures: { exists: () => false, createCanvas: () => ({ getContext: () => g, refresh: () => undefined }) }, add: { image: () => ({ setOrigin: () => undefined }) } });
    CASTLES.forEach(({ x, y }, player) => at(g, x, y + 44, 0.4, () => drawStronghold(g, player, 0.4)));
    for (const player of [0, 1]) {
      ['melee', 'ranged'].forEach((type, i) => {
        const { x, y } = roadPosition(player, 40_000 - i * 9000, i ? 14 : -8);
        at(g, x, y, 0.455, () => {
          if (player) g.scale(-1, 1);
          drawUnit(g, type, 1, 'walk', 0.3, 0.3);
        });
      });
      if (!withChampions) continue;
      const { x, y } = roadPosition(player, 13_000);
      at(g, x, y + 10, 0.455, () => {
        if (player) g.scale(-1, 1);
        drawFigure(g, 'champion', poseOf('champion', 'idle', 0.2, 0.2), undefined, player);
      });
    }
  });
}

const PAD = { x: 500, top: 700 };
const place = (name, paint) =>
  once(name, W + PAD.x * 2, PAD.top + H + 200, (g) => {
    g.translate(PAD.x, PAD.top);
    paint(g);
  });

function sky(g) {
  const paint = g.createLinearGradient(0, -PAD.top, 0, GROUND);
  [[0, '#07040f'], [0.45, '#160b2c'], [0.78, '#46204c'], [1, '#8a3a4a']].forEach(([k, color]) => paint.addColorStop(k, color));
  g.fillStyle = paint;
  g.fillRect(-PAD.x, -PAD.top, W + PAD.x * 2, PAD.top + H + 200);
  for (let i = 0; i < 150; i++) {
    g.globalAlpha = 0.25 + random(i) * 0.6;
    g.fillStyle = '#ffe9d8';
    const r = 0.8 + random(i + 7) * 1.7;
    g.fill(disc(random(i * 3) * (W + 800) - 400, random(i * 5) * 880 - 680, r));
  }
  g.globalAlpha = 1;
}

function moon(g) {
  const { y, r } = MOON;
  const light = g.createRadialGradient(MID, y, r * 0.8, MID, y, r * 2.1);
  light.addColorStop(0, '#ff7a4a88');
  light.addColorStop(1, '#ff7a4a00');
  g.fillStyle = light;
  g.fillRect(MID - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4);
  g.fillStyle = '#ef8450';
  g.fill(disc(MID, y, r));
  g.save();
  g.clip(disc(MID, y, r));
  g.fillStyle = '#d05a3c';
  g.fill(disc(MID + 16, y + 20, r * 0.96));
  g.fillStyle = '#b8472f';
  for (const [x, dy, w] of [[-120, -70, 46], [80, -120, 34], [130, 30, 52], [-60, 90, 40], [-150, 60, 22], [10, -30, 24], [60, 130, 30]]) g.fill(disc(MID + x, y + dy, w, w * 0.86));
  g.fillStyle = '#d9694a';
  for (const [x, dy, w] of [[-116, -64, 38], [84, -115, 27], [135, 36, 43], [-56, 95, 32]]) g.fill(disc(MID + x, y + dy, w, w * 0.86));
  g.restore();
}

function hills(g) {
  g.fillStyle = '#3b1a42';
  g.fill(poly([[-500, 330], [-320, 300], [-180, 338], [0, 286], [90, 318], [210, 300], [330, 346], [520, 360], [760, 360], [930, 340], [1040, 296], [1130, 322], [1270, 280], [1420, 330], [1600, 300], [1780, 330], [1780, 600], [-500, 600]]));
  g.fillStyle = '#2a1233';
  // Ribs of beasts that died here long ago.
  for (const [x, s] of [[20, 1], [1262, -1]]) {
    for (let i = 0; i < 5; i++) g.fill(tube([[x + s * i * 34, 392], [x + s * (i * 34 - 26), 330 - i * 4], [x + s * (i * 34 - 6), 268 + Math.abs(i - 2) * 14], [x + s * (i * 34 + 36), 246 + Math.abs(i - 2) * 16]], [13, 11, 8, 2]));
  }
  for (const [x, h] of [[240, 74], [276, 48], [1010, 58], [1044, 84]]) g.fill(poly([[x - 12, 396], [x - 9, 396 - h], [x + 4, 390 - h], [x + 13, 396]]));
}

function floor(g) {
  g.fillStyle = '#190c20';
  g.fill(poly([[-500, 396], [-200, 388], [60, 394], [300, 389], [520, 393], [760, 393], [980, 389], [1220, 394], [1480, 388], [1780, 396], [1780, 1000], [-500, 1000]]));
  g.fillStyle = '#2a1530';
  for (let i = 0; i < 70; i++) {
    const [x, y] = [random(i * 11) * 2200 - 460, 402 + random(i * 13) * 300];
    g.fill(disc(x, y, 14 + random(i) * 50, 2 + random(i) * 5));
  }
}

/** Glowing cracks around a point, growing with `k`. Flat ones lie on the ground. */
const CRACKS = Array.from({ length: 9 }, (_, i) => {
  const a = (i / 9) * TAU + random(i) * 0.4;
  return Array.from({ length: 6 }, (_, n) => {
    const [far, turn] = [n * 38 * (0.75 + random(i * 7 + n) * 0.6), a + (random(i * 5 + n * 3) - 0.5) * 0.5];
    return [Math.cos(turn) * far, Math.sin(turn) * far];
  });
});
function cracks(g, x, y, k, size, flat, color, alpha) {
  if (k <= 0) return;
  const pen = new Pen(g);
  g.save();
  g.globalAlpha *= alpha;
  for (const crack of CRACKS) {
    const shown = k * (crack.length - 1);
    const points = crack.slice(0, Math.floor(shown) + 1);
    const next = crack[Math.floor(shown) + 1];
    if (next !== undefined) {
      const [last, rest] = [points.at(-1), shown % 1];
      points.push([lerp(last[0], next[0], rest), lerp(last[1], next[1], rest)]);
    }
    const line = points.map(([px, py]) => [x + px * size, y + py * size * flat]);
    pen.stroke(line, flat < 1 ? '#1a0a16' : '#8a2f22', 5 * size);
    pen.stroke(line, color, 2 * size);
  }
  g.restore();
}

/** Everything behind the two. `rise` is how far the camera is up, which the moon follows. */
function world(g, { rise = 0, broken = 0, heat = 0, crater = 0 }) {
  g.drawImage(place('sky', sky), -PAD.x, -PAD.top - rise * 0.9);
  g.save();
  g.translate(0, -rise * 0.72);
  g.drawImage(place('moon', moon), -PAD.x, -PAD.top);
  g.clip(disc(MID, MOON.y, MOON.r));
  cracks(g, MID, MOON.y + 10, broken, 1.25, 1, '#ffe2a0', 0.55 + heat * 0.45);
  g.restore();
  g.save();
  g.translate(0, -rise * 0.25);
  g.drawImage(place('hills', hills), -PAD.x, -PAD.top);
  g.restore();
  g.drawImage(place('floor', floor), -PAD.x, -PAD.top);
  cracks(g, MID, GROUND + 6, crater, 1.7, 0.16, '#ff9a4a', 0.5 + heat * 0.5);
}

/** The camera looks at this height, and at the middle of the world. */
function camera(g, zoom, y, paint) {
  g.save();
  g.translate(MID, H / 2);
  g.scale(zoom, zoom);
  g.translate(-MID, -y);
  paint();
  g.restore();
}

function hero(g, player, x, y, pose, time, wind = 0) {
  g.save();
  g.translate(mirror(player, x), y);
  g.scale(player ? -SCALE : SCALE, SCALE);
  drawChampion(g, 'beast', player, pose, time, wind);
  g.restore();
}
const standing = (pose) => GROUND + 2 - 84 * pose.crouch * SCALE;
function shadows(g, x, width = 100) {
  g.fillStyle = '#08030c99';
  for (const player of [0, 1]) g.fill(disc(mirror(player, x), GROUND + 4, width, 9));
}

/** Small stones that hang in the air when the power is great. */
function pebbles(g, x, time, k, spread = 150) {
  if (k <= 0) return;
  for (let i = 0; i < 12; i++) {
    const up = ((time * (0.25 + random(i) * 0.3) + random(i * 3)) % 1) * k;
    const s = (3 + random(i * 7) * 6) * Math.sin(Math.min(1, up * 1.4) * Math.PI);
    if (s <= 0) continue;
    at(g, x + (random(i * 5) - 0.5) * 2 * spread, GROUND - up * 210, s, () => {
      g.fillStyle = i % 3 ? '#5a3a58' : '#8a5a6a';
      g.fill(poly([[-1, 0.4], [-0.4, -0.9], [0.8, -0.6], [1, 0.5], [0, 1]]));
    }, time * 2 + i);
  }
}
function embers(g, time, alpha) {
  const pen = new Pen(g);
  g.save();
  for (let i = 0; i < 26; i++) {
    const k = (time * (0.05 + random(i) * 0.06) + random(i * 9)) % 1;
    g.globalAlpha = alpha * Math.sin(k * Math.PI);
    pen.fill(disc(random(i * 3) * W + Math.sin(time + i) * 20, GROUND + 10 - k * 420, 1.6 + random(i) * 2), i % 2 ? '#ffb27a' : '#ffd9a0', lit);
  }
  g.restore();
}

// ---------- 0.0 to 0.95 s: only their eyes ----------

function gaze(g, t) {
  g.drawImage(road(false), 0, 0);
  dusk(g, 0.88 * part(t, 0, 0.28));
  const closing = soft(part(t, 0.84, 0.94));
  for (const player of [0, 1]) {
    const own = ease(part(t, 0.12, 0.36));
    const middle = player ? 502 : 218;
    const half = 122 * (1 - closing);
    if (own <= 0 || half < 1) continue;
    g.save();
    g.translate((player ? 1 : -1) * (1 - own) * (W + 80), 0);
    const slant = player ? -16 : 16;
    const edge = [[-60, middle - half - slant], [W + 60, middle - half + slant], [W + 60, middle + half + slant], [-60, middle + half - slant]];
    g.fillStyle = LIGHT[player].warm;
    g.fill(poly(edge.map(([x, y], i) => [x, y + (i < 2 ? -7 : 7) * (1 - closing * 0.4)])));
    g.clip(poly(edge));
    const back = g.createLinearGradient(mirror(player, 0), 0, mirror(player, W), 0);
    back.addColorStop(0, LIGHT[player].deep);
    back.addColorStop(0.55, LIGHT[player].dark);
    back.addColorStop(1, '#0b0713');
    g.fillStyle = back;
    g.fillRect(-60, 0, W + 120, H);
    // They stare. Then the eye catches fire.
    const lid = soft(part(t, 0.44, 0.52));
    const flare = part(t, 0.48, 0.66);
    const scale = 6.4;
    const pose = { ...WAIT, lean: 0.03, legs: false, lid, flare, power: 0.75 * soft(part(t, 0.52, 0.72)) };
    const x = 470 + t * 70;
    g.translate(mirror(player, x), middle + 131 * scale - 8);
    g.scale(player ? -scale : scale, scale);
    drawChampion(g, 'beast', player, pose, t);
    g.restore();
  }
  dusk(g, part(t, 0.9, 0.95));
}

// ---------- 0.95 to 1.9 s: they ignite and leap ----------

const START = 226;
/** How far along the leap they are: up fast, a moment of hanging in the air, then the blow. */
function leaping(t) {
  if (t < 1.3) return 0;
  if (t < 1.62) return 0.84 * (1 - (1 - part(t, 1.3, 1.62)) ** 1.7);
  if (t < 1.8) return lerp(0.84, 0.92, part(t, 1.62, 1.8));
  return lerp(0.92, 1, part(t, 1.8, 1.9) ** 2);
}
const strike = (t) => part(t, 1.8, 1.9) ** 2;
const HIGH = 262;
const path = (k) => {
  const pose = 84 * 0.8 * SCALE;
  return [lerp(START, MID - LOCKED, k ** 1.15), GROUND - pose - HIGH * (1 - (1 - k) ** 2)];
};

/** Bands of the four elements along the way they came. */
function wake(g, player, k, time) {
  if (k <= 0.03) return;
  const pen = new Pen(g);
  FOUR.forEach((name, i) => {
    const points = [];
    const from = Math.max(0, k - 0.62);
    for (let n = 0; n <= 5; n++) {
      const [x, y] = path(lerp(from, k, n / 5));
      const off = (i - 1.5) * 17 * (0.4 + n * 0.12) + Math.sin(time * 16 + i * 2 - n) * 5;
      points.push([mirror(player, x + off * 0.8 - 6), y + off * 0.5 + 6]);
    }
    pen.fill(tube(points, [1, 8, 13, 17, 19, 12]), PALETTES[name].glow[2], lit);
    pen.fill(tube(points, [1, 3, 6, 9, 10, 6]), PALETTES[name].glow[1], lit);
  });
}

function leap(g, t) {
  const k = leaping(t);
  // The camera goes up with them.
  const lifted = Math.min(1, k / 0.84);
  const zoom = lerp(lerp(1, 1.08, part(t, 0.95, 1.3)), lerp(1.22, 1.42, strike(t)), lifted);
  camera(g, zoom, lerp(228, lerp(-32, -10, strike(t)), lifted), () => {
    world(g, { rise: lerp(0, 230, lifted) });
    embers(g, t, 0.8);
    const power = soft(part(t, 1.06, 1.24));
    const coil = soft(part(t, 1.04, 1.26));
    const pose = k === 0 ? blend(WAIT, { ...COILED, power }, coil) : blend(blend(COILED, RAISED, Math.min(1, k * 2.4)), CROSSED, strike(t));
    pose.power = k > 0 ? 1 : power;
    const [x, y] = path(k);
    if (k < 0.3) shadows(g, START, 90);
    for (const player of [0, 1]) {
      pebbles(g, mirror(player, START), t, power * (1 - part(t, 1.5, 1.7)), 110);
      // The power runs through the ground and out along it.
      const ring = part(t, 1.08, 1.4);
      if (ring > 0 && ring < 1) {
        g.lineWidth = 16 * (1 - ring);
        g.strokeStyle = LIGHT[player].warm;
        g.beginPath();
        g.ellipse(mirror(player, START), GROUND + 6, 30 + 260 * ease(ring), (30 + 260 * ease(ring)) * 0.16, 0, 0, TAU);
        g.stroke();
      }
      dust(g, mirror(player, START), part(t, 1.3, 1.75), 8, 110);
      wake(g, player, k, t);
      hero(g, player, k === 0 ? START : x, k === 0 ? standing(pose) : y, pose, t, 0.15 + power * 0.2 + lifted * 0.6);
    }
  });
  dusk(g, 1 - part(t, 0.95, 1.04));
}

function dust(g, x, k, count, reach) {
  if (k <= 0 || k >= 1) return;
  g.save();
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? 1 : -1;
    g.globalAlpha = 0.75 * (1 - k);
    g.fillStyle = i % 3 ? '#8a5a62' : '#b98672';
    g.fill(disc(x + side * (12 + random(i) * reach * 0.4 + reach * ease(k) * (0.4 + random(i * 3) * 0.7)), GROUND - 4 - random(i * 5) * 34 * ease(k), 12 + 26 * ease(k) * (0.5 + random(i)), 9 + 17 * ease(k)));
  }
  g.restore();
}

// ---------- 1.9 to 3 s: the blow, the fall and the crash ----------

/** The picture holds for a moment at the blow. */
const held = (t) => (t < 2.1 ? 1.9 + (t - 1.9) * 0.1 : 1.92 + (t - 2.1));
const UP = path(1)[1];
const CRASH = 2.36;

function shake(g, t, from, seconds, size) {
  const k = 1 - part(t, from, from + seconds);
  if (t < from || k <= 0) return;
  g.translate(Math.sin(t * 83) * size * k * k, Math.sin(t * 71 + 1) * size * k * k);
}

function crash(g, t) {
  g.save();
  shake(g, t, 1.9, 0.3, 15);
  shake(g, t, CRASH, 0.4, 17);
  const falling = part(t, 2.12, CRASH) ** 2;
  const back = soft(part(t, CRASH, 2.92));
  const landed = t >= CRASH;
  const zoom = landed ? lerp(1.3, 1, back) : lerp(1.42 + 0.1 * (1 - part(t, 1.9, 2.1)), 1.3, falling);
  const look = landed ? lerp(250, H / 2, back) : lerp(-10, 250, falling);
  camera(g, zoom, look, () => {
    world(g, { rise: lerp(230, 0, landed ? 1 : falling), broken: part(t, 1.92, 2.25), heat: 1 - back * 0.7, crater: part(t, CRASH, 2.6) });
    const settle = part(t, CRASH, 2.9);
    // Deep in the knees when they land, then up into the lock.
    const dip = landed ? Math.sin(Math.min(1, settle * 1.6) * Math.PI) * (1 - settle) : 0;
    const pose = blend({ ...CROSSED, feet: [-62, 26], lift: [26, 46], roar: 1, flare: 1 }, { ...CROSSED, crouch: 0.8 - dip * 0.3, roar: lerp(1, 0.4, settle) }, landed ? 1 : falling * 0.6);
    const y = landed ? standing(pose) : lerp(UP, standing(CROSSED), falling);
    if (landed) shadows(g, MID - LOCKED);
    for (const player of [0, 1]) hero(g, player, MID - LOCKED, y, pose, held(t), 0.35 + (landed ? 0 : falling * 0.6));
    contact(g, MID, y - standing(CROSSED) + MEET, t, 1, 0.75);
    if (landed) {
      dust(g, MID, settle, 22, 420);
      rocks(g, MID, t - CRASH);
    }
    embers(g, t, back);
    blow(g, MID, UP - standing(CROSSED) + MEET, t - 1.9, 0.8);
  });
  g.restore();
}

/** Pieces of the ground, thrown up by the crash. */
function rocks(g, x, t) {
  if (t > 0.9) return;
  for (let i = 0; i < 16; i++) {
    const side = i % 2 ? 1 : -1;
    const [vx, vy] = [side * (120 + random(i) * 420), -(260 + random(i * 3) * 420)];
    const y = GROUND + vy * t + 900 * t * t;
    if (y > GROUND + 12) continue;
    at(g, x + side * 40 + vx * t, y, 7 + random(i * 7) * 13, () => {
      g.fillStyle = '#3a1f3c';
      g.fill(poly([[-1, 0.4], [-0.5, -0.9], [0.7, -0.7], [1, 0.4], [0, 1]]));
      g.fillStyle = '#7a4658';
      g.fill(poly([[-0.5, -0.9], [0.7, -0.7], [0.3, -0.2], [-0.5, -0.2]]));
    }, t * 7 + i);
  }
}

// ---------- The choice ----------

function choosing(g, t, calm) {
  const tension = calm ? 0 : soft(part(t, 5, 7));
  const beat = calm ? 0.7 : 1.7;
  // Back and forth evenly, and always back to the middle.
  const push = Math.sin(t * beat) * (calm ? 4 : 10) + Math.sin(t * 46) * tension * 4;
  world(g, { broken: calm ? 0 : 1, heat: tension, crater: calm ? 0 : 1 });
  sides(g, 0.2 + tension * 0.18, 420);
  embers(g, t, 0.8);
  shadows(g, MID - LOCKED);
  const pose = { ...CROSSED, lean: CROSSED.lean + Math.sin(t * beat) * 0.02, crouch: 0.8 - tension * 0.03, roar: 0.32 + Math.sin(t * beat * 1.3) * 0.1 + tension * 0.6, flare: 0.55 + tension * 0.45 };
  const time = calm ? t * 0.45 : t * (1 + tension * 0.25);
  if (!calm) for (const x of [MID - 230, MID + 230]) pebbles(g, x, t, 0.35 + tension * 0.65, 190);
  for (const player of [0, 1]) hero(g, player, MID - LOCKED + (player ? -push : push), standing(pose), pose, time, 0.3 + tension * 0.35);
  contact(g, MID + push, MEET, calm ? t * 0.4 : t, calm ? 0 : tension, 0.5);
}

// ---------- The reveal, and back to the road ----------

const APART = 300;

/** What each choice looks like, behind the champion who chose it. */
function aura(g, power, x, k, time) {
  if (k <= 0) return;
  const pen = new Pen(g);
  const [hot, warm, deep] = THEMES[power];
  g.save();
  g.globalAlpha *= Math.min(1, k * 1.6);
  const light = g.createRadialGradient(x, 230, 10, x, 230, 270);
  light.addColorStop(0, `${warm}bb`);
  light.addColorStop(1, `${warm}00`);
  g.fillStyle = light;
  g.fillRect(x - 280, -60, 560, GROUND + 60);
  if (power === 'heavyStrike') {
    // A crown of blades: one great blow.
    for (const [size, color] of [[1, deep], [0.74, warm], [0.42, hot]]) {
      for (let i = 0; i < 11; i++) {
        const a = -Math.PI / 2 + (i - 5) * 0.34;
        const long = (235 + (i % 2) * 80 + Math.sin(time * 9 + i) * 10) * size * ease(k);
        const [dx, dy] = [Math.cos(a), Math.sin(a)];
        pen.fill(poly([[x - dy * 19 * size, 235 + dx * 19 * size], [x + dx * long, 235 + dy * long], [x + dy * 19 * size, 235 - dx * 19 * size]]), color, lit);
      }
    }
  } else if (power === 'warleader') {
    // An army behind it raises its spears and banners.
    for (let i = 0; i < 12; i++) {
      const px = x + (i - 5.5) * 38;
      const up = 118 + (i % 3) * 30 + Math.sin(time * 5 + i) * 5;
      const top = GROUND - (up + 64) * ease(clamp(k * 1.4 - (i % 4) * 0.09));
      pen.fill(tube([[px, GROUND], [px + (i - 5.5) * 2, top]], [6, 5]), deep, lit);
      pen.fill(poly([[px + (i - 5.5) * 2 - 8, top + 4], [px + (i - 5.5) * 2, top - 26], [px + (i - 5.5) * 2 + 8, top + 4]]), hot, lit);
      if (i % 3 === 1) pen.fill(poly([[px + 4, top + 12], [px + 40, top + 18 + Math.sin(time * 7 + i) * 4], [px + 30, top + 32], [px + 42, top + 46], [px + 5, top + 48]]), warm, lit);
    }
  } else {
    // All four elements flow in, and leaves whirl around.
    FOUR.forEach((name, i) => {
      for (const lane of [0, 1]) {
        const a = time * 2.6 + (i / 4) * TAU + lane * 0.5;
        const points = [];
        for (let n = 0; n <= 5; n++) {
          const r = (205 - lane * 45) * (1 - (5 - n) * 0.0) * (1.25 - 0.35 * ease(k));
          points.push([x + Math.cos(a - n * 0.24) * r, 250 + Math.sin(a - n * 0.24) * r * 0.62]);
        }
        pen.fill(tube(points, [18, 15, 11, 8, 4, 1]), PALETTES[name].glow[lane ? 0 : 1], lit);
      }
    });
    for (let i = 0; i < 16; i++) {
      const n = (time * 0.7 + i / 16) % 1;
      const a = i * 2.4 + n * 3;
      at(g, x + Math.cos(a) * (190 - n * 120), GROUND - n * 330, 9, () => {
        g.fillStyle = i % 2 ? warm : deep;
        g.fill(poly([[-1, 0], [0, -0.55], [1.1, 0], [0, 0.55]]));
      }, a);
    }
  }
  g.restore();
}

function reveal(g, t, own, enemy, calm) {
  const leaving = soft(part(t, 1.06, 1.42));
  if (leaving > 0) g.drawImage(road(true), 0, 0);
  g.save();
  g.globalAlpha = 1 - leaving;
  const shown = calm ? 1 : ease(part(t, 0, 0.3));
  const gain = soft(part(t, calm ? 0.25 : 0.3, calm ? 0.8 : 0.5));
  camera(g, 1 + leaving * (calm ? 0 : 0.25), H / 2, () => {
    if (!calm) shake(g, t, 0, 0.25, 9);
    world(g, { broken: calm ? 0 : 1, heat: calm ? 0 : 1 - part(t, 0, 0.5), crater: calm ? 0 : 1 });
    const x = lerp(MID - LOCKED, MID - APART, shown);
    shadows(g, x);
    for (const player of [0, 1]) aura(g, player ? enemy : own, mirror(player, x), gain, calm ? t * 0.4 : t);
    const skid = calm ? 0 : part(t, 0, 0.5);
    for (const player of [0, 1]) {
      const thrown = blend(CROSSED, THROWN, calm ? 1 : part(t, 0, 0.12));
      const pose = { ...blend(thrown, CHOSEN[player ? enemy : own], gain), power: 1 };
      hero(g, player, x, standing(pose), pose, 7 + t * (calm ? 0.4 : 1), 0.25 + 0.4 * (1 - shown));
      if (skid > 0 && skid < 1) dust(g, mirror(player, x + 60), skid, 9, 120);
    }
    if (!calm) {
      // Where they were locked, everything bursts apart. No flash.
      const k = part(t, 0, 0.42);
      if (k < 1) {
        FOUR.forEach((name, i) => {
          g.lineWidth = 34 * (1 - k);
          g.strokeStyle = PALETTES[name].glow[1];
          g.beginPath();
          g.ellipse(MID, MEET, 40 + 460 * ease(k), 40 + 460 * ease(k), 0, i * (TAU / 4) + 0.5 + k, (i + 1) * (TAU / 4) + 0.44 + k);
          g.stroke();
        });
      }
    }
  });
  g.restore();
  if (!calm) comets(g, part(t, 1.04, 1.4));
  arrival(g, t - 1.36, calm);
}

/** Their light flies down to the road, to where each champion really stands. */
function comets(g, k) {
  if (k <= 0 || k >= 1) return;
  const pen = new Pen(g);
  for (const player of [0, 1]) {
    const to = roadPosition(player, 13_000);
    const from = [mirror(player, MID - APART), 250];
    const point = (n) => {
      const m = clamp(n);
      return [lerp(from[0], to.x, m), lerp(from[1], to.y - 40, m) - Math.sin(m * Math.PI) * 90];
    };
    const s = soft(k);
    for (const [size, color] of [[1, LIGHT[player].deep], [0.66, LIGHT[player].warm], [0.34, LIGHT[player].hot]]) pen.fill(tube([point(s - 0.4), point(s - 0.2), point(s - 0.08), point(s)], [1, 16 * size, 34 * size, 46 * size]), color, lit);
  }
}
/** After the scene. In the game, the effects on the road do this. */
export function arrival(g, t, calm) {
  const k = part(t, 0, 0.8);
  if (t <= 0 || k >= 1) return;
  for (const player of [0, 1]) {
    const { x, y } = roadPosition(player, 13_000);
    for (const late of calm ? [0] : [0, 0.16]) {
      const n = part(k, late, 1);
      g.save();
      g.globalAlpha = 1 - n;
      g.lineWidth = 12 * (1 - n);
      g.strokeStyle = LIGHT[player].warm;
      g.beginPath();
      g.ellipse(x, y + 10, 20 + 110 * ease(n), (20 + 110 * ease(n)) * 0.4, 0, 0, TAU);
      g.stroke();
      g.restore();
    }
  }
}

// ---------- The calm version: a slow face-off that fades into the lock ----------

let fading;
function fade(g, alpha, paint) {
  if (alpha <= 0) return;
  fading ??= layer();
  const f = fading.getContext('2d');
  f.setTransform(1, 0, 0, 1, 0, 0);
  f.clearRect(0, 0, W, H);
  paint(f);
  g.save();
  g.globalAlpha *= clamp(alpha);
  g.drawImage(fading, 0, 0);
  g.restore();
}
function calmClash(g, t) {
  g.drawImage(road(false), 0, 0);
  const wide = (f) =>
    camera(f, 1.12, 268, () => {
      world(f, {});
      embers(f, t, 0.6);
      shadows(f, MID - 270);
      const pose = { ...WAIT, lid: soft(part(t, 0.5, 1)), flare: 0.3 + 0.5 * part(t, 0.8, 1.6), power: soft(part(t, 0.7, 1.7)) };
      for (const player of [0, 1]) hero(f, player, MID - 270 + t * 9, standing(pose), pose, t * 0.45, 0.15);
    });
  fade(g, soft(part(t, 0, 0.6)), wide);
  fade(g, soft(part(t, 1.8, 2.6)), (f) => choosing(f, 0, true));
}

// ---------- Everything together ----------

/** `moment` is what `AscensionCinematic.update` gets. */
export function drawFirstClash(g, { phase, progress, own, enemy, calm }) {
  const t = progress * LENGTHS[phase];
  if (phase === 'choosing') choosing(g, t, calm);
  else if (phase === 'reveal') reveal(g, t, own, enemy, calm);
  else if (calm) calmClash(g, t);
  else if (t < 0.95) gaze(g, t);
  else if (t < 1.9) leap(g, t);
  else crash(g, t);
}
export const roadAfter = () => road(true);
