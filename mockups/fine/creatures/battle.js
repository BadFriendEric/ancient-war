/* global document */
// A small battle with three lines on each side, on the land of the game and at its size.
import { paintFineLand } from '../../../src/render/drawings/fine/land.ts';
import { drawFineStronghold } from '../../../src/render/drawings/fine/places.ts';
import { CASTLES, roadPosition } from '../../../src/render/map.ts';
import { landShape } from '../../../src/render/Terrain.ts';
import { LANE_LENGTH } from '../../../src/sim/index.ts';
import { put, ring, riderOf, secondsOf, SCALE, TODAY } from './figures.js';
import { calm, clamp, lerp, span } from './parts.js';
import { STRIKE } from './riders.js';

/** The part of the screen that is shown. */
export const VIEW = { x: 0, y: 4, w: 1280, h: 416 };
export const BATTLE_SECONDS = 19;
const HIT_MS = 90;
/** Where each line stands when the armies have met, as a share of the road from its own castle. */
const AT = { front: 0.466, middle: 0.372, back: 0.25 };

const army = (tribe) => {
  const one = (id, line, across, back = 0, falls = null) => ({ id, tribe, line, across, at: AT[line] - back, falls, offset: Math.abs(across) * 0.017 + back * 9 + tribe * 0.23 });
  return [
    one('stone-bearer', 'front', -20), one('ember-dancer', 'front', 3, -0.008, tribe === 0 ? 11.4 : null), one('stone-bearer', 'front', 26, 0.008),
    one('tide-spear', 'middle', -14), one('tide-spear', 'middle', 18, 0.02),
    // Those at the back fall one after another, if riders reach them.
    one('wind-slinger', 'back', -18, 0, tribe === 1 ? 9.6 : null), one('wind-slinger', 'back', 20, 0.034, tribe === 1 ? 13.2 : null),
  ];
};
const ARMIES = [...army(0), ...army(1)];
/** When each rider leaves, where it lands, and when it falls. */
const FLIGHTS = [
  { tribe: 0, from: 0.32, to: 1 - AT.back - 0.05, across: -18, leaves: 4.4, falls: null },
  { tribe: 0, from: 0.3, to: 1 - AT.back - 0.02, across: 22, leaves: 4.9, falls: 12.1 },
  { tribe: 1, from: 0.31, to: 1 - AT.back - 0.05, across: 2, leaves: 8, falls: null },
];
const MARCH = 3.4;

let land = null;
function landPicture() {
  if (land) return land;
  land = document.createElement('canvas');
  land.width = VIEW.w * 1.5;
  land.height = VIEW.h * 1.5;
  const g = land.getContext('2d');
  g.scale(1.5, 1.5);
  g.translate(-VIEW.x, -VIEW.y);
  paintFineLand(g, landShape());
  CASTLES.forEach(({ x, y }, tribe) => { g.save(); g.translate(x, y); g.scale(0.4, 0.4); drawFineStronghold(g, tribe, 0.4); g.restore(); });
  return land;
}

const point = (tribe, share, across) => roadPosition(tribe, share * LANE_LENGTH, across);
const march = (at, time) => at - (1 - clamp(time / MARCH)) * 0.24;
const walkOf = (id) => (riderOf(id) ? riderOf(id).stride * SCALE : 62);

export function drawBattle(g, { id, time, limiter, now, memory, shape }) {
  const t = time % BATTLE_SECONDS;
  const round = Math.floor(time / BATTLE_SECONDS);
  const fade = 1 - span(t, BATTLE_SECONDS - 0.7, BATTLE_SECONDS) + 0;
  g.save();
  g.drawImage(landPicture(), 0, 0, VIEW.w, VIEW.h);
  g.translate(-VIEW.x, -VIEW.y);
  const list = [];
  const strike = (key, target) => {
    memory.hits ??= new Map();
    const name = `${round} ${key}`;
    if (memory.hits.has(name)) return;
    memory.hits.set(name, true);
    // The white flash asks the same limiter as the game: three in a second at most.
    if (limiter.allow(now, calm.on)) memory[target] = now;
  };
  ARMIES.forEach((unit, i) => {
    const { tribe, across, falls } = unit;
    const at = march(unit.at, t);
    const { x, y } = point(tribe, at, across);
    const marching = t < MARCH;
    const seconds = secondsOf(unit.id, 'attack');
    const fight = t - MARCH - unit.offset;
    const attacks = !marching && fight > 0 && (unit.line !== 'back' || t < 17);
    const phase = marching ? ((at / 1) * 1020) / walkOf(unit.id) % 1 : attacks ? (fight / seconds) % 1 : (t / 2 + unit.offset) % 1;
    const gone = falls === null ? 0 : span(t, falls, falls + 0.5);
    if (gone >= 1) return;
    list.push({ id: unit.id, tribe, move: marching ? 'walk' : attacks ? 'attack' : 'idle', t: (phase + 1) % 1, x: x - (tribe === 0 ? 1 : -1) * gone * 26, y, wide: TODAY[unit.id].ring, alpha: 1 - gone, key: `u${i}`, up: 0 });
  });
  FLIGHTS.forEach((flight, i) => {
    const rider = riderOf(id);
    const { tribe, across, leaves } = flight;
    const s = rider.seconds;
    const lands = leaves + s.fly;
    const fights = lands + s.land;
    const falls = flight.falls ?? 99;
    let [move, k, at, up] = ['idle', (t / s.idle) % 1, march(flight.from, t), 0];
    if (t < MARCH) [move, k] = ['walk', ((at * 1020) / walkOf(id) + i * 0.3 + 1) % 1];
    else if (t >= falls) { if (t > falls + s.fall) return; [move, k, at] = ['fall', (t - falls) / s.fall, flight.to]; }
    else if (t >= fights) {
      const n = (t - fights) / s.attack;
      [move, k, at] = ['attack', n % 1, flight.to];
      const victims = ARMIES.map((unit, j) => ({ ...unit, j })).filter((unit) => unit.tribe !== tribe && unit.line === 'back' && (unit.falls === null || unit.falls > t));
      if (victims.length === 0) { move = 'idle'; k = (t / s.idle) % 1; }
      else if (k > STRIKE && k < STRIKE + 0.2) strike(`${i} ${Math.floor(n)}`, `flash${victims[i % victims.length].j}`);
    } else if (t >= lands) [move, k, at] = ['land', (t - lands) / s.land, flight.to];
    else if (t >= leaves) { k = (t - leaves) / s.fly; move = 'fly'; at = lerp(flight.from, flight.to, rider.along(k)); up = rider.height(k) * SCALE; }
    const { x, y } = point(tribe, at, across);
    list.push({ id, tribe, move, t: k, x, y, wide: 1.3, alpha: 1, key: `r${i}`, up });
  });
  g.globalAlpha = Math.min(fade, span(t, 0, 0.5));
  for (const one of list) {
    if (one.up > 0) { g.fillStyle = 'rgba(20, 16, 32, 0.3)'; g.beginPath(); g.ellipse(one.x, one.y, 24, 9, 0, 0, 7); g.fill(); }
    ring(g, one.x, one.y, one.wide, one.tribe, one.move === 'fall' ? 1 - span(one.t, 0.5, 0.9) : one.alpha);
  }
  // Whoever flies is in front of everyone on the ground.
  list.sort((a, b) => (a.up > 30) - (b.up > 30) || a.y - b.y);
  for (const one of list) {
    const flash = one.key[0] === 'u' && now - (memory[`flash${one.key.slice(1)}`] ?? -1e9) < HIT_MS;
    put(g, { ...one, tint: shape ? ['#17131f', 1] : flash ? ['#ffffff', 0.8] : null });
  }
  g.restore();
}
