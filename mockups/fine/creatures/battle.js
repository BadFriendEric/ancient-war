/* global document */
// A small battle with three lines on each side, on the land of the game and at its size.
import { Brush } from '../../../src/render/drawings/fine/brush.ts';
import { paintFineLand } from '../../../src/render/drawings/fine/land.ts';
import { drawFineStronghold } from '../../../src/render/drawings/fine/places.ts';
import { CASTLES, roadPosition } from '../../../src/render/map.ts';
import { landShape } from '../../../src/render/Terrain.ts';
import { LANE_LENGTH } from '../../../src/sim/index.ts';
import { put, ring, ringOf, riderOf, secondsOf, SCALE } from './figures.js';
import { burning, PIECES } from './golem.js';
import { stream } from './scenes.js';
import { calm, clamp, lerp, smooth, span } from './parts.js';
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
const FIRST = [...army(0), ...army(1)];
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
  FIRST.forEach((unit, i) => {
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
    list.push({ id: unit.id, tribe, move: marching ? 'walk' : attacks ? 'attack' : 'idle', t: (phase + 1) % 1, x: x - (tribe === 0 ? 1 : -1) * gone * 26, y, wide: ringOf(unit.id), alpha: 1 - gone, key: `u${i}`, up: 0 });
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
      const victims = FIRST.map((unit, j) => ({ ...unit, j })).filter((unit) => unit.tribe !== tribe && unit.line === 'back' && (unit.falls === null || unit.falls > t));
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

// ---------- All four new units at once ----------

export const SECOND_SECONDS = 21;
const MEET = 3.6;
/** Everyone who stands in a line. `from` is when they set out: fast ones are there long before the others. */
const SECOND = [0, 1].flatMap((tribe) => [
  ...[[-20, 0], [4, 0.014], [24, -0.006]].map(([across, back], i) => ({ id: 'hound', tribe, across, at: 0.462 - back, from: 0.02 + i * 0.03, meets: 1.9, falls: tribe === 1 ? [10.2, 12, 99][i] : [99, 14.6, 99][i] })),
  { id: 'stone-bearer', tribe, across: -16, at: 0.398, from: 0.22, meets: MEET },
  { id: 'stone-bearer', tribe, across: 22, at: 0.388, from: 0.215, meets: MEET },
  { id: 'tide-spear', tribe, across: 0, at: 0.318, from: 0.14, meets: MEET },
  { id: 'wind-slinger', tribe, across: -18, at: 0.236, from: 0.07, meets: MEET, falls: tribe === 1 ? 12.4 : 99 },
  { id: 'healer', tribe, across: 20, at: 0.2, from: 0.03, meets: MEET, falls: tribe === 1 ? 16.2 : 99 },
]);
/** The ram of the left side: when it is where. It fights nobody on its way. */
const RAM = [[0, 0.06], [4.6, 0.3], [9.4, 0.7], [12.6, 0.888]];
const HAWK = { from: 0.27, to: 0.716, across: -16, leaves: 6.6 };

const along = (list, t) => { const i = list.findLastIndex(([when]) => when <= t); const [a, b] = [list[i], list[i + 1]]; return b === undefined ? a[1] : lerp(a[1], b[1], (t - a[0]) / (b[0] - a[0])); };

export function drawSecond(g, { time, limiter, now, memory, shape }) {
  const t = time % SECOND_SECONDS;
  const round = Math.floor(time / SECOND_SECONDS);
  g.save();
  g.drawImage(landPicture(), 0, 0, VIEW.w, VIEW.h);
  g.translate(-VIEW.x, -VIEW.y);
  memory.hits ??= new Map();
  const strike = (name, target) => { const key = `${round} ${name}`; if (memory.hits.has(key)) return; memory.hits.set(key, true); if (limiter.allow(now, calm.on)) memory[target] = now; };
  const list = [];
  const ram = along(RAM, t);
  const after = [];
  SECOND.forEach((unit, i) => {
    const { id, tribe, falls = 99 } = unit;
    const s = riderOf(id)?.seconds;
    const seconds = secondsOf(id, 'attack');
    const marching = t < unit.meets;
    const at = lerp(unit.from, unit.at, clamp(t / unit.meets));
    // The ram pushes the enemy out of its way, and friends make room.
    const near = smooth(1 - span(Math.abs((tribe === 1 ? 1 - at : at) - ram), 0.05, 0.11)) * (marching ? 0 : 1);
    const { x, y } = point(tribe, at, unit.across + (unit.across < 2 ? 1 : -1) * near * -30);
    let [move, k] = marching ? ['walk', ((at - unit.from) * 1020) / walkOf(id)] : ['attack', (t - unit.meets + i * 0.37) / seconds];
    const arrives = s?.arrive ?? s?.settle;
    if (!marching && arrives && t < unit.meets + arrives) [move, k] = [s.arrive ? 'arrive' : 'settle', (t - unit.meets) / arrives];
    // Until the enemy is there, hounds run around and bark.
    else if (id === 'hound' && t < MEET - 0.5) [move, k] = ['idle', t / 2 + i * 0.3];
    let alpha = 1;
    if (t >= falls) { const long = s?.fall ?? 0.5; if (t > falls + long) return; if (s) [move, k] = ['fall', Math.min(0.9999, (t - falls) / long)]; else alpha = 1 - (t - falls) / long; }
    const spot = { id, tribe, move, t: (k % 1 + 1) % 1, x, y, wide: ringOf(id), alpha, key: `s${i}`, up: 0 };
    list.push(spot);
    if (id === 'healer' && move === 'attack') {
      const friends = SECOND.filter((one) => one.tribe === tribe && one.id === 'stone-bearer');
      const friend = friends[Math.floor(k) % friends.length];
      const to = point(tribe, friend.at, friend.across);
      after.push(() => { stream(g, [x, y], [to.x, to.y], spot.t, t, tribe === 0 ? 1 : -1); });
    }
  });
  {
    const s = riderOf('ram').seconds;
    const last = RAM.at(-1)[0];
    const pushes = t > 5.4 && t < 9.6;
    const hits = (t - last) / s.attack;
    const [move, k] = t >= last ? ['attack', hits % 1] : pushes ? ['push', (t / s.push) % 1] : ['walk', (t / s.walk) % 1];
    if (move === 'attack' && k > STRIKE && k < STRIKE + 0.1) strike(`ram ${Math.floor(hits)}`, 'castle');
    const { x, y } = point(0, ram, 2);
    list.push({ id: 'ram', tribe: 0, move, t: k, x, y, wide: ringOf('ram'), alpha: 1, key: 'ram', up: 0 });
  }
  {
    const rider = riderOf('hawk');
    const s = rider.seconds;
    const lands = HAWK.leaves + s.fly;
    const fights = lands + s.land;
    let [move, k, at, up] = ['idle', (t / 2) % 1, HAWK.from, 0];
    if (t < MEET) { at = lerp(0.1, HAWK.from, t / MEET); [move, k] = ['walk', (at * 1020) / walkOf('hawk') % 1]; } else if (t >= fights) { const n = (t - fights) / s.attack; [move, k, at] = ['attack', n % 1, t > 12.9 ? 0.752 : HAWK.to]; if (t > 16.4) { move = 'idle'; k = (t / 2) % 1; } else if (k > STRIKE && k < STRIKE + 0.2) strike(`hawk ${Math.floor(n)}`, t < 12.4 ? 's14' : 's15'); } else if (t >= lands) [move, k, at] = ['land', (t - lands) / s.land, HAWK.to];
    else if (t >= HAWK.leaves) { k = (t - HAWK.leaves) / s.fly; move = 'fly'; at = lerp(HAWK.from, HAWK.to, rider.along(k)); up = rider.height(k) * SCALE; }
    const { x, y } = point(0, at, t > 12.9 ? 12 : HAWK.across);
    list.push({ id: 'hawk', tribe: 0, move, t: k, x, y, wide: 1.3, alpha: 1, key: 'hawk', up });
  }
  g.globalAlpha = Math.min(1 - span(t, SECOND_SECONDS - 0.7, SECOND_SECONDS), span(t, 0, 0.5));
  for (const one of list) ring(g, one.x, one.y, one.wide, one.tribe, one.move === 'fall' ? 1 - span(one.t, 0.5, 0.9) : one.alpha);
  list.sort((a, b) => (a.up > 30) - (b.up > 30) || a.y - b.y);
  for (const one of list) {
    const flash = now - (memory[one.key] ?? -1e9) < HIT_MS;
    put(g, { ...one, tint: shape ? ['#17131f', 1] : flash ? ['#ffffff', 0.8] : null });
  }
  for (const paint of after) paint();
  g.restore();
}

// ---------- Two champions in their full forms ----------

export const THIRD_SECONDS = 21;
const GOLEM = { from: 0.16, at: 0.418, falls: 12.4 };
const BIRD = { from: 0.08, waits: 0.22, at: 0.685, leaves: 5.2, falls: 17.4 };
/** Your golem leads the front line. The enemy's bird flies over it to your back line. */
const THIRD = [
  { id: 'stone-bearer', tribe: 0, across: -26, at: 0.386, from: 0.16 }, { id: 'ember-dancer', tribe: 0, across: 30, at: 0.392, from: 0.165 },
  { id: 'tide-spear', tribe: 0, across: -2, at: 0.316, from: 0.09 },
  { id: 'wind-slinger', tribe: 0, across: -18, at: 0.256, from: 0.04, falls: 11.2 }, { id: 'healer', tribe: 0, across: 20, at: 0.2, from: 0.0 },
  { id: 'stone-bearer', tribe: 1, across: -16, at: 0.462, from: 0.24, falls: 10.9 }, { id: 'stone-bearer', tribe: 1, across: 20, at: 0.455, from: 0.235 },
  { id: 'tide-spear', tribe: 1, across: -12, at: 0.372, from: 0.15 }, { id: 'ember-dancer', tribe: 1, across: 20, at: 0.38, from: 0.155, falls: 16.3 },
  { id: 'wind-slinger', tribe: 1, across: 2, at: 0.28, from: 0.06 },
];

export function drawThird(g, { time, limiter, now, memory, shape }) {
  const t = time % THIRD_SECONDS;
  const round = Math.floor(time / THIRD_SECONDS);
  g.save();
  g.drawImage(landPicture(), 0, 0, VIEW.w, VIEW.h);
  g.translate(-VIEW.x, -VIEW.y);
  memory.hits ??= new Map();
  const strike = (name, target) => { const key = `${round} ${name}`; if (memory.hits.has(key)) return; memory.hits.set(key, true); if (limiter.allow(now, calm.on)) memory[target] = now; };
  const list = [];
  g.globalAlpha = Math.min(1 - span(t, THIRD_SECONDS - 0.7, THIRD_SECONDS), span(t, 0, 0.5));
  THIRD.forEach((unit, i) => {
    const { id, tribe, falls = 99 } = unit;
    const marching = t < MEET;
    const at = lerp(unit.from, unit.at, clamp(t / MEET));
    const { x, y } = point(tribe, at, unit.across);
    let [move, k] = marching ? ['walk', ((at - unit.from) * 1020) / walkOf(id)] : ['attack', (t - MEET + i * 0.37) / secondsOf(id, 'attack')];
    const s = riderOf(id)?.seconds;
    if (!marching && s?.settle && t < MEET + s.settle) [move, k] = ['settle', (t - MEET) / s.settle];
    if (t > falls + 0.5) return;
    list.push({ id, tribe, move, t: (k % 1 + 1) % 1, x, y, wide: ringOf(id), alpha: 1 - span(t, falls, falls + 0.5), key: `t${i}` });
  });
  {
    const { seconds: s, stride } = riderOf('golem3');
    const at = lerp(GOLEM.from, GOLEM.at, clamp(t / 4.4));
    const { x, y } = point(0, at, 2);
    // Its steps burn for a while.
    for (let i = 0; i < 9; i++) { const when = 0.4 + i * 0.46; const age = t - when; if (age < 0 || age > 3.2) continue; const spot = point(0, lerp(GOLEM.from, GOLEM.at, when / 4.4) - 0.02, i % 2 ? 12 : -6); g.save(); g.translate(spot.x, spot.y); g.scale(SCALE, SCALE); burning(new Brush(g), 0, Math.min(1, age / 0.2) * (1 - span(age, 1.6, 3.2)) * 0.9, t, i); g.restore(); }
    const n = (t - 4.4) / s.attack;
    if (t < 4.4) list.push({ id: 'golem3', tribe: 0, move: 'walk', t: (((at - GOLEM.from) * 1020) / (stride * SCALE)) % 1, x, y, wide: 2.4, alpha: 1, key: 'golem' });
    else if (t < GOLEM.falls) { list.push({ id: 'golem3', tribe: 0, move: 'attack', t: n % 1, x, y, wide: 2.4, alpha: 1, key: 'golem' }); if (n % 1 > STRIKE && n % 1 < STRIKE + 0.15) strike(`golem ${Math.floor(n)}`, Math.floor(n) % 2 ? 't6' : 't5'); } else if (t < GOLEM.falls + s.fall) list.push({ id: 'golem3', tribe: 0, move: 'fall', t: (t - GOLEM.falls) / s.fall, x, y, wide: 2.4, alpha: 1, key: 'golem' });
    else PIECES.forEach((dx, i) => { const since = t - GOLEM.falls - s.fall; const to = [26, 48, 66][i]; const from = dx * SCALE; const way = (to - from) / 50; const across = [16, -12, 4][i]; const spot = point(0, GOLEM.at + lerp(from, to, clamp(since / way)) / 1020, 2 + across * clamp(since / 0.6)); list.push({ id: `small${i}`, tribe: 0, move: since < way ? 'walk' : 'attack', t: since < way ? (since / 0.7) % 1 : (since - way + i * 0.3) % 1, x: spot.x, y: spot.y, wide: 1, alpha: 1, key: `small${i}` }); });
  }
  {
    const { seconds: s } = riderOf('bird3');
    const arrives = BIRD.leaves + 2.6;
    const at = t < BIRD.leaves ? lerp(BIRD.from, BIRD.waits, smooth(clamp(t / 4))) : lerp(BIRD.waits, BIRD.at, smooth(span(t, BIRD.leaves, arrives)));
    const { x, y } = point(1, at, 0);
    const n = (t - arrives) / s.attack;
    const last = BIRD.falls;
    let [move, k] = [t < 4 || t >= BIRD.leaves ? 'walk' : 'idle', t < 4 || t >= BIRD.leaves ? (t / s.walk) % 1 : ((t - 4) / 2) % 1];
    if (t >= arrives) [move, k] = ['attack', n % 1];
    if (t >= last) [move, k] = ['fall', Math.min(0.9999, (t - last) / s.fall)];
    if (move === 'attack' && k > STRIKE && k < STRIKE + 0.15) strike(`bird ${Math.floor(n)}`, t < 11.2 ? 't3' : 't4');
    if (t < last + s.fall) { list.push({ id: 'bird3', tribe: 1, move, t: k, x, y, wide: 2, alpha: 1, key: 'bird', aloft: true }); g.fillStyle = 'rgba(20, 16, 32, 0.28)'; g.beginPath(); g.ellipse(x, y, 70, 14, 0, 0, 7); g.fill(); }
  }
  for (const one of list) ring(g, one.x, one.y, one.wide, one.tribe, one.move === 'fall' ? 1 - span(one.t, 0.4, 0.8) : one.alpha);
  list.sort((a, b) => (a.aloft === true) - (b.aloft === true) || a.y - b.y);
  for (const one of list) { const flash = now - (memory[one.key] ?? -1e9) < HIT_MS; put(g, { ...one, tint: shape ? ['#17131f', 1] : flash ? ['#ffffff', 0.8] : null }); }
  g.restore();
}
