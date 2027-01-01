// From a seed to an opened bud and a ripe fruit, step by step, on the whole screen of the game.
import { Brush, CLOTHS, disc } from '../../src/render/drawings/fine/brush.ts';
import { drawFineGatherer } from '../../src/render/drawings/fine/figures.ts';
import { drawFeetRing, drawSeedOf } from './baskets.js';
import { BUDS, drawBud, drawBurst, drawCharm, drawClimb, drawFruit, FRUIT, twigSign } from './buds.js';
import { at, motion, PAINT } from './kit.js';
import { drawVillage, SITES, TREE } from './village.js';
import { text } from './words.js';

/** Seconds from the start. The real tree grows for 45 seconds and a fruit ripens for 60, which would be long to watch. */
export const STEPS = {
  ready: ['A seed is ready', 0, 3], choose: ['Choose a bud', 3, 7], plant: ['Plant the seed', 7, 10], open: ['The bud opens', 10, 13], grow: ['The tree grows', 13, 17], fruit: ['Ripe fruit', 17, 24.5],
};
const END = 24.5;
/** Without a fruit, Air skips the last step. */
export const lengthOf = (element) => (FRUIT[element] ? END : 17);

/** Where buds are, in units of the tree. The one for the army is outside, and the one for the village inside. */
const BUD_AT = { earth: { army: [-392, -336], village: [-186, -424] }, water: { army: [-262, -528], village: [-44, -604] }, fire: { army: [262, -528], village: [44, -604] }, air: { army: [392, -336], village: [186, -424] } };
const FRUIT_AT = { earth: [-292, -262], water: [-138, -416], fire: [138, -416] };
const onScreen = ([x, y]) => [TREE.x + x * TREE.scale, TREE.y + y * TREE.scale];
/** All blossoms that are open at the start, and the first bud to be planted here. */
const BEFORE = { fire: 1, water: 1, earth: 2, air: 0 };
const OPEN = [['fire', 'army', 0], ['water', 'village', 0], ['earth', 'army', 0], ['earth', 'village', 0]];
const ease = (p) => { const q = Math.max(0, Math.min(1, p)); return q * q * (3 - 2 * q); };
const part = (t, from, to) => Math.max(0, Math.min(1, (t - from) / (to - from)));

function pill(g, x, y, words, twig, element, strong) {
  g.font = '700 25px system-ui, sans-serif';
  const half = g.measureText(words).width / 2 + 27;
  g.beginPath(); g.roundRect(x - half, y - 20, half * 2, 40, 20);
  g.fillStyle = strong ? '#3c2f1a' : '#1b1526'; g.fill();
  g.lineWidth = 3; g.strokeStyle = strong ? '#ffe08a' : PAINT[element].main; g.stroke();
  at(g, x - half + 20, y, 1, () => { twigSign(g, twig, 0.95); });
  text(g, words, x + 11, y + 1, { size: 25, weight: 700, edge: 0 });
}
/** In the corner that already explains gatherers and powers. */
function panel(g, element, great) {
  const [x, y, w, h] = [912, 376, 358, 190];
  g.beginPath(); g.roundRect(x, y, w, h, 12); g.fillStyle = 'rgba(20, 22, 28, 0.94)'; g.fill();
  g.lineWidth = 3; g.strokeStyle = '#f0c04a'; g.stroke();
  ['army', 'village'].forEach((twig, i) => {
    const [name, one, two] = BUDS[element][twig][great];
    const top = y + 20 + i * 86;
    at(g, x + 24, top + 2, 1, () => { twigSign(g, twig); });
    text(g, name, x + 46, top, { size: 25, weight: 700, align: 'left', color: '#ffcf6e', edge: 0 });
    text(g, one, x + 46, top + 27, { align: 'left', weight: 500, edge: 0 });
    text(g, two, x + 46, top + 53, { align: 'left', weight: 500, edge: 0 });
  });
}

/** `element` is the seed, and `twig` the bud you pick. `step` is where in the story it is, in seconds. */
export function drawStory(g, { element, twig, details, shares, powers }, step, time) {
  const calm = motion.calm;
  const left = element === 'earth' || element === 'water';
  const great = BEFORE[element] >= 2 ? 1 : 0;
  const withFruit = step >= 17 && FRUIT[element];
  const wake = ease(part(step, 10.5, 12));
  const grown = { ...BEFORE, [element]: withFruit ? 4 : BEFORE[element] + wake };
  drawVillage(g, { details, stage: 'fireEarth', grown, hide: element, shares, powers }, time);
  const brush = new Brush(g);
  const pick = onScreen(BUD_AT[element][twig]);

  // Open blossoms stay small, so that the crown is still a crown.
  const blossoms = withFruit ? [...OPEN.filter(([e]) => e !== element), ...['army', 'village'].flatMap((one) => [[element, one, 0], ...(one === 'army' ? [[element, one, 1]] : [])])] : OPEN;
  const places = new Map();
  for (const [e, one, big] of blossoms) {
    const [x, y] = onScreen(BUD_AT[e][one]);
    const n = (places.get(`${e}${one}`) ?? 0);
    places.set(`${e}${one}`, n + 1);
    at(g, x + n * (left ? 24 : -24), y + n * 16, 0.44, () => { drawBud(g, e, one, big === 1, 1, 0, time); });
  }

  // While you choose, everything else goes dark, as it does for a Command.
  const dusk = ease(part(step, 3, 3.4)) * (1 - ease(part(step, 6.7, 7.1)));
  if (dusk > 0) { g.fillStyle = `rgba(16, 10, 34, ${0.58 * dusk})`; g.fillRect(0, 0, 1280, 720); }

  // The gatherer: at work, on the way to the roots, planting, and back.
  const [sx, sy] = SITES[element];
  const home = [sx + (left ? 57 : -57), sy + 28];
  const roots = [TREE.x + (left ? -54 : 54), 642];
  const go = step < 7 ? 0 : step < 9 ? part(step, 7, 9) : step < 13 ? 1 : 1 - part(step, 13, 15);
  // Along the path, and not through a place where others work.
  const bend = [TREE.x + (left ? -118 : 118), 556];
  const [x, y] = [0, 1].map((k) => home[k] * (1 - go) ** 2 + 2 * bend[k] * go * (1 - go) + roots[k] * go * go);
  const walking = go > 0 && go < 1;
  const toTree = (left ? 1 : -1) * (step >= 13 && walking ? -1 : 1) * (go === 0 ? -1 : 1);
  const planted = step >= 9.6;
  const ring = planted ? { [element]: step < 15 ? 0.001 : 0.001 + part(step, 15, 24) * 0.09 } : { [element]: 1 };
  if (!walking && go === 0) at(g, x, y, 0.8, () => { drawFeetRing(g, ring, time, 'back'); });
  const digs = step > 9 && step < 13 || go === 0;
  at(g, x, y, [toTree * 0.36, 0.36], () => { drawFineGatherer(g, element, walking ? 'walk' : digs && step < 10.4 || go === 0 ? 'attack' : 'idle', calm ? 0.2 : (walking ? time * 1.3 : digs && go === 1 ? part(step, 9, 10.4) * 0.99 : time * 0.5) % 1); });
  if (!walking && go === 0) at(g, x, y, 0.8, () => { drawFeetRing(g, ring, time, 'front'); });
  if (!planted) at(g, x, y - 78 + (step > 9 ? part(step, 9, 9.6) * 70 : 0), 0.8, () => { drawSeedOf(g, [element], time); });
  if (dusk > 0) { g.save(); g.globalAlpha = dusk; g.lineWidth = 3.4; g.strokeStyle = '#ffe08a'; g.stroke(disc(x, y, 31, 13)); g.restore(); }

  // The bough shows that it waits for this seed.
  if (step < 3) for (const one of ['army', 'village']) { const [bx, by] = onScreen(BUD_AT[element][one]); at(g, bx, by, 0.5, () => { drawBud(g, element, one, great === 1, 0, 0.9, time); }); }
  if (step >= 3 && step < 10.5) {
    const chosen = part(step, 5.8, 6.3);
    for (const one of ['village', 'army']) {
      const mine = one === twig;
      const [bx, by] = onScreen(BUD_AT[element][one]);
      const show = ease(part(step, 3, 3.5)) * (mine ? 1 : 1 - chosen);
      if (show <= 0) continue;
      g.save(); g.globalAlpha = show;
      const tap = mine ? 1 + 0.16 * Math.sin(part(step, 5.8, 6.3) * Math.PI) : 1;
      const size = step > 6.7 ? 1.3 - 0.6 * ease(part(step, 6.7, 7.2)) : (0.65 + 0.65 * show) * tap;
      at(g, bx, by, size, () => { drawBud(g, element, one, great === 1, 0, 1, time); drawCharm(g, element, time + (mine ? 0 : 1)); });
      if (dusk > 0.05) { g.globalAlpha = show * dusk; const out = left ? -1 : 1; const words = BUDS[element][one][great][0]; g.font = '700 25px system-ui, sans-serif'; const half = g.measureText(words).width / 2 + 27; const beside = bx + out * (half + 48); if (one === 'army') pill(g, beside < half + 8 ? Math.max(half + 8, bx) : beside, beside < half + 8 ? by + 74 : by + 4, words, one, element, mine && chosen > 0); else pill(g, bx - out * 20, by - 84, words, one, element, mine && chosen > 0); }
      g.restore();
    }
    if (dusk > 0) { g.save(); g.globalAlpha = dusk; panel(g, element, great); g.restore(); }
  }

  // The seed goes into the ground, and its light climbs up.
  if (step > 9.5 && step < 11) {
    const s = left ? -1 : 1;
    brush.faint(1 - part(step, 10.2, 11), () => { brush.halo(roots[0], 644, 46, 0.7 * part(step, 9.5, 9.8), CLOTHS[element].halo); });
    const low = element === 'earth' || element === 'air';
    drawClimb(g, element, [[s * 150, 78], [s * 104, -20], [s * 92, -180], low ? [s * 142, -262] : [s * 92, -344], BUD_AT[element][twig]].map(onScreen), part(step, 9.7, 10.55), 0.8);
  }
  const opening = ease(part(step, 10.5, 11.5));
  if (step >= 10.5 && !withFruit) {
    const small = ease(part(step, 12.4, 13.2));
    const n = places.get(`${element}${twig}`) ?? 0;
    at(g, pick[0] + small * n * (left ? 24 : -24), pick[1] + small * n * 16, 0.7 + 0.55 * opening * (1 - small) - small * 0.26, () => { drawBud(g, element, twig, great === 1, opening, 0.9 * (1 - small), time); drawBurst(g, element, part(step, 10.8, 12.3)); });
    const say = part(step, 11, 13);
    if (say > 0 && say < 1) { g.save(); g.globalAlpha = Math.min(1, say / 0.12, (1 - say) / 0.2); text(g, `${BUDS[element][twig][great][0]}!`, Math.max(110, Math.min(700, pick[0])), pick[1] - 52 - (calm ? 0 : say * 12), { size: 30, weight: 750, color: '#ffe08a', edge: 7 }); g.restore(); }
  }

  // Until it takes the next seed, a ring lies around its roots and fills.
  if (step >= 11.5 && step < 17) {
    const share = Math.max(0.01, part(step, 11.5, 16.6));
    const arc = (to, color, width) => { g.beginPath(); g.ellipse(TREE.x, 622, 66, 21, 0, Math.PI, Math.PI - to * Math.PI, true); g.lineCap = 'round'; g.lineWidth = width; g.strokeStyle = color; g.stroke(); };
    g.save(); g.globalAlpha = Math.min(1, part(step, 11.5, 12) * 1, 1 - part(step, 16.7, 17));
    arc(1, 'rgba(20, 22, 28, 0.85)', 11); arc(1, '#5d5a68', 5.5); arc(share, '#c3a8f0', 6); arc(share, '#f0e4ff', 2);
    g.restore();
  }

  if (withFruit) {
    const ripe = part(step, 17, 20.2);
    const used = part(step, 23, 24.2);
    const [fx, fy] = onScreen(FRUIT_AT[element]);
    if (used <= 0.12) at(g, fx, fy, 0.86 * (1 + used * 1.4), () => { drawFruit(g, element, ripe, ripe >= 1 ? 1 - part(step, 20.2, 24.4) * 0.5 : 0, time); if (ripe >= 1) drawCharm(g, element, time, 42); });
    at(g, fx, fy, 1.1, () => { drawBurst(g, element, used); });
    const s = left ? -1 : 1;
    if (ripe >= 1 && used < 0.1) { g.save(); g.globalAlpha = part(step, 20.2, 20.6); text(g, FRUIT[element], element === 'earth' ? fx - 8 : fx + s * -4, fy + 54, { size: 25, weight: 700, color: '#fff8e8', edge: 7 }); g.restore(); }
    if (used > 0.05) { g.save(); g.globalAlpha = Math.min(1, used / 0.15, (1 - used) / 0.25); text(g, `${FRUIT[element]}!`, Math.max(150, fx), fy - 50 - used * 14, { size: 32, weight: 750, color: '#ffe08a', edge: 7 }); g.restore(); }
  }
}
