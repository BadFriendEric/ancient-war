// Buds, blossoms and fruit of the Spirit Tree. Each stands around 0,0, about 60 wide. Scale 1 is the size in the game
// while you choose, and 0.42 that of an open blossom in the crown.
import { blob, BONE, Brush, CLOTHS, curve, cycle, disc, luck, mix, poly, TAU, tube } from '../../src/render/drawings/fine/brush.ts';
import { STONE } from '../../src/render/drawings/fine/parts.ts';
import { cut, EDGE, motion } from './kit.js';

const sway = (time, k = 0) => (motion.calm ? 0 : Math.sin(time * Math.PI + k));

/** What you choose between: one for the army and one for the village, first small and then great. */
export const BUDS = {
  fire: { army: [['Frenzy', 'More damage for each', 'unit of yours nearby'], ['Bloodlust', 'Fallen enemies bring', 'your units sooner']], village: [['Spoils', 'Each fallen enemy', 'brings you 4 Fire'], ['Burning Drums', 'Fruit: lodges work', 'twice as fast']] },
  water: { army: [['Calm Blood', 'Units heal while', 'they don’t fight'], ['Return of the Tide', 'Every third one that', 'falls rises again']], village: [['Flowing Wisdom', 'Your gatherers learn', '50% faster'], ['High Tide', 'Fruit: for 5 seconds,', 'your units can’t fall']] },
  earth: { army: [['Thick Hides', 'Your units have', '20% more health'], ['Walking Mountain', 'Every fifth unit', 'is a giant']], village: [['Long Arms', 'Your defences reach', '50% further'], ['Wall of Ancestors', 'Fruit: a wall stops', 'all enemies']] },
  air: { army: [['Tailwind', 'Units run twice as fast', 'to their first fight'], ['Thunder', 'Every tenth hit', 'calls lightning']], village: [['Eagle’s Eye', 'You see all the', 'enemy’s buildings'], ['Echo', 'One more spot for', 'your Commands']] },
};
export const FRUIT = { fire: 'Burning Drums', water: 'High Tide', earth: 'Wall of Ancestors' };

const PETAL = {
  fire: { colors: ['#ffe08a', '#ff8a30', '#cf3a1e'], path: (l, w) => blob([[0, 0], [l * 0.35, -w], [l * 0.7, -w * 0.5], [l, w * 0.15], [l * 0.72, w * 0.5], [l * 0.3, w * 0.9]], 7) },
  water: { colors: ['#d9f8ff', '#55b4f2', '#1f62b8'], path: (l, w) => blob([[0, 0], [l * 0.4, -w * 0.8], [l * 0.82, -w], [l, 0], [l * 0.82, w], [l * 0.4, w * 0.8]], 6) },
  earth: { colors: ['#e6f59a', '#9cc94a', '#4f7a35'], path: (l, w) => poly([[0, 0], [l * 0.3, -w * 0.95], [l * 0.74, -w * 0.8], [l, 0], [l * 0.74, w * 0.8], [l * 0.3, w * 0.95]]) },
  air: { colors: ['#ffffff', '#d6f6ec', '#7cc2bd'], path: (l, w) => blob([[0, 0], [l * 0.4, -w * 0.72], [l * 0.9, -w * 0.5], [l * 1.1, w * 0.1], [l * 0.78, w * 0.5], [l * 0.3, w * 0.62]], 7) },
};
/** A blade of bone for the army, and a hut for the village. */
export function twigSign(g, twig, size = 1) {
  const s = size;
  if (twig === 'army') { 
    // Leaning, with a guard and a grip, so that it doesn't look like an arrow up.
    g.save(); g.rotate(0.7); g.scale(s, s);
    cut(g, poly([[-1.8, 5], [1.8, 5], [1.8, 11], [-1.8, 11]]), '#c98a55', 4);
    cut(g, blob([[-3, 4], [-3.6, -5], [1.4, -13], [3.4, -4], [3, 4]], 9), BONE, 4);
    cut(g, poly([[-6.4, 3], [6.4, 3], [6.4, 6], [-6.4, 6]]), '#f0c04a', 3.4);
    g.restore(); return; }
  cut(g, poly([[0, -9 * s], [9.5 * s, 0], [7 * s, 1 * s], [7 * s, 8 * s], [-7 * s, 8 * s], [-7 * s, 1 * s], [-9.5 * s, 0]]), BONE, 4 * s);
  g.fillStyle = EDGE; g.fill(poly([[-2.4 * s, 8 * s], [-2.4 * s, 2 * s], [2.4 * s, 2 * s], [2.4 * s, 8 * s]]));
}

/** `open` runs from 0, closed, to 1. `lit` is how much it glows, because you can choose it. */
export function drawBud(g, element, twig, great, open, lit, time) {
  const brush = new Brush(g);
  const { glow, halo } = CLOTHS[element];
  const { colors: [light, main, dark], path } = PETAL[element];
  const breath = lit * (1 + 0.05 * sway(time));
  if (lit > 0) { brush.halo(0, 0, 74 * breath, 0.75 * lit, halo); brush.halo(0, 0, 40, 0.5 * lit, glow[0]); }
  const spread = open * open * (3 - 2 * open);
  const rows = great ? [[9, 31, 9.5, 0], [7, 23, 8, 0.4]] : [[7, 27, 9.5, 0]];
  brush.at([0, (1 - spread) * 15], sway(time, 1) * 0.04, () => {
    // Green leaves that hold it, folded back once it is open.
    for (const side of [-1, 1, 0]) brush.at([0, 2], -Math.PI / 2 + side * (0.75 + spread * 1.5), () => { brush.light(blob([[-4, 0], [7, -8], [24 - spread * 5, 0], [7, 8]], 7), EDGE); brush.fill(blob([[-3, 0], [7, -6], [21 - spread * 5, 0], [7, 6]], 7), '#6f8f4a', { to: '#3a5334', axis: [20, 0, 0, 0], size: 0.25 }); });
    if (spread > 0.04) for (const [count, long, wide, turn] of rows) {
      const petal = (i, grow, color, to) => {
        const k = (i / count) * 2 - 1 + 1 / count;
        brush.at([0, 0], -Math.PI / 2 + k * (0.42 + spread * (Math.PI - 0.42)) + turn * spread, () => {
          const shape = path(long * (1.14 - spread * 0.1) + grow, wide + grow * 0.6);
          if (to === undefined) brush.light(shape, color); else brush.fill(shape, color, { to, axis: [long, 0, 0, 0], size: 0.3 });
        });
      };
      // From the sides to the middle, so that it looks folded.
      const order = Array.from({ length: count }, (_, i) => i).sort((a, b) => Math.abs(b - (count - 1) / 2) - Math.abs(a - (count - 1) / 2));
      for (const i of order) petal(i, 3.4, EDGE);
      for (const i of order) petal(i, 0, i % 2 ? main : mix(main, light, 0.35), dark);
    }
    // Closed, its petals lie over each other and meet in a point. They fade once the open ones show.
    if (spread < 0.3) brush.faint(1 - spread / 0.3, () => {
      const k = great ? 1.14 : 1;
      const p = (list) => list.map(([x, y]) => [x * k, y * k]);
      brush.light(blob(p([[0, -43], [9, -28], [18, -12], [14, 4], [0, 9], [-14, 4], [-18, -12], [-9, -28]]), 7), EDGE);
      brush.fill(blob(p([[0, -38], [7, -26], [14.6, -11], [11, 2], [0, 6], [-11, 2], [-14.6, -11], [-7, -26]]), 7), main, { to: dark, axis: [0, -38 * k, 0, 6], size: 0.4, inside: () => {
        brush.light(blob(p([[0, -40], [-3, -24], [-7, -8], [-4, 8], [-20, 8], [-20, -20]]), 7), mix(main, light, 0.45));
        brush.light(blob(p([[2, -36], [7, -20], [5, -4], [0, 4], [-4, -6], [-3, -22]]), 7), light);
        brush.stroke(curve(p([[1, -38], [9, -20], [6, 6]])), dark, 2.2, 0.8);
      } });
    });
    for (const side of [-1, 1]) if (spread < 0.5) brush.at([0, 7], -Math.PI / 2 + side * (0.62 + spread * 2), () => { brush.light(blob([[-3, 0], [9, -7], [23, 0], [9, 7]], 7), EDGE); brush.fill(blob([[-1, 0], [9, -4.6], [19.5, 0], [9, 4.6]], 7), '#7f9f50', { to: '#3a5334', axis: [19, 0, 0, 0], size: 0.25 }); });
    if (great && spread < 0.5) { const band = curve([[-14, -1], [0, 5], [14, -1]]); brush.stroke(band, EDGE, 8); brush.stroke(band, '#f0c04a', 4.6); }
  });
  if (spread > 0.45) {
    brush.faint((spread - 0.45) / 0.55, () => { brush.light(disc(0, 0, 14.5), EDGE); brush.light(disc(0, 0, 12), great ? '#8a5a1c' : dark); if (great) { g.strokeStyle = '#f0c04a'; g.lineWidth = 2.6; g.stroke(disc(0, 0, 12.4)); } twigSign(g, twig, 0.95); });
  } else if (lit > 0.3) brush.at([0, 25], 0, () => { brush.light(disc(0, 0, 13.5), EDGE); brush.light(disc(0, 0, 11), great ? '#8a5a1c' : dark); twigSign(g, twig, 0.8); });
}

/** The seed in the ground, and the light that climbs up to the bud. Points are in any size. */
export function drawClimb(g, element, points, p, size = 1) {
  if (p <= 0 || p >= 1) return;
  const brush = new Brush(g);
  const { glow, halo } = CLOTHS[element];
  const line = curve(points, 14);
  const head = p * (line.length - 1);
  const from = Math.max(0, head - line.length * 0.34);
  const part = line.filter((_, i) => i >= from && i <= head);
  const [x, y] = line[Math.floor(head)];
  if (part.length > 2) {
    const w = (k) => part.map((_, i) => Math.max(0.5, k * size * (i / part.length)));
    brush.faint(0.5, () => { brush.light(tube(part, w(15)), glow[2]); });
    brush.light(tube(part, w(8)), glow[1]);
    brush.light(tube(part, w(3.4)), glow[0]);
  }
  brush.halo(x, y, 40 * size, 0.75, halo);
  brush.light(disc(x, y, 6.5 * size), glow[1]); brush.light(disc(x, y, 3.6 * size), glow[0]);
}

/** Bits that fly off when a bud opens or a fruit is used. `p` from 0 to 1. One soft glow, never a flash. */
export function drawBurst(g, element, p, size = 1) {
  if (p <= 0 || p >= 1) return;
  const brush = new Brush(g);
  const { glow, halo } = CLOTHS[element];
  const soft = Math.sin(Math.min(1, p * 1.25) * Math.PI);
  brush.halo(0, 0, (70 + p * 30) * size, 0.6 * soft, halo);
  if (motion.calm) return;
  const { path } = PETAL[element];
  const out = 1 - (1 - p) ** 2.4;
  brush.faint(1 - p ** 3, () => { for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + luck(i); const d = (22 + 46 * out * (0.7 + luck(i + 9) * 0.6)) * size; brush.at([Math.cos(a) * d, Math.sin(a) * d * 0.9 + p * p * 26 * size], a + p * 3, () => { brush.light(path(11 * (1 - p * 0.5) * size, 3.6 * size), i % 3 ? glow[1] : glow[0]); }); } });
}

const SKINS = {
  /** A drum: hide on top, and lashings with embers between them. */
  fire(brush, ripe, time) {
    const beat = ripe >= 1 && !motion.calm ? Math.max(0, Math.sin(time * TAU * 0.75)) ** 6 : 0;
    const skin = (c) => mix('#8d9a5a', c, ripe);
    brush.light(blob([[-25, -14], [-27, 6], [-14, 25], [14, 25], [27, 6], [25, -14]], 7), EDGE);
    brush.fill(blob([[-21.5, -14], [-23.5, 6], [-12, 21.5], [12, 21.5], [23.5, 6], [21.5, -14]], 7), skin('#d8431f'), { to: skin('#7c1f22'), axis: [0, -14, 0, 22], size: 0.5, inside: () => { if (ripe > 0.5) brush.halo(0, 14, 24, (ripe - 0.5) * 1.5, '#ffb02c'); brush.stroke([[-24, -8], [-14, 14], [-5, -8], [5, 14], [14, -8], [24, 12]], mix('#5f6b3c', '#ffcf6e', ripe), 3.4); } });
    brush.light(disc(0, -14 + beat, 24.5, 9.6), EDGE);
    brush.fill(disc(0, -14 + beat, 21.5, 7), skin('#f4dcae'), { size: 0.3 });
    brush.light(disc(0, -14 + beat, 9, 3), mix('#7a854c', '#e4482a', ripe));
  },
  /** Stones that have grown together like a wall. */
  earth(brush, ripe) {
    const skin = (c) => mix('#8d9a5a', c, ripe);
    brush.light(blob([[-26, 2], [-22, -17], [0, -24], [22, -17], [26, 2], [19, 20], [0, 26], [-19, 20]], 7), EDGE);
    brush.fill(blob([[-22.5, 2], [-19, -15], [0, -20.5], [19, -15], [22.5, 2], [16, 17.5], [0, 22.5], [-16, 17.5]], 7), skin(STONE.light), { to: skin(STONE.dark), axis: [-8, -20, 8, 22], size: 0.5, inside: () => {
      for (const line of [[[-30, -6], [30, -7]], [[-30, 8], [30, 7]], [[-7, -24], [-6, -6]], [[12, -7], [11, 8]], [[-13, -6], [-13, 8]], [[1, 8], [0, 26]]]) brush.stroke(line, mix('#5f6b3c', '#3b3d47', ripe), 3.4);
      if (ripe > 0.6) for (const line of [[[-13, -5], [-13, 7]], [[12, -6], [11, 7]], [[1, 9], [0, 20]]]) brush.stroke(line, '#b4e84e', 1.8, (ripe - 0.6) * 2.5);
      brush.light(blob([[-24, -12], [-12, -26], [12, -26], [24, -12], [12, -14], [4, -9], [-5, -14], [-13, -9]], 7), skin('#9cc94a'));
    } });
  },
  /** A drop with a wave that rolls inside. */
  water(brush, ripe, time) {
    const skin = (c) => mix('#8d9a5a', c, ripe);
    const drop = (k) => blob([[0, -28 * k], [12 * k, -10 * k], [22 * k, 7 * k], [14 * k, 23 * k], [0, 27 * k], [-14 * k, 23 * k], [-22 * k, 7 * k], [-12 * k, -10 * k]], 6);
    brush.light(drop(1.06), EDGE);
    brush.fill(drop(0.9), skin('#8fdcff'), { to: skin('#2b78cc'), axis: [0, -24, 0, 24], size: 0.5, inside: () => {
      const level = 20 - ripe * 20;
      const roll = (d, y) => blob([[-34, 40], [-34, level + y], ...Array.from({ length: 9 }, (_, i) => [-28 + i * 7, level + y + Math.sin(i * 1.1 + (motion.calm ? 1 : time * Math.PI) + d) * 3.4]), [34, level + y], [34, 40]], 6);
      brush.light(roll(0, 0), skin('#1f62b8')); brush.light(roll(2, 7), skin('#14408c'));
      brush.stroke(curve([[-9, level + 9], [-4, level + 1], [5, level], [8, level + 7], [2, level + 9]]), skin('#e8feff'), 3.2);
      brush.light(disc(-8, -6, 3, 6), '#e8feff');
    } });
  },
};
/** `ripe` runs from 0 to 1. `left` is how much time is left before a ripe one is used by itself. */
export function drawFruit(g, element, ripe, left, time) {
  const brush = new Brush(g);
  const { halo } = CLOTHS[element];
  const size = 0.42 + 0.58 * ripe ** 0.7;
  const done = ripe >= 1;
  brush.at([0, -44], done ? sway(time) * 0.09 : sway(time) * 0.03, () => {
    brush.stroke([[0, 0], [1, 16 + (1 - size) * 10]], '#4b3038', 6); brush.stroke([[0, 0], [1, 16 + (1 - size) * 10]], '#9a6f52', 3);
    brush.at([0, 16 + 28 * size], 0, () => {
      if (done) { brush.halo(0, 0, 66 + 3 * sway(time, 1), 0.7, halo); }
      SKINS[element](brush, ripe, time);
      for (const side of [-1, 1]) brush.at([0, element === 'water' ? -27 : -23], side * 0.6 - Math.PI / 2, () => { brush.light(blob([[0, 0], [8, -6], [18, 0], [8, 6]], 7), EDGE); brush.light(blob([[1, 0], [8, -4], [15, 0], [8, 4]], 7), '#8fb84e'); });
    }, size);
  });
  if (done && left > 0) {
    // The same ring as around a gatherer, but it empties.
    g.lineCap = 'butt';
    const arc = (share, color, width) => { g.beginPath(); g.arc(0, 0, 38, -Math.PI / 2, -Math.PI / 2 + share * TAU); g.lineWidth = width; g.strokeStyle = color; g.stroke(); };
    arc(1, 'rgba(20, 22, 28, 0.75)', 7); arc(left, '#ffe08a', 3.6);
  }
}
/** Small sparks around what can be tapped. Slow, so that they never flicker. */
export function drawCharm(g, element, time, r = 36) {
  if (motion.calm) return;
  const brush = new Brush(g);
  const [hot, warm] = CLOTHS[element].glow;
  for (let i = 0; i < 5; i++) { const up = cycle(time / 2.4, i / 5); const a = luck(i) * TAU + up; brush.faint(Math.sin(up * Math.PI), () => { brush.light(disc(Math.cos(a) * r, Math.sin(a) * r * 0.6 - up * 22, 2.6), i % 2 ? hot : warm); }); }
}
