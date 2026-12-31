/* global OffscreenCanvas */
// A Command: it lights up the road, you tap spots, and each of them lands. Three ways to show the
// choosing. What lands is the same in all of them. Everything follows from the time it is given.
import { drawStormCloud } from '../../src/render/drawings/evolving.ts';
import { drawIcon } from '../../src/render/drawings/icons.ts';
import { ROAD_LENGTH, ROAD_WIDTH, roadAngle, roadPosition, roadSection } from '../../src/render/map.ts';
import { at, bloom, BONE, bolt, clamp, disc, ease, label, lit, PALETTES, Pen, pic, poly, tube, WOOD } from '../evolving/common.js';
import { LIGHT } from '../clash/champion.js';
import { COMMANDS } from './data.js';
import { ARMY, drawBars, drawField, drawUnits } from './field.js';
import { AIR_BOLT, NIGHT, plus, ringAt, shine } from './pictures.js';

export const TARGETS = {
  circles: { name: 'A: Hunting circles', note: 'The road glows and each tap draws a circle that shows exactly how far it reaches. What is left hangs above the road as three charges. The clearest one.' },
  totems: { name: 'B: Falling totems', note: 'Each tap throws a carved totem from the sky, which plants itself and then goes off. What is left stands on the button.' },
  spirit: { name: 'C: The beast answers', note: 'The spirit of your champion rises over the road and holds the charges between its antlers. Each tap makes it hurl one at the spot. The most exciting, and it covers the most.' },
};
/** Seconds to choose, and from a tap until it lands. */
export const CHOOSE = 10;
const LANDS = 0.5;
const REACH = ROAD_LENGTH * 0.05;
const FLAT = 0.5;
const part = (t, from, to) => clamp((t - from) / (to - from));
const pointAt = (share) => roadPosition(0, share * 100_000);
/** Never more than three flashes in a second, however fast the taps come. */
export const APART = 0.35;
/** Where unused spots land: where the armies meet. */
const FRONT = [0.5, 0.56, 0.62, 0.68, 0.44, 0.74, 0.38];

export function shareAt(x, y) {
  let best = [Infinity, 0];
  for (let s = 0; s <= 1; s += 0.004) {
    const p = pointAt(s);
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < best[0]) best = [d, s];
  }
  // Anywhere near the road counts.
  return best[0] < 120 ? best[1] : null;
}
export const demoSpots = (count) => FRONT.slice(0, count).map((share, i) => ({ share, t: 1.5 + i * (4 / count) }));
/** Those that were not used by the end land by themselves. */
export const withRest = (spots, count) => [...spots, ...FRONT.slice(0, count - spots.length).map((share, i) => ({ share, t: CHOOSE + i * APART }))];

// ---------- What lands ----------

function land(g, element, x, y, share, t, calm, index) {
  if (t < 0) return;
  const [hot, warm, deep] = PALETTES[element].glow;
  const slow = calm ? 1.6 : 1;
  const wave = part(t, 0, 0.6 * slow);
  if (wave < 1) ringAt(g, x, y, REACH * (0.5 + 0.55 * ease(wave)), warm, 12 * (1 - wave), 1, FLAT);
  if (element === 'fire') {
    // Everything within reach goes up, from the middle outwards.
    shine(g, x, y - 20, 110, deep, 1 - part(t, 0.1, 1.1));
    const spots = calm ? [[0, 0, 1.2, 0]] : [[0, -10, 1.75, 0], [-30, 2, 1.25, 0.07], [30, 0, 1.3, 0.1], [-15, 14, 1, 0.17], [18, 15, 1.05, 0.2]];
    for (const [dx, dy, size, late] of spots) bloom(g, 'fire', x + dx, y + dy, size, part(t - late, 0, 0.85 * slow) || -1);
    if (!calm) {
      for (let i = 0; i < 3; i++) pic(g, `rock${i}`, x - 34 + i * 34, y + 14, 0.5 * Math.min(1, t * 8) * (1 - part(t, 0.5, 0.9)) + 0.001, (i - 1) * 0.35);
      for (let i = 0; i < 14; i++) {
        const k = part(t, 0, 0.8);
        if (k >= 1) break;
        const a = -Math.PI * (0.08 + (i / 13) * 0.84);
        pic(g, i % 3 ? 'fire-shard' : 'earth-shard', x + Math.cos(a) * 95 * ease(k), y - 10 + Math.sin(a) * 125 * ease(k) + k * k * 110, 1.5 * (1 - k * 0.6), a + t * 9, (1 - k) * 3);
      }
    }
    // Scorched ground.
    const scar = 1 - part(t, 2, 3.5);
    new Pen(g).fill(disc(x, y, 0, 0), NIGHT);
    g.save();
    g.globalAlpha *= 0.4 * scar * part(t, 0.1, 0.3);
    g.fillStyle = NIGHT;
    g.fill(disc(x, y, REACH * 0.9, REACH * FLAT * 0.8));
    g.restore();
  } else if (element === 'water') {
    // A spring that stays for 10 seconds.
    const open = ease(part(t, 0, 0.4)) * (1 - part(t, 9.4, 10));
    const pen = new Pen(g);
    if (open <= 0) return;
    pen.fill(disc(x, y, REACH * open, REACH * FLAT * open), deep, lit);
    pen.fill(disc(x, y, REACH * 0.86 * open, REACH * FLAT * 0.82 * open), warm, lit);
    for (const late of [0, 0.5]) {
      const k = (t * 0.7 + late) % 1;
      ringAt(g, x, y, REACH * 0.85 * k * open, hot, 3, 1 - k, FLAT);
    }
    if (t < 0.8) bloom(g, 'water', x, y, calm ? 1.1 : 1.9, part(t, 0, 0.8));
    else bloom(g, 'water', x, y, 0.75, 0.38 + (calm ? 0 : 0.14 * Math.sin(t * 5)));
  } else if (element === 'earth') {
    // A herd breaks out of the ground, and runs over the spot.
    const run = part(t, 0, 1.05 * slow);
    if (run >= 1) return;
    const angle = roadAngle(share);
    const beasts = calm ? 1 : 3;
    for (let i = 0; i < beasts; i++) {
      const k = clamp(run * 1.4 - i * 0.2);
      if (k <= 0 || k >= 1) continue;
      const along = -REACH * 1.5 + k * REACH * 3;
      const across = calm ? -16 : [-30, 4, -12][i];
      const [px, py] = [x + Math.cos(angle) * along, y + Math.sin(angle) * along + across];
      const seen = Math.min(1, k * 5, (1 - k) * 5);
      pic(g, 'dust', px - 40, py - 4, 0.9 + k * 0.5, 0, 0.6 * seen);
      pic(g, `earth-beast${Math.floor((t * 12 + i * 2) % 6)}`, px, py - 26, 1.05, 0, seen);
    }
    if (!calm) for (let i = 0; i < 6; i++) pic(g, `rock${i % 3}`, x - 50 + i * 20, y + (i % 2) * 18 - 6, 0.36 * Math.sin(part(t, i * 0.06, 0.6 + i * 0.06) * Math.PI) + 0.001, 0.3);
  } else {
    // A cloud gathers above it, and strikes the three closest enemies, all at once, so that it is one flash.
    const cloud = Math.min(1, t * 5) * (1 - part(t, 1, 1.5));
    const top = y - 175;
    if (cloud > 0) {
      g.save();
      g.globalAlpha *= cloud;
      at(g, x, top, 0.62, () => drawStormCloud(g, 1.9, t));
      g.restore();
    }
    closest(x, y).forEach(({ x: ex, y: ey }, i) => {
      const k = part(t, 0.12, 0.6);
      if (k <= 0 || k >= 1) return;
      const seed = index * 7 + i * 3;
      bolt(g, [x + (i - 1) * 26, top + 20], [ex, ey - 22], calm ? 8 : 15, seed, (1 - k) * 2.2, AIR_BOLT);
      shine(g, ex, ey - 20, 60, warm, 1 - k);
      pic(g, 'air-star', ex, ey - 24, 0.75 + k * 0.3, i + k, (1 - k) * 2);
    });
  }
}
const closest = (x, y) => ARMY.filter(({ player }) => player === 1).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)).slice(0, 3);

/** How far a unit is moved and thrown by all spots. */
function movedBy(element, spots, now, calm) {
  return ({ player, x, y }) => {
    let [dx, up] = [0, 0];
    for (const { share, t } of spots) {
      const p = pointAt(share);
      const age = now - t - LANDS;
      const near = element === 'air' ? closest(p.x, p.y).some((one) => one.x === x && one.y === y) : Math.abs(p.x - x) < REACH;
      if (age < 0 || !near) continue;
      if (element === 'water') continue;
      if (player === 0) continue;
      if (!calm) up += Math.sin(part(age, 0.05, 0.5) * Math.PI) * { fire: 42, earth: 24, air: 14 }[element];
      if (element === 'earth') dx += ease(part(age, 0.1, 0.7)) * REACH;
    }
    return [dx, up];
  };
}

// ---------- Choosing ----------

function litRoad(g, element, alpha, time, calm) {
  if (alpha <= 0) return;
  const [, warm, deep] = PALETTES[element].glow;
  const points = roadSection(0, 4000, 96_000);
  const edge = (off) => points.map(({ x, y }) => [x, y + off]);
  g.save();
  g.globalAlpha *= alpha;
  g.fillStyle = `${deep}40`;
  g.fill(poly([...edge(-ROAD_WIDTH / 2), ...edge(ROAD_WIDTH / 2).reverse()]));
  g.lineCap = 'round';
  for (const [w, c] of [[9, deep], [4, warm]]) {
    g.lineWidth = w;
    g.strokeStyle = c;
    // The light runs towards the enemy.
    g.setLineDash([34, 22]);
    g.lineDashOffset = calm ? 0 : -time * 70;
    for (const off of [-ROAD_WIDTH / 2 - 4, ROAD_WIDTH / 2 + 4]) {
      g.beginPath();
      for (const p of edge(off)) g.lineTo(...p);
      g.stroke();
    }
  }
  g.restore();
}
function charge(g, element, x, y, r, used, time) {
  const [, warm, deep] = PALETTES[element].glow;
  const pen = new Pen(g);
  if (!used) shine(g, x, y, r * 2, warm, 0.6 + 0.2 * Math.sin(time * 4));
  pen.fill(disc(x, y, r), NIGHT, lit);
  g.lineWidth = 4;
  g.strokeStyle = used ? '#544a5e' : warm;
  g.stroke(disc(x, y, r));
  if (used) return;
  pen.fill(disc(x, y, r - 4), deep, lit);
  at(g, x, y, r / 17, () => drawIcon(g, element));
}
function timeBar(g, x, y, w, left, color) {
  g.fillStyle = NIGHT;
  g.beginPath();
  g.roundRect(x - w / 2 - 3, y - 3, w + 6, 16, 8);
  g.fill();
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(x - w / 2, y, Math.max(0.01, w * left), 10, 5);
  g.fill();
}
function banner(g, element, text, x, y, w) {
  g.fillStyle = '#120c1ae8';
  g.beginPath();
  g.roundRect(x - w / 2, y, w, 88, 20);
  g.fill();
  g.strokeStyle = PALETTES[element].glow[1];
  g.lineWidth = 3;
  g.stroke();
  label(g, text, x + 0, y + 32, { size: 26, weight: 700 });
}
function button(g, element, x, y, w, h, active) {
  g.fillStyle = active ? '#51431f' : '#37415a';
  g.beginPath();
  g.roundRect(x - w / 2, y - h / 2, w, h, 16);
  g.fill();
  g.lineWidth = 5;
  g.strokeStyle = PALETTES[element].glow[1];
  g.stroke();
}

function mark(g, style, element, { share }, age, calm, from) {
  const { x, y } = pointAt(share);
  const [hot, warm, deep] = PALETTES[element].glow;
  const shown = Math.min(1, age * 8) * (1 - part(age, LANDS + 0.3, LANDS + 0.8));
  if (shown > 0) {
    // The reach of the spot, always.
    g.save();
    g.globalAlpha *= shown;
    g.fillStyle = `${deep}66`;
    g.fill(disc(x, y, REACH, REACH * FLAT));
    g.restore();
    ringAt(g, x, y, REACH * (calm ? 1 : 1.5 - 0.5 * ease(age * 5)), NIGHT, 10, shown * 0.7, FLAT);
    ringAt(g, x, y, REACH * (calm ? 1 : 1.5 - 0.5 * ease(age * 5)), hot, 5, shown, FLAT);
  }
  const fall = part(age, 0, LANDS);
  if (style === 'circles') {
    if (shown > 0 && age < LANDS) {
      const a = -Math.PI / 2;
      g.strokeStyle = warm;
      g.lineWidth = 7;
      g.beginPath();
      g.ellipse(x, y, REACH * 0.72, REACH * 0.72 * FLAT, 0, a, a + fall * Math.PI * 2);
      g.stroke();
      at(g, x, y - 4, 1.7, () => drawIcon(g, element));
    }
  } else if (style === 'totems') {
    const gone = part(age, LANDS + 0.5, LANDS + 1);
    if (gone >= 1) return;
    const drop = calm ? 0 : (1 - fall ** 2) * 330;
    g.save();
    g.globalAlpha *= (calm ? fall : 1) * (1 - gone);
    at(g, x, y + 4 - drop, 1, () => {
      const pen = new Pen(g);
      if (drop > 0) pen.fill(tube([[0, -210], [0, -90]], [1, 26]), warm, lit);
      pen.fill(poly([[-8, 0], [8, 0], [11, -74], [-11, -74]]), WOOD);
      pen.fill(poly([[-14, -22], [14, -26], [14, -34], [-14, -30]]), BONE, { bright: true });
      pen.fill(poly([[-30, -112], [-15, -92], [15, -92], [30, -112], [22, -70], [0, -58], [-22, -70]]), BONE, { bright: true });
      pen.fill(disc(0, -82, 15), NIGHT, lit);
      at(g, 0, -82, 0.85, () => drawIcon(g, element));
    });
    g.restore();
  } else if (age < LANDS && !calm) {
    // Hurled by the spirit.
    const p = (k) => { const m = clamp(k); return [from[0] + (x - from[0]) * m, from[1] + (y - from[1]) * m - Math.sin(m * Math.PI) * 70]; };
    const pen = new Pen(g);
    const k = fall ** 1.3;
    for (const [s, c] of [[1, deep], [0.62, warm], [0.3, hot]]) pen.fill(tube([p(k - 0.35), p(k - 0.18), p(k)], [1, 18 * s, 34 * s]), c, lit);
  }
}

const SPIRIT = [150, 150];
// Painted once by itself, because its light may only fall on its own shape.
const ghosts = Object.fromEntries(['spirit-strike', 'spirit-rally', 'spirit-unbroken'].map((name) => {
  const canvas = new OffscreenCanvas(336, 300);
  const g = canvas.getContext('2d');
  g.translate(168, 150);
  pic(g, name, 0, 0);
  return [name, canvas];
}));
const GHOST = { fire: 'spirit-strike', water: 'spirit-unbroken', earth: 'spirit-rally', air: 'spirit-unbroken' };
function spirit(g, element, alpha, time, calm) {
  if (alpha <= 0) return;
  const { warm, deep } = LIGHT[0];
  const [x, y] = [SPIRIT[0], SPIRIT[1] + (calm ? 0 : Math.sin(time * 2) * 5)];
  shine(g, x, y, 210, deep, alpha * 0.8);
  g.save();
  g.globalAlpha *= alpha * 0.92;
  g.drawImage(ghosts[GHOST[element]], x - 131, y - 117, 262, 234);
  g.restore();
  shine(g, x, y - 40, 90, warm, alpha * 0.3);
}

/** `spots` have a place on the road and the second they were tapped. */
export function drawCommand(g, style, element, spots, count, now, calm) {
  const time = calm ? now * 0.4 : now;
  const all = withRest(spots, count);
  const last = Math.max(...all.map(({ t }) => t));
  const used = all.filter(({ t }) => t <= now).length;
  const chosen = part(now, 0.15, 0.45) * (1 - part(now, last + 0.2, last + 0.6));
  const left = 1 - clamp(now / CHOOSE);
  drawField(g);
  if (!calm) {
    g.fillStyle = `rgba(20,10,36,${0.38 * Math.max(chosen, 1 - part(now, last + 0.9, last + 1.5)) * part(now, 0.1, 0.4)})`;
    g.fillRect(0, 0, 1280, 720);
  }
  litRoad(g, element, chosen, time, calm);
  if (element === 'water') all.forEach((s, i) => { const p = pointAt(s.share); land(g, element, p.x, p.y, s.share, now - s.t - LANDS, calm, i); });
  drawUnits(g, time, movedBy(element, all, now, calm));
  if (style === 'spirit') spirit(g, element, part(now, 0.1, 0.6) * (1 - part(now, last + 0.8, last + 1.4)), time, calm);
  all.forEach((s, i) => {
    if (now < s.t) return;
    mark(g, style, element, s, now - s.t, calm, [SPIRIT[0] - 60 + (i % 3) * 60, SPIRIT[1] - 60]);
    const p = pointAt(s.share);
    if (element !== 'water') land(g, element, p.x, p.y, s.share, now - s.t - LANDS, calm, i);
  });
  if (element === 'water') {
    for (const { player, x, y, id } of ARMY) {
      if (player === 1) continue;
      const wet = all.some((s) => now > s.t + LANDS + 0.2 && Math.abs(pointAt(s.share).x - x) < REACH);
      if (!wet) continue;
      for (const k of [0, 0.5]) { const n = (time * 0.7 + k + id * 0.2) % 1; plus(g, x + (k ? 14 : -12), y - 60 - n * 50, 15, '#0b2a4a', Math.sin(n * Math.PI)); plus(g, x + (k ? 14 : -12), y - 60 - n * 50, 12, '#c8ffe0', Math.sin(n * Math.PI)); }
    }
  }
  drawBars(g, calm);
  const waiting = count - used;
  const text = used === 0 ? `Tap ${count} spots on the road` : waiting > 0 ? `${waiting} more` : COMMANDS[element].name;
  const [bx, by] = [1122, 614];
  g.save();
  if (style === 'circles') {
    g.globalAlpha *= chosen;
    const w = 420;
    banner(g, element, text, 640, 400, w);
    for (let i = 0; i < count; i++) charge(g, element, 640 + (i - (count - 1) / 2) * 56, 508, 22, i < used, time);
    timeBar(g, 640, 450, w - 60, left, PALETTES[element].glow[1]);
  } else if (style === 'totems') {
    button(g, element, bx - 40, by, 232, 116, chosen > 0);
    if (chosen > 0) {
      label(g, waiting > 0 ? `Tap ${waiting} ${waiting === 1 ? 'spot' : 'spots'}` : COMMANDS[element].name, bx - 40, by - 24, { size: 26, weight: 700 });
      const step = Math.min(56, 200 / count);
      for (let i = 0; i < count; i++) charge(g, element, bx - 40 + (i - (count - 1) / 2) * step, by + 10, Math.min(20, step * 0.44), i < used, time);
      timeBar(g, bx - 40, by + 38, 200, left, PALETTES[element].glow[1]);
    }
  } else {
    g.globalAlpha *= chosen;
    for (let i = 0; i < count; i++) {
      const a = count === 1 ? 0 : (i / (count - 1) - 0.5) * 1.9;
      if (i >= used) charge(g, element, SPIRIT[0] + Math.sin(a) * 92, SPIRIT[1] + 2 - Math.cos(a) * 60, 21, false, time);
    }
    timeBar(g, SPIRIT[0], 238, 190, left, PALETTES[element].glow[1]);
    if (used === 0) banner(g, element, text, 640, 400, 420);
  }
  g.restore();
  if (style !== 'totems' || chosen <= 0) {
    if (style !== 'totems') button(g, element, bx, by, 148, 98, chosen > 0);
    const words = COMMANDS[element].name.split(' ');
    const cool = now > last + 0.6 ? '58 s' : null;
    [...words, ...(cool ? [cool] : [])].forEach((word, i, { length }) => label(g, word, style === 'totems' ? bx - 40 : bx, by + 9 + (i - (length - 1) / 2) * 28, { size: 24, weight: 700, color: word === cool ? '#b8bfcc' : '#f5ecdd' }));
  }
}
