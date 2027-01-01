/* global document */
// A village around its tree, as a whole screen of the game. All places are suggestions, in pixels of the game.
import { blob, Brush, curve, disc, luck, tube } from '../../src/render/drawings/fine/brush.ts';
import { drawFineGatherer } from '../../src/render/drawings/fine/figures.ts';
import { paintFineLand } from '../../src/render/drawings/fine/land.ts';
import { drawFineLodge } from '../../src/render/drawings/fine/lodges.ts';
import { drawFineChampionLodge, drawFinePlot, drawFineStronghold } from '../../src/render/drawings/fine/places.ts';
import { drawFineSite } from '../../src/render/drawings/fine/sites.ts';
import { CASTLES, ROAD, roadPosition } from '../../src/render/map.ts';
import { landShape } from '../../src/render/Terrain.ts';
import { drawBasket, drawFeetRing, drawSeedOf, seedOf } from './baskets.js';
import { drawGifted } from './gifts.js';
import { drawGreatTree } from './greatTree.js';
import { at, drawIcon, EDGE, ELEMENTS, fill, motion } from './kit.js';
import { creatures, flags, THINGS } from './life.js';
import { giftOf } from './symbols.js';
import { STAGES } from './tree.js';
import { drawSlot, SLOTS, text } from './words.js';

export const TREE = { x: 390, y: 600, scale: 0.4 };
/** Smaller, because it is far away. */
const THEIR_TREE = { x: 1040, y: 226, scale: 0.27 };
/** Around the front and sides, each below its own bough. */
export const SITES = { earth: [122, 556], water: [262, 622], fire: [530, 622], air: [670, 556] };
/** Four above the road on your side, two below it, and two across the river. Still eight. */
const PLOTS = [[196, 142], [326, 138], [456, 139], [586, 144], [192, 388], [614, 404], [830, 150], [850, 425]];
const CHAMPION = [74, 438];
const LODGES = [[0, 'melee', 2, 'fire', 'water'], [1, 'armored', 2, 'earth', 'fire'], [4, 'ranged', 2, 'air', 'earth'], [5, 'antiArmor', 2, 'water', 'air']];
const UNITS = [[0, 30000, 'armored', 2, 'earth', 'fire'], [0, 39000, 'melee', 2, 'fire', 'water'], [0, 21000, 'antiArmor', 2, 'water', 'air'], [1, 40000, 'ranged', 2, 'air', 'earth'], [1, 32000, 'melee', 1, 'fire', null]];
const GATHERERS = [['fire', -57, 4, { fire: 0.3 }], ['fire', 57, 4, { fire: 0.5, water: 0.22 }], ['fire', 31, 21, { fire: 0.64, water: 0.36 }], ['water', -57, 4, { water: 0.3, earth: 0.22 }], ['air', -57, 4, { fire: 0.45, air: 0.55 }]];

/** Worn by many feet: from the tree to everything else. */
const WAYS = [
  [[330, 628], [300, 560], [214, 560], [150, 592]], [[462, 628], [494, 560], [580, 560], [642, 592]],
  [[346, 660], [300, 668], [262, 664]], [[446, 660], [494, 668], [530, 664]],
  [[240, 560], [150, 510], [86, 484]], [[272, 556], [222, 490], [194, 424]], [[520, 556], [580, 500], [614, 442]],
  [[284, 556], [292, 440], [286, 300]],
];
/** Furniture: what, where, and how large. `more` only comes with "Lively". */
const FURNITURE = [
  ['hut', 30, 648, 1, 0], ['hut', 88, 694, 1.06, 1], ['hut', 716, 672, 1.05, 2],
  ['garden', 176, 676, 0.9], ['rack', 612, 694, 1], ['logs', 30, 700, 0.9], ['boat', 768, 612, 0.9],
  ['seats', 660, 690, 0.8], ['pots', 318, 520, 0.9], ['mat', 478, 528, 1],
  ['more', 'pots', 748, 690, 0.85], ['more', 'rack', 506, 512, 0.85], ['more', 'logs', 138, 470, 0.8],
  ['more', 'fence', 26, 560, 0.9, 4], ['more', 'fence', 728, 500, 0.9, 5], ['more', 'stones', 560, 470, 0.9], ['more', 'mat', 122, 654, 0.9], ['more', 'pots', 250, 510, 0.75],
];
const LIFE = {
  some: { hoppers: [[[222, 512], [258, 520], [232, 538]], [[570, 660], [600, 640], [586, 684]]], goats: [[150, 704, 1]], flowers: [[470, 486], [690, 480]], leap: [806, 560] },
  lively: { hoppers: [[[222, 512], [258, 520], [232, 538]], [[570, 660], [600, 640], [586, 684]], [[146, 676], [122, 700], [160, 712]], [[640, 470], [676, 486], [648, 500]]], goats: [[150, 704, 1], [206, 706, -1], [700, 462, -1]], flowers: [[470, 486], [690, 480], [60, 612], [330, 470]], leap: [806, 560] },
};

const lands = new Map();
function background(details) {
  const made = lands.get(details);
  if (made) return made;
  const c = Object.assign(document.createElement('canvas'), { width: 1920, height: 1080 });
  lands.set(details, c);
  const g = c.getContext('2d');
  g.scale(1.5, 1.5);
  const nearest = ([x, y]) => ROAD.reduce((a, b) => (Math.hypot(b.x - x, b.y - y) < Math.hypot(a.x - x, a.y - y) ? b : a));
  const taken = [...PLOTS, CHAMPION, [THEIR_TREE.x, THEIR_TREE.y - 20]];
  const shape = landShape();
  paintFineLand(g, {
    ...shape,
    meadow: { x: 6, y: 462, width: 752, height: 254 },
    paths: PLOTS.map((plot) => [{ x: plot[0], y: plot[1] }, nearest(plot)]),
    trees: shape.trees.filter(({ x, y }) => (x > 800 || y < 210) && taken.every(([a, b]) => Math.abs(a - x) > 84 || Math.abs(b - y) > 84)),
  });
  const brush = new Brush(g);
  // The square around the tree, and the ways that lead there.
  const ground = (grow, color, to) => {
    for (const way of WAYS) brush.light(tube(curve(way), curve(way).map((_, i) => 21 + grow + Math.sin(i * 1.3) * 2)), color);
    brush.light(blob(Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; const d = 1 + (luck(i) - 0.5) * 0.09; return [TREE.x + Math.cos(a) * (132 + grow / 2) * d, 626 + Math.sin(a) * (66 + grow / 2) * d]; }), 7), to ?? color);
  };
  brush.faint(0.4, () => { ground(9, '#7d6a44'); });
  ground(0, '#c9a874', '#cdae7c');
  brush.faint(0.5, () => { ground(-11, '#dcc291'); });
  // Flat stones in half a circle, as in front of something sacred.
  for (let i = 0; i < 15; i++) { const a = (i / 14) * Math.PI; brush.fill(disc(TREE.x + Math.cos(a) * 112, 632 + Math.sin(a) * 50, 9 + luck(i) * 3, 4.6), '#aaa593', { size: 0.25 }); }
  const t = 0.4;
  PLOTS.forEach(([x, y], i) => { at(g, x, y + 30, 0.35, () => { const lodge = LODGES.find(([slot]) => slot === i); if (lodge) drawFineLodge(g, lodge[1], lodge[2], t); else drawFinePlot(g); }); });
  CASTLES.forEach(({ x, y }, i) => { at(g, x, y + 44, 0.4, () => { drawFineStronghold(g, i, t); }); });
  at(g, CHAMPION[0], CHAMPION[1] + 30, 0.33, () => { drawFineChampionLodge(g, t); });
  return c;
}
function mark(g, x, y, element, infusion) {
  if (infusion) { fill(g, disc(x + 22, y + 3, 13), '#b8bfcc'); fill(g, disc(x + 22, y + 3, 11.4), EDGE); at(g, x + 22, y + 3, 0.68, () => { drawIcon(g, infusion); }); }
  fill(g, disc(x, y, 15), '#b8bfcc'); fill(g, disc(x, y, 13.4), EDGE);
  at(g, x, y, 0.85, () => { drawIcon(g, element); });
}

/** `details` is "none", "some" or "lively". `grown` replaces the stage of your tree, and nobody works at the site `hide`. */
export function drawVillage(g, { details, stage, grown = STAGES[stage], hide = null, shares, powers }, time) {
  const still = motion.calm;
  g.drawImage(background(details), 0, 0, 1280, 720);
  const brush = new Brush(g);
  at(g, THEIR_TREE.x, THEIR_TREE.y, THEIR_TREE.scale, () => { drawGreatTree(g, STAGES[stage === 'fireEarth' ? 'waterAir' : stage], 1, time + 0.7); });
  // From the back to the front, so that whoever is lower stands in front.
  const list = [[TREE.y, () => { at(g, TREE.x, TREE.y, TREE.scale, () => { drawGreatTree(g, grown, 0, time); }); }]];
  if (details !== 'none') for (const item of FURNITURE) {
    const extra = item[0] === 'more';
    if (extra && details !== 'lively') continue;
    const [what, x, y, size, k] = extra ? item.slice(1) : item;
    list.push([y, () => { brush.at([x, y], 0, () => { THINGS[what](brush, what === 'rack' ? time : k); }, size); }]);
  }
  for (const e of ELEMENTS) { const [x, y] = SITES[e]; list.push([y + 26, () => { at(g, x, y + 30, 0.52, () => { drawFineSite(g, e, still ? 0.4 : time); }); }]); }
  GATHERERS.forEach(([e, dx, dy, parts], i) => {
    if (e === hide) return;
    const [x, y] = [SITES[e][0] + dx, SITES[e][1] + dy + 24];
    list.push([y + 4, () => {
      const seed = seedOf(parts);
      at(g, x, y, 0.8, () => { drawFeetRing(g, parts, time, 'back'); });
      at(g, x, y, [dx > 0 ? -0.36 : 0.36, 0.36], () => { drawFineGatherer(g, e, 'attack', still ? 0.1 : (time * 0.5 + i * 0.3) % 1); });
      at(g, x, y, 0.8, () => { drawFeetRing(g, parts, time, 'front'); });
      if (seed) at(g, x, y - 78, 0.8, () => { drawSeedOf(g, seed, time); });
    }]);
  });
  ELEMENTS.forEach((e, i) => { list.push([690, () => { at(g, TREE.x - 51 + i * 34, 690, 0.56, () => { drawBasket(g, e, shares[i], time + i * 0.4); }); }]); });
  for (const [, paint] of list.sort(([a], [b]) => a - b)) paint();
  if (details !== 'none') {
    if (details === 'lively') for (const [x, y] of [[236, 536], [556, 536]]) { brush.stroke([[x, y], [x, y - 46]], '#7a5540', 4); flags(brush, [x, y - 44], [x < TREE.x ? 350 : 442, 508], time); }
    creatures(g, time, LIFE[details]);
  }
  for (const [i, , , e, second] of LODGES) mark(g, PLOTS[i][0] - 12, PLOTS[i][1] - 58, e, second);
  for (const [player, progress, type, level, e, second] of UNITS) {
    const { x, y } = roadPosition(player, progress);
    g.lineWidth = 3; g.strokeStyle = player ? '#b5483a' : '#6fa9c4';
    fill(g, disc(x, y + 14, 24, 9), '#14161c', 0.35);
    g.stroke(disc(x, y + 14, 24, 9));
    at(g, x, y + 14, [player ? -0.455 : 0.455, 0.455], () => { drawGifted(g, type, level, 'walk', still ? 0.2 : (time * 0.55 + progress / 9000) % 1, second && giftOf(second), time); });
    mark(g, x - 10, y + (player ? 62 : -102), e, second);
  }
  for (const e of ELEMENTS) { const [x, y] = SITES[e]; const n = e === hide ? 1 : GATHERERS.filter(([one]) => one === e).length; at(g, x - 12, y + 72, 0.9, () => { drawIcon(g, e); }); text(g, String(n), x + 14, y + 73); }
  powers.forEach((power, i) => { at(g, ...SLOTS[i], 1, () => { drawSlot(g, power); }); });
}
