// A large stage for one creature: it walks in, flies over two Stone Bearers, lands, fights and falls.
import { disc } from '../../../src/render/drawings/fine/brush.ts';
import { put, putLarge, ring, riderOf, SCALE } from './figures.js';
import { calm, clamp, lerp, span } from './parts.js';
import { STRIKE } from './riders.js';

/** How much larger than on the road. */
const LARGE = 1.5;
const FRONT = [300, 356];
const TARGET = 640;
const [FROM, LEAVE, LAND] = [40, 196, 554];
/** What happens in the whole story, in order. */
function storyOf(rider) {
  const walk = (LEAVE - FROM) / (rider.stride * SCALE);
  return [['walk', walk], ['fly', 1], ['land', 1], ['attack', 3], ['fall', 1], ['gone', 1]];
}
const secondsOf = (rider, move) => (move === 'gone' ? 0.9 : rider.seconds[move]);

/** What to show `time` seconds after the start. `only` repeats one movement. */
export function momentOf(rider, time, only) {
  if (only !== null) {
    const pause = only === 'fall' || only === 'fly' || only === 'land' ? 0.5 : 0;
    const one = secondsOf(rider, only);
    const rounds = only === 'walk' ? (LEAVE - FROM + 160) / (rider.stride * SCALE) : 1;
    const t = time % (one * rounds + pause);
    const k = Math.min(rounds - 0.0001, t / one);
    return { move: only, t: k % 1, rounds: k, round: Math.floor(time / (one * rounds + pause)) };
  }
  const story = storyOf(rider);
  const all = story.reduce((sum, [move, n]) => sum + secondsOf(rider, move) * n, 0);
  let t = time % all;
  for (const [move, n] of story) {
    const long = secondsOf(rider, move) * n;
    if (t < long) { const k = t / secondsOf(rider, move); return { move, t: k % 1, rounds: k, round: Math.floor(time / all) * 9 + Math.floor(k) }; }
    t -= long;
  }
  return { move: 'gone', t: 0, rounds: 0, round: 0 };
}

const HIT_MS = 90;

export function drawStage(g, w, h, { id, tribe, time, only, shape, limiter, now, memory }) {
  const rider = riderOf(id);
  const { move, t, rounds, round } = momentOf(rider, time, only);
  const enemy = 1 - tribe;
  // Seen from the other side, everything is flipped.
  const k = Math.min(LARGE, h / 332);
  const wide = w / k;
  const ground = h / k - 34;
  const x = move === 'walk' ? FROM + rounds * rider.stride * SCALE : move === 'fly' ? lerp(LEAVE, LAND, rider.along(t)) : LAND;
  const up = move === 'fly' ? rider.height(t) * SCALE : 0;
  const all = TARGET + 70;
  const camera = wide >= all ? (all - wide) / 2 : clamp(x - wide * 0.42, 0, all - wide);
  const place = (v) => (tribe === 0 ? v - camera : wide - (v - camera));
  const face = tribe === 0 ? 1 : -1;
  g.save();
  g.scale(k, k);
  g.fillStyle = shape ? '#b9b2a4' : '#82b057';
  g.fillRect(0, 0, wide, h / k);
  g.fillStyle = shape ? '#a59d8e' : '#8a6640';
  g.fillRect(0, ground - 31, wide, 58);
  g.fillStyle = shape ? '#cfc8ba' : '#e0bf88';
  g.fillRect(0, ground - 29, wide, 53);
  const dark = shape ? ['#17131f', 1] : null;
  const bob = (i) => ((time / 2 + i * 0.37) % 1);
  const hitNow = move === 'attack' && t >= STRIKE && t < STRIKE + 0.2;
  const key = `${round}`;
  if (hitNow && memory.hit !== key) { memory.hit = key; if (limiter.allow(now, calm.on)) memory.flash = now; }
  const flash = now - (memory.flash ?? -1e9) < HIT_MS;
  for (const fx of FRONT) ring(g, place(fx), ground + (fx === FRONT[0] ? -6 : 8), 1.5, enemy);
  ring(g, place(TARGET), ground, 1, enemy);
  if (move !== 'gone') {
    // Its shadow and its ring stay on the ground, so you always see where it is and whose it is.
    if (up > 0) { g.fillStyle = 'rgba(20, 16, 32, 0.3)'; const r = 34 - clamp(up / 120) * 12; g.fill(disc(place(x), ground, r, r * 0.36)); }
    ring(g, place(x), ground, 1.3, tribe, move === 'fall' ? 1 - span(t, 0.5, 0.9) : 1);
  }
  const jolt = move === 'attack' && !calm.on ? 9 * span(t, STRIKE, STRIKE + 0.05) * (1 - span(t, STRIKE + 0.05, 0.75)) : 0;
  FRONT.forEach((fx, i) => { put(g, { id: 'stone-bearer', move: 'idle', t: bob(i), tribe: enemy, x: place(fx), y: ground + (i ? 8 : -6), face: -face, tint: dark }); });
  put(g, { id: 'wind-slinger', move: 'idle', t: bob(2), tribe: enemy, x: place(TARGET + jolt), y: ground, face: -face, tint: dark ?? (flash ? ['#ffffff', 0.8] : null) });
  if (move !== 'gone') (shape ? put : putLarge)(g, { id, move, t, tribe, x: place(x), y: ground, up, face, tint: dark });
  g.restore();
}
