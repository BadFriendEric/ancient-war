/* global document */
// The whole screen of the game with everything from this page in its place, 1280 x 720 as in the game.
import { drawFineGatherer } from '../../src/render/drawings/fine/figures.ts';
import { paintFineLand } from '../../src/render/drawings/fine/land.ts';
import { drawFineLodge } from '../../src/render/drawings/fine/lodges.ts';
import { drawFineChampionLodge, drawFineGreatLodge, drawFinePlot, drawFineStronghold } from '../../src/render/drawings/fine/places.ts';
import { drawFineSite } from '../../src/render/drawings/fine/sites.ts';
import { drawFineUnit } from '../../src/render/drawings/fine/units.ts';
import { CASTLES, PLACES, PLOTS, roadPosition, SITES } from '../../src/render/map.ts';
import { landShape } from '../../src/render/Terrain.ts';
import { drawBasket, drawFeetRing, drawHeadRing, drawSeedOf } from './baskets.js';
import { at, disc, drawIcon, EDGE, ELEMENTS, fill, motion } from './kit.js';
import { drawSymbol, giftOf } from './symbols.js';

const LODGES = [[0, 'melee', 2, 'fire', 'water'], [1, 'armored', 2, 'earth', 'fire'], [4, 'ranged', 2, 'air', 'earth'], [5, 'antiArmor', 2, 'water', 'air']];
const UNITS = [[0, 30000, 'armored', 2, 'earth', 'fire'], [0, 39000, 'melee', 2, 'fire', 'water'], [0, 21000, 'antiArmor', 2, 'water', 'air'], [1, 40000, 'ranged', 2, 'air', 'earth'], [1, 32000, 'melee', 1, 'fire', null]];
/** Three in front of Fire, which is as crowded as a site usually gets. */
export const GATHERERS = [['fire', -57, 4, 0.3], ['fire', 57, 4, 0.72], ['fire', -31, 21, 1], ['water', -57, 4, 0.5], ['air', 57, 4, 0.88]];
/** The unit whose infusion a gift belongs to wears it here, on its own plate beside the element. */
function mark(g, x, y, element, infusion) {
  fill(g, disc(x, y, 15), '#b8bfcc'); fill(g, disc(x, y, 13.4), EDGE);
  at(g, x, y, 0.85, () => { drawIcon(g, element); });
  if (infusion) at(g, x + 22, y + 3, 0.27, () => { drawSymbol(g, giftOf(infusion)); });
}

let land = null;
function background() {
  if (land) return land;
  land = Object.assign(document.createElement('canvas'), { width: 1920, height: 1080 });
  const g = land.getContext('2d');
  g.scale(1.5, 1.5);
  paintFineLand(g, landShape());
  const t = 0.4;
  for (const [i, { x, y }] of PLOTS.entries()) at(g, x, y + 30, 0.35, () => { const lodge = LODGES.find(([slot]) => slot === i); if (lodge) drawFineLodge(g, lodge[1], lodge[2], t); else drawFinePlot(g); });
  for (const e of ELEMENTS) at(g, SITES[e].x, SITES[e].y + 30, 0.52, () => { drawFineSite(g, e, t); });
  CASTLES.forEach(({ x, y }, i) => { at(g, x, y + 44, 0.4, () => { drawFineStronghold(g, i, t); }); });
  at(g, PLACES.champion.x, PLACES.champion.y + 30, 0.33, () => { drawFineChampionLodge(g, t); });
  at(g, PLACES.lodge.x, PLACES.lodge.y + 28, 0.32, () => { drawFineGreatLodge(g, null, t); });
  return land;
}
const text = (g, words, x, y, size = 24, color = '#fff8e8', align = 'center') => {
  g.font = `600 ${size}px system-ui, sans-serif`;
  g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = 5; g.strokeStyle = EDGE; g.strokeText(words, x, y);
  g.fillStyle = color; g.fillText(words, x, y);
};

/** `shares` are the four baskets, and `lit` how much each of the three powers lights up. */
export function drawScene(g, { shares, ring, powers, lit }, time) {
  g.drawImage(background(), 0, 0, 1280, 720);
  for (const [i, , , e, second] of LODGES) mark(g, PLOTS[i].x - 12, PLOTS[i].y - 58, e, second);
  const still = motion.calm;
  for (const [player, progress, type, level, e, second] of UNITS) {
    const { x, y } = roadPosition(player, progress);
    g.lineWidth = 3; g.strokeStyle = player ? '#b5483a' : '#6fa9c4';
    fill(g, disc(x, y + 14, 24, 9), '#14161c', 0.35);
    g.stroke(disc(x, y + 14, 24, 9));
    at(g, x, y + 14, [player ? -0.455 : 0.455, 0.455], () => { drawFineUnit(g, type, level, 'walk', still ? 0.2 : (time * 0.55 + progress / 9000) % 1); });
    mark(g, x - 10, y + (player ? 62 : -102), e, second);
  }
  const all = Math.min(...shares) >= 1;
  for (const [i, [e, dx, dy, share]] of GATHERERS.entries()) {
    const [x, y] = [SITES[e].x + dx, SITES[e].y + dy + 24];
    if (ring === 'feet') at(g, x, y, 0.8, () => { drawFeetRing(g, e, share, time, 'back'); });
    at(g, x, y, [dx > 0 ? -0.36 : 0.36, 0.36], () => { drawFineGatherer(g, e, 'attack', still ? 0.1 : (time * 0.5 + i * 0.3) % 1); });
    if (ring === 'feet') at(g, x, y, 0.8, () => { drawFeetRing(g, e, share, time, 'front'); });
    else at(g, x, y - 76, 0.86, () => { drawHeadRing(g, e, share, time); });
    if (share >= 1) at(g, x, y - (ring === 'feet' ? 78  : 110), 0.8, () => { drawSeedOf(g, e, time); });
  }
  if (all) at(g, 128, 640, [0.36, 0.36], () => { drawFineGatherer(g, 'fire', 'idle', still ? 0 : (time / 2) % 1); });
  ELEMENTS.forEach((e, i) => { at(g, 30 + i * 37, 703, 0.6, () => { drawBasket(g, e, shares[i], time + i * 0.4); }); });
  for (const e of ELEMENTS) { const n = GATHERERS.filter(([one]) => one === e).length; at(g, SITES[e].x - 12, 672, 0.9, () => { drawIcon(g, e); }); text(g, String(n), SITES[e].x + 14, 673); }
  powers.forEach(([id, e], i) => { at(g, 1038 + i * 92, 520, 0.72 * (1 + (still ? 0 : lit[i] * 0.07)), () => { drawSymbol(g, id, e, lit[i], time); }); });
}
