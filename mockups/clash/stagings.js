/* global OffscreenCanvas */
// Three ways to stage the 3 seconds, and the lock that each of them ends in. Everything follows from
// the time it is given, so that it can start anywhere. Both sides are the same picture, mirrored.
import { Pen, tube } from '../../src/render/drawings/draw.ts';
import { drawFigure, FOUR, PALETTES } from '../../src/render/drawings/drawFigure.ts';
import { poseOf } from '../../src/render/drawings/poses.ts';
import { drawStronghold } from '../../src/render/drawings/buildings.ts';
import { drawUnit } from '../../src/render/drawings/levelUnits.ts';
import { CASTLES, roadPosition } from '../../src/render/map.ts';
import { addTerrain } from '../../src/render/Terrain.ts';
import { at, burst, clamp, disc, ease, lit, poly } from '../evolving/common.js';
import { drawCards } from './cards.js';
import { drawChampion, LIGHT } from './champion.js';

export const SECONDS = 3;
const [W, H] = [1280, 720];
const [MID, TAU] = [W / 2, Math.PI * 2];
/** The choices cover everything below this. */
const PANEL = 412;
const part = (t, from, to) => clamp((t - from) / (to - from));
const soft = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, k) => a + (b - a) * k;
const during = (t, from, to, fade = 0.12) => Math.min(part(t, from, from + fade), 1 - part(t, to - fade, to));
const layer = () => new OffscreenCanvas(W, H);

function blend(a, b, k) {
  const out = { ...a };
  for (const [key, value] of Object.entries(b)) {
    const old = a[key];
    if (typeof value === 'number') out[key] = lerp(old ?? 0, value, k);
    else if (Array.isArray(value)) out[key] = value.map((v, i) => lerp(old?.[i] ?? 0, v, k));
    else out[key] = value;
  }
  return out;
}

// ---------- Pieces ----------

let field;
/** The battle as it stood when it stopped. */
function battlefield() {
  if (field) return field;
  field = layer();
  const g = field.getContext('2d');
  addTerrain({ textures: { exists: () => false, createCanvas: () => ({ getContext: () => g, refresh: () => undefined }) }, add: { image: () => ({ setOrigin: () => undefined }) } });
  CASTLES.forEach(({ x, y }, player) => at(g, x, y + 44, 0.4, () => drawStronghold(g, player, 0.4)));
  const types = ['melee', 'armored', 'ranged', 'antiArmor', 'melee', 'ranged', 'melee'];
  for (const player of [1, 0]) {
    types.forEach((type, i) => {
      const { x, y } = roadPosition(player, 46_000 - i * 4600, i % 2 ? 16 : -14);
      at(g, x, y, 0.455, () => {
        if (player) g.scale(-1, 1);
        if (i === 1) drawFigure(g, 'champion', poseOf('champion', 'attack', 0.4, 0.4), undefined, player);
        else drawUnit(g, type, 1 + (i % 3), 'attack', (i * 0.17) % 1, 0.3);
      });
    });
  }
  return field;
}

let sheet;
/** One of the two. Without a design, it is a flat sketch in the colour of its tribe. */
function hero(g, player, design, x, y, scale, pose, time, { wind = 0, turn = 0, alpha = 1, shade = 0 } = {}) {
  const paint = (canvas, name) => {
    canvas.save();
    canvas.translate(player ? W - x : x, y);
    canvas.scale(player ? -scale : scale, scale);
    canvas.rotate(turn);
    drawChampion(canvas, name, player, pose, time, wind);
    canvas.restore();
  };
  if (design !== null && alpha === 1 && shade === 0) {
    paint(g, design);
    return;
  }
  sheet ??= layer();
  const s = sheet.getContext('2d');
  s.setTransform(1, 0, 0, 1, 0, 0);
  s.clearRect(0, 0, W, H);
  s.setTransform(g.getTransform());
  paint(s, design ?? 'mask');
  s.setTransform(1, 0, 0, 1, 0, 0);
  s.globalCompositeOperation = 'source-atop';
  s.globalAlpha = design === null ? 0.66 : shade;
  s.fillStyle = design === null ? ['#3f79b8', '#b8423f'][player] : '#05030a';
  s.fillRect(0, 0, W, H);
  s.globalAlpha = 1;
  s.globalCompositeOperation = 'source-over';
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha *= alpha;
  g.drawImage(sheet, 0, 0);
  g.restore();
}

export function dusk(g, alpha, color = '#0b0713') {
  g.save();
  g.globalAlpha *= clamp(alpha);
  g.fillStyle = color;
  g.fillRect(-200, -200, W + 400, H + 400);
  g.restore();
}

/** Blue light on your side and red light on the other. */
export function sides(g, alpha, reach = 520) {
  g.save();
  g.globalAlpha *= clamp(alpha);
  for (const player of [0, 1]) {
    const x = player ? W : 0;
    const light = g.createLinearGradient(x, 0, player ? W - reach : reach, 0);
    light.addColorStop(0, LIGHT[player].deep);
    light.addColorStop(1, `${LIGHT[player].deep}00`);
    g.fillStyle = light;
    g.fillRect(player ? W - reach : 0, -200, reach, H + 400);
  }
  g.restore();
}

/** One flash, and the shapes that fly out of a blow. */
export function blow(g, x, y, t, size = 1, flat = 1) {
  if (t < 0 || t > 1.1) return;
  const pen = new Pen(g);
  g.save();
  g.globalAlpha *= 0.9 * (1 - part(t, 0.02, 0.14));
  g.fillStyle = '#fff8e6';
  g.fillRect(-300, -300, W + 600, H + 600);
  g.restore();
  // Long wedges of light.
  const fade = 1 - part(t, 0.12, 0.42);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU + 0.17;
    const long = size * (340 + ((i * 83) % 240)) * ease(t / 0.16);
    const [dx, dy] = [Math.cos(a), Math.sin(a)];
    const w = 17 * size * fade;
    pen.fill(poly([[x - dy * w, y + dx * w], [x + dx * long, y + dy * long * flat], [x + dy * w, y - dx * w]]), PALETTES[FOUR[i % 4]].glow[1], lit);
  }
  FOUR.forEach((name, i) => {
    const k = part(t, 0.02, 0.6);
    if (k <= 0 || k >= 1) return;
    g.save();
    g.lineWidth = 60 * size * (1 - k);
    g.strokeStyle = PALETTES[name].glow[1];
    g.beginPath();
    // A quarter for each element, so that the ring belongs to all four.
    g.ellipse(x, y, size * (60 + 760 * ease(k)), size * flat * (60 + 760 * ease(k)), 0, i * (TAU / 4) + 0.5 + k, (i + 1) * (TAU / 4) + 0.44 + k);
    g.stroke();
    g.restore();
    at(g, x, y, 1, () => burst(g, name, 0, 0, 8, 360 * size, part(t, 0, 1)), i * 0.62);
  });
}

/** Where the weapons or antlers touch: a hot point that spits sparks. */
export function contact(g, x, y, time, heat, size = 1) {
  const pen = new Pen(g);
  const pulse = 1 + Math.sin(time * 9) * 0.08;
  const light = g.createRadialGradient(x, y, 0, x, y, 130 * size);
  light.addColorStop(0, '#fff3c4cc');
  light.addColorStop(0.3, '#ffb84a66');
  light.addColorStop(1, '#ffb84a00');
  g.fillStyle = light;
  g.fillRect(x - 130 * size, y - 130 * size, 260 * size, 260 * size);
  pen.fill(disc(x, y, 13 * size * pulse), '#fff8e0', lit);
  const count = Math.round(8 + heat * 12);
  for (let i = 0; i < count; i++) {
    const k = (time * (0.9 + (i % 3) * 0.2) + i * 0.37) % 1;
    const a = -Math.PI / 2 + Math.sin(i * 7.3) * 1.5;
    const far = (60 + ((i * 41) % 90)) * size * ease(k);
    const [px, py] = [x + Math.cos(a) * far, y + Math.sin(a) * far + k * k * 70 * size];
    pen.fill(tube([[px, py], [px - Math.cos(a) * 13, py - Math.sin(a) * 13 - k * 8]], [6 * (1 - k) * size, 1]), PALETTES[FOUR[i % 4]].glow[1], lit);
  }
}

/** The four elements circling slowly behind the two, faster when time runs out. */
function swirl(g, x, y, r, time, heat, alpha = 1, flat = 0.36) {
  const pen = new Pen(g);
  g.save();
  g.globalAlpha *= alpha;
  FOUR.forEach((name, i) => {
    for (const lane of [0, 1]) {
      const a = time * (0.7 + heat * 0.5) + (i / 4) * TAU + lane * 0.4;
      const points = [];
      for (let k = 0; k <= 5; k++) {
        const b = a - k * 0.16;
        points.push([x + Math.cos(b) * r * (1 + lane * 0.14), y + Math.sin(b) * r * flat * (1 + lane * 0.14)]);
      }
      pen.fill(tube(points, [20 + heat * 9, 16, 12, 8, 4, 1]), PALETTES[name].glow[lane ? 1 : 2], lit);
    }
  });
  g.restore();
}

/** Bands of all four elements, streaming behind someone who runs or flies. */
function trail(g, from, to, width, time, alpha) {
  const pen = new Pen(g);
  g.save();
  g.globalAlpha *= clamp(alpha);
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const long = Math.hypot(dx, dy) || 1;
  FOUR.forEach((name, i) => {
    const off = (i - 1.5) * width;
    const point = (k, wave) => [from[0] + dx * k - (dy / long) * (off + wave), from[1] + dy * k + (dx / long) * (off + wave)];
    const s = (k) => Math.sin(time * 14 + i * 1.7 + k * 4) * width * 0.35;
    pen.fill(tube([point(0, s(0)), point(0.35, s(1)), point(0.7, s(2)), point(1, 0)], [1, width * 0.7, width * 1.05, width * 0.8]), PALETTES[name].glow[2], lit);
    pen.fill(tube([point(0.3, s(0.8)), point(0.7, s(2)), point(1, 0)], [1, width * 0.45, width * 0.4]), PALETTES[name].glow[1], lit);
  });
  g.restore();
}

function rush(g, time, alpha, y0 = 0, y1 = H) {
  g.save();
  g.globalAlpha *= clamp(alpha);
  for (let i = 0; i < 34; i++) {
    const y = y0 + ((i * 97) % (y1 - y0));
    const x = ((i * 311 + time * (1800 + (i % 5) * 500)) % (MID + 500)) - 400;
    for (const player of [0, 1]) {
      g.fillStyle = LIGHT[player].warm;
      g.fillRect(player ? W - x - 260 : x, y, 260, 2 + (i % 3) * 2);
    }
  }
  g.restore();
}

const running = (time) => {
  const p = (time * 2.6) % 1;
  const foot = (k) => {
    const a = k * TAU;
    return [Math.cos(a) * 62, Math.max(0, Math.sin(a)) * 44];
  };
  const [a, b] = [foot(p), foot(p + 0.5)];
  return { lean: 0.62, head: -0.35, crouch: 0.82 + Math.abs(Math.sin(p * TAU)) * 0.1, near: [-44, 26], far: [66, 6], staff: -2.7, feet: [a[0], b[0]], lift: [a[1], b[1]], roar: 0.8, flare: 1 };
};
const CROSSED = { lean: 0.2, head: -0.06, near: [22, 20], staff: -0.5, grip: 42, both: true, crouch: 0.84, feet: [-74, 52], roar: 0.5, flare: 0.7 };
const RAISED = { lean: -0.15, head: -0.1, near: [-20, -56], far: [50, -50], staff: -2.3, both: true, roar: 1, flare: 1 };
const RAMMING = { lean: 0.42, head: 0.42, near: [-56, 34], far: [52, 50], staff: -2.75, both: false, legs: false, roar: 0.35, flare: 0.8 };

// ---------- The three locks ----------

/** Both push. It goes back and forth evenly, and comes back to the middle. */
const shove = (time, tension) => Math.sin(time * 1.8) * 9 + Math.sin(time * 47) * tension * 5;

function lockWeapons(g, design, time, tension) {
  const push = shove(time, tension);
  dusk(g, 1);
  sides(g, 0.55, 640);
  swirl(g, MID, 250, 470, time, tension, 0.5);
  const strain = { ...CROSSED, legs: false, crouch: 0.84, lean: 0.2 + Math.sin(time * 1.8) * 0.02, roar: 0.35 + Math.sin(time * 2.3) * 0.12 + tension * 0.5, flare: 0.5 + tension * 0.5 };
  for (const player of [0, 1]) hero(g, player, design, 424 + (player ? -push : push), 478, 1.64, strain, time, { wind: 0.25 + tension * 0.3 });
  contact(g, MID + push, 336, time, tension, 0.8);
}

function plain(g, ground, moonY = 200, moon = 1) {
  const sky = g.createLinearGradient(0, 0, 0, ground);
  sky.addColorStop(0, '#120a26');
  sky.addColorStop(1, '#5a2850');
  g.fillStyle = sky;
  g.fillRect(-200, -200, W + 400, H + 400);
  g.save();
  g.globalAlpha *= moon;
  g.fillStyle = '#d9643f';
  g.fill(disc(MID, moonY, 235));
  g.fillStyle = '#b8432f';
  g.fill(disc(MID, moonY, 205));
  g.restore();
  g.fillStyle = '#1d1024';
  g.fill(poly([[-200, ground], [120, ground - 26], [330, ground - 6], [560, ground - 12], [820, ground - 6], [1010, ground - 22], [1480, ground], [1480, H + 200], [-200, H + 200]]));
}

function lockGround(g, design, time, tension) {
  const push = shove(time, tension) * 0.8;
  plain(g, 394, 190);
  sides(g, 0.4);
  const scale = 1.1;
  const strain = { ...CROSSED, crouch: 0.8, lean: 0.24, roar: 0.35 + tension * 0.6, flare: 0.5 + tension * 0.5 };
  g.fillStyle = '#0b071366';
  for (const player of [0, 1]) g.fill(disc((player ? W - 500 : 500) + push, 404, 120, 12));
  for (const player of [0, 1]) hero(g, player, design, 492 + (player ? -push : push), 402 - 84 * 0.8 * scale, scale, strain, time, { wind: 0.3 + tension * 0.3 });
  contact(g, MID + push, 234, time, tension, 0.6);
}

/** The land from a low camera. `horizon` 0 is the map as players know it. */
function tilted(g, horizon, dark) {
  g.drawImage(battlefield(), 0, 0, W, H, 0, horizon, W, H - horizon);
  g.save();
  g.globalAlpha *= dark;
  g.fillStyle = '#0b0713';
  g.fillRect(0, horizon, W, H - horizon);
  g.restore();
}
function sky(g, horizon) {
  const paint = g.createLinearGradient(0, 0, 0, Math.max(1, horizon));
  paint.addColorStop(0, '#0d0820');
  paint.addColorStop(1, '#4b2a63');
  g.fillStyle = paint;
  g.fillRect(-200, -200, W + 400, horizon + 200);
  g.fillStyle = '#ffffff88';
  for (let i = 0; i < 40; i++) g.fillRect((i * 173) % W, (i * 71) % 260, 2 + (i % 2), 2 + (i % 2));
}

function lockAntlers(g, design, time, tension) {
  const push = shove(time, tension);
  sky(g, 362);
  sides(g, 0.45);
  swirl(g, MID, 215, 520, time, tension, 0.4, 0.3);
  const strain = { ...RAMMING, lean: 0.42 + Math.sin(time * 1.8) * 0.015, roar: 0.25 + tension * 0.7, flare: 0.6 + tension * 0.4 };
  for (const player of [0, 1]) hero(g, player, design, 352 + (player ? -push : push), 446, 1.62, strain, time, { wind: 0.4 + tension * 0.3 });
  contact(g, MID + push, 178, time, tension, 0.8);
  tilted(g, 362, 0.45);
}

export const LOCKS = {
  tear: { name: '1: Weapons crossed', note: 'Close, from the chest up. Weapon against weapon, face to face. The heads are the largest of the three.', draw: lockWeapons },
  leap: { name: '2: Feet in the ground', note: 'Both from head to toe, so you see them push with their whole body. The heads are the smallest of the three.', draw: lockGround },
  giants: { name: '3: Antler to antler', note: 'Like fighting stags. The wide shape fits the upper part of the screen best, and it could only be these two.', draw: lockAntlers },
};
export function drawLock(g, kind, design, time, tension) {
  g.save();
  g.beginPath();
  g.rect(0, 0, W, PANEL);
  g.clip();
  LOCKS[kind].draw(g, design, time, tension);
  g.restore();
}

/** The last 0.8 seconds of every staging: pulling back into the lock, while the choices rise. */
function settle(g, kind, design, t) {
  const k = soft(part(t, 2.2, 2.85));
  const zoom = lerp(1.75, 1, k);
  g.save();
  g.translate(MID, lerp(330, 200, k));
  g.scale(zoom, zoom);
  g.translate(-MID, -200);
  LOCKS[kind].draw(g, design, t, 0.6 * (1 - k));
  g.restore();
}
/** At the blow, the picture holds for a moment. */
const held = (t) => (t < 1.9 ? t : t < 2.12 ? 1.9 + (t - 1.9) * 0.08 : t);

function shake(g, t, from, seconds, size) {
  const k = 1 - part(t, from, from + seconds);
  if (t < from || k <= 0) return;
  g.translate(Math.sin(t * 91) * size * k, Math.sin(t * 77 + 1) * size * k);
}

// ---------- 1: The Tear ----------

const SPLIT = [[790, -40], [700, 90], [742, 130], [640, 300], [690, 345], [585, 520], [628, 560], [520, 760]];

function tear(g, t, design) {
  shake(g, t, 1.9, 0.5, 16);
  if (t < 1.38) {
    g.drawImage(battlefield(), 0, 0);
    dusk(g, 0.7 * part(t, 0, 0.3));
    const open = ease(part(t, 0.16, 0.42));
    for (const player of [0, 1]) {
      g.save();
      g.translate((player ? 1 : -1) * (1 - open) * 760, 0);
      const edge = SPLIT.map(([x, y]) => [x + (player ? 5 : -5), y]);
      g.clip(poly([...edge, [player ? W + 40 : -40, 760], [player ? W + 40 : -40, -40]]));
      const back = g.createLinearGradient(player ? W : 0, 0, MID, H);
      back.addColorStop(0, LIGHT[player].deep);
      back.addColorStop(1, LIGHT[player].dark);
      g.fillStyle = back;
      g.fillRect(0, 0, W, H);
      const roar = during(t, player ? 0.86 : 0.58, player ? 1.26 : 0.98);
      // Rays from behind the head.
      g.save();
      g.globalAlpha = 0.16 + roar * 0.2;
      g.fillStyle = LIGHT[player].warm;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU + t * 0.25;
        const x = player ? W - 330 : 330;
        g.fill(poly([[x, 360], [x + Math.cos(a) * 1100, 360 + Math.sin(a) * 1100], [x + Math.cos(a + 0.17) * 1100, 360 + Math.sin(a + 0.17) * 1100]]));
      }
      g.restore();
      const jolt = Math.sin(t * 80) * 5 * roar;
      const pose = { lean: 0.06 + roar * 0.14, head: -0.14 * roar, roar, flare: Math.max(roar, part(t, 0.45, 0.6) * 0.65), near: [-60, 26 - roar * 16], staff: -1.72, legs: false };
      hero(g, player, design, 232 + part(t, 0.4, 1.3) * 26 + jolt, 860, 3.1, pose, t, { wind: 0.2 });
      g.restore();
    }
    const pen = new Pen(g);
    const crack = SPLIT.slice(0, 2 + Math.floor(part(t, 0.02, 0.18) * 6));
    pen.stroke(crack, '#0b0713', 20 * (1 - part(t, 1.26, 1.38)));
    pen.stroke(crack, '#fff3c4', 8);
    if (t < 1.28) return;
    // The halves give way to the charge.
    dusk(g, part(t, 1.28, 1.38));
    return;
  }
  if (t < 1.9) {
    const k = part(t, 1.36, 1.9);
    dusk(g, 1);
    sides(g, 0.7, 700);
    rush(g, t, 0.5);
    const zoom = lerp(1, 1.35, k * k);
    g.save();
    g.translate(MID, 400);
    g.scale(zoom, zoom);
    g.translate(-MID, -400);
    const x = lerp(-60, 470, k * (0.55 + 0.45 * k));
    for (const player of [0, 1]) {
      const side = (v) => (player ? W - v : v);
      trail(g, [side(x - 520), 330], [side(x + 10), 390], 34, t, 1);
      hero(g, player, design, x, 470, 1.6, running(t), t, { wind: 1 });
    }
    g.restore();
    return;
  }
  if (t < 2.2) {
    g.save();
    g.translate(MID, 330);
    g.scale(1.75, 1.75);
    g.translate(-MID, -200);
    lockWeapons(g, design, held(t), 0.6);
    g.restore();
  } else settle(g, 'tear', design, t);
  blow(g, MID, lerp(560, 336, soft(part(t, 2.2, 2.85))), t - 1.9);
}

// ---------- 2: The Leap ----------

function leap(g, t, design) {
  shake(g, t, 1.9, 0.3, 14);
  shake(g, t, 2.36, 0.4, 18);
  const ground = 640;
  if (t < 0.95) {
    g.drawImage(battlefield(), 0, 0);
    dusk(g, 0.85 * part(t, 0, 0.3));
    // Two slits: nothing but eyes.
    for (const player of [0, 1]) {
      const own = ease(part(t, 0.16 + player * 0.14, 0.4 + player * 0.14));
      const top = player ? 372 : 118;
      g.save();
      g.translate((player ? 1 : -1) * (1 - own) * W, 0);
      const slant = player ? -26 : 26;
      g.clip(poly([[0, top], [W, top + slant], [W, top + 230 + slant], [0, top + 230]]));
      const back = g.createLinearGradient(0, 0, W, 0);
      back.addColorStop(player ? 1 : 0, LIGHT[player].deep);
      back.addColorStop(player ? 0 : 1, LIGHT[player].dark);
      g.fillStyle = back;
      g.fillRect(0, top - 40, W, 320);
      const flare = part(t, 0.5 + player * 0.12, 0.64 + player * 0.12);
      hero(g, player, design, 460 + t * 40, top + 115 + 7.2 * { mask: 105, face: 112, beast: 131 }[design ?? 'mask'], 7.2, { lean: 0.03, head: 0.06, roar: 0, flare, legs: false, near: [-60, 60] }, t);
      g.restore();
    }
    dusk(g, part(t, 0.85, 0.95));
    return;
  }
  if (t < 1.9) {
    // Small against the moon. They crouch, and then both leap.
    const up = part(t, 1.28, 1.9);
    const k = up * (1.5 - 0.5 * up);
    const zoom = lerp(1, 1.25, soft(up));
    g.save();
    g.translate(MID, lerp(360, 330, up));
    g.scale(zoom, zoom);
    g.translate(-MID, -lerp(360, 130, up));
    plain(g, ground, 290);
    const crouching = soft(part(t, 1.0, 1.26));
    const x = lerp(250, 548, Math.min(1, k));
    const jump = Math.sin(Math.min(1, k) * Math.PI * 0.62) * 330;
    const pose = up > 0 ? { ...RAISED, feet: [-52, 30], lift: [30, 58], crouch: 0.8, staff: lerp(-2.5, -1.9, up) } : blend({ lean: 0.05, near: [-40, 40], staff: -1.8, crouch: 0.95, feet: [-44, 44], flare: 0.5, roar: 0 }, { lean: 0.5, near: [-60, 30], staff: -2.6, crouch: 0.55, feet: [-60, 50], flare: 1, roar: 0.4 }, crouching);
    for (const player of [0, 1]) {
      const side = (v) => (player ? W - v : v);
      const y = ground - 84 * pose.crouch * 1.15 - (up > 0 ? jump : 0);
      if (up > 0.06) trail(g, [side(lerp(250, x, 0.1)), ground - 70 - jump * 0.35], [side(x - 14), y - 30], 17, t, 1);
      hero(g, player, design, x, y, 1.15, pose, t, { wind: up > 0 ? 0.8 : 0.2, shade: design && up === 0 ? 0.35 : 0 });
    }
    g.restore();
    dusk(g, 1 - part(t, 0.95, 1.05));
    return;
  }
  if (t < 2.36) {
    // The blow, high in the air. Then they fall, still locked.
    const fall = part(t, 2.14, 2.36) ** 2;
    g.save();
    g.translate(0, fall * 40);
    plain(g, lerp(1050, 640, fall), lerp(330, 240, fall));
    const pose = { ...CROSSED, lean: 0.3, feet: [-60, 22], lift: [26, 48], roar: 1, flare: 1 };
    for (const player of [0, 1]) hero(g, player, design, 435, lerp(465, 520, fall), lerp(1.75, 1.6, fall), pose, held(t), { wind: 0.4 + fall * 0.5 });
    g.restore();
    blow(g, MID, 330, t - 1.9);
    return;
  }
  const k = soft(part(t, 2.36, 2.9));
  const zoom = lerp(1.5, 1, k);
  g.save();
  g.translate(MID, lerp(400, 260, k));
  g.scale(zoom, zoom);
  g.translate(-MID, -260);
  lockGround(g, design, t, 0.6 * (1 - k));
  const dust = part(t, 2.36, 2.95);
  g.fillStyle = '#c9a98c';
  g.globalAlpha = 0.8 * (1 - dust);
  for (let i = 0; i < 18; i++) {
    const side = i % 2 ? 1 : -1;
    g.fill(disc(MID + side * (60 + (i * 34 + 220) * ease(dust)), 398 - ((i * 13) % 30) * (1 + dust), 34 + 20 * dust, 22 + 16 * dust));
  }
  g.restore();
}

// ---------- 3: Giants over the valley ----------

function giants(g, t, design) {
  shake(g, t, 1.9, 0.55, 15);
  const horizon = t < 2.2 ? 330 * soft(part(t, 0.05, 0.6)) : lerp(330, 362, part(t, 2.2, 2.8));
  if (t >= 2.2) {
    const k = soft(part(t, 2.2, 2.85));
    const zoom = lerp(1.12, 1, k);
    g.save();
    g.translate(MID, 200);
    g.scale(zoom, zoom);
    g.translate(-MID, -200);
    lockAntlers(g, design, t, 0.6 * (1 - k));
    g.restore();
  } else {
    sky(g, horizon);
    sides(g, 0.45 * part(t, 0.3, 0.8));
    const up = ease(part(t, 0.3, 0.8));
    // They rear up like stags, and ram each other.
    const rear = soft(part(t, 1.3, 1.62));
    const ram = part(t, 1.66, 1.9) ** 2;
    for (const player of [0, 1]) {
      const roar = during(t, player ? 0.92 : 0.66, player ? 1.3 : 1.04);
      const calm = { lean: 0.02 + roar * 0.12, head: -0.2 * roar, near: [-58, 20 - roar * 20], far: [64, 20], staff: -1.75, legs: false, roar, flare: Math.max(0.4, roar) };
      const back = blend(calm, { lean: -0.3, head: -0.3, near: [-60, 0], far: [60, 10], staff: -2.3, roar: 0.8, flare: 1 }, rear);
      const pose = blend(back, { ...RAMMING, roar: 0.8, flare: 1 }, ram);
      const x = lerp(lerp(290, 250, rear), 352, ram);
      if (ram > 0.05) trail(g, [player ? W - x + 480 : x - 480, 150], [player ? W - x - 60 : x + 60, 250], 32, t, ram);
      hero(g, player, design, x, lerp(900, 446, up), 1.62, pose, held(t), { wind: 0.2 + ram * 0.6 });
    }
    if (t >= 1.9) contact(g, MID, 178, t, 1);
    tilted(g, horizon, 0.45 * part(t, 0, 0.5));
    // Earth thrown up where they rise.
    const dust = part(t, 0.3, 1);
    if (dust > 0 && dust < 1) for (const x of [270, W - 270]) for (const e of ['earth', 'fire', 'water', 'air']) burst(g, e, x, horizon, 7, 330, dust);
  }
  if (t < 1.9) return;
  // The wave rolls over the valley and the tiny armies.
  const wave = part(t, 1.93, 2.7);
  if (wave > 0 && wave < 1) {
    g.save();
    g.beginPath();
    g.rect(0, 362, W, H);
    g.clip();
    FOUR.forEach((name, i) => {
      g.lineWidth = 26 * (1 - wave);
      g.strokeStyle = PALETTES[name].glow[1];
      g.beginPath();
      g.ellipse(MID, 362, (900 - i * 70) * ease(wave), (420 - i * 34) * ease(wave), 0, 0, TAU);
      g.stroke();
    });
    g.restore();
  }
  blow(g, MID, 178, t - 1.9, 0.9);
}

function staged(paint) {
  return (g, t, design) => {
    g.save();
    paint(g, t, design);
    g.restore();
    drawCards(g, ease(part(t, 2.45, 2.95)), 1);
  };
}
export const SCENES = {
  tear: { name: '1: The Tear', note: 'The sequence from ASCENSION.md. A crack splits the screen, each taunts in its own half, and then they run at each other. The biggest faces, and the clearest to follow.', draw: staged(tear) },
  leap: { name: '2: The Leap', note: 'Only their eyes at first. Then two small figures in front of a huge moon jump, collide in the air and crash to the ground. The most like a film, with three changes of view.', draw: staged(leap) },
  giants: { name: '3: Giants over the Valley', note: 'One shot without a cut. The camera tilts, the two rise behind your battle as giants, and ram each other like stags. The most our own, and you never lose sight of the battle.', draw: staged(giants) },
};
