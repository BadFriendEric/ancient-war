// What the champion forms do, each in a small scene of its own.
import { Brush } from '../../../src/render/drawings/fine/brush.ts';
import { burning, PIECES } from './golem.js';
import { burst, lightning, spear } from './thunderbird.js';
import { riderOf, SCALE, secondsOf } from './figures.js';
import { calm, lerp, span } from './parts.js';
import { STRIKE } from './riders.js';

const repeat = (t, seconds) => ((t / seconds) % 1 + 1) % 1;
/** Movements that don't simply go round and round. */
const ENDS = new Set(['rise', 'fly', 'fall', 'guard']);

/**
 * Goes through `steps`, each [movement, how often, from, to] in game pixels. `only` repeats one of them. Returns nothing
 * once it is over. `began` is when the movement began.
 */
function play(id, steps, time, only) {
  const s = riderOf(id).seconds;
  if (only !== null) {
    const [move, n, from, to] = steps.find(([name]) => name === only);
    const long = s[move] * n + (ENDS.has(move) ? 0.8 : 0);
    const t = time % long;
    const k = Math.min(n - 0.0001, t / s[move]);
    return { move, t: k % 1, x: lerp(from, to, k / n), rounds: k, began: 0, now: t };
  }
  let began = 0;
  for (const [move, n, from, to] of steps) {
    const long = s[move] * n;
    if (time < began + long) { const k = (time - began) / s[move]; return { move, t: k % 1, x: lerp(from, to, k / n), rounds: k, began, now: time }; }
    began += long;
  }
  return null;
}
const lengthOf = (id, steps) => steps.reduce((sum, [move, n]) => sum + riderOf(id).seconds[move] * n, 0);
/** How many rounds of its walk it needs for this way, so that its feet don't slide. */
const rounds = (id, way) => way / (riderOf(id).stride * SCALE);
const beginsOf = (id, steps, name) => lengthOf(id, steps.slice(0, steps.findIndex(([move]) => move === name)));

/** Paints on the ground at x in game pixels, at the size of a drawing. */
const grounded = (g, x, y, draw) => { g.save(); g.translate(x, y); g.scale(SCALE, SCALE); draw(new Brush(g)); g.restore(); };
/** Someone who burns. */
const aflame = (paint, x, y, high, time, seed) => { if (high > 0) paint((g, place, ground) => { grounded(g, place(x), ground + y, (brush) => { for (const [dx, dy, size] of [[-26, -30, 0.7], [22, -64, 0.8], [4, -8, 1]]) brush.fire(dx, dy, 50 * size * high, 92 * size * high, time + seed + dx, -10, { sparks: calm.on ? 0 : 2, light: 0.3 }); }); }); };
/** How strongly someone burns, from the last blow until it goes out. */
const heat = (now, seconds, from, to = Infinity) => { const since = Math.min(now, to) - from - STRIKE * seconds; if (since < 0) return 0; const late = Math.max(0, now - to); return Math.min(1, since / 0.25) * (1 - Math.min(1, late / 1.4)); };

const G1 = [['walk', rounds('golem1', 250), 60, 310], ['attack', 4, 310, 310], ['fall', 1, 310, 310]];
const G2 = [['walk', rounds('golem2', 250), 60, 310], ['guard', 2, 310, 310], ['attack', 3, 310, 310], ['fall', 1, 310, 310]];
const G3 = [['rise', 1, 170, 170], ['walk', rounds('golem3', 290), 170, 460], ['attack', 2, 460, 460], ['fall', 1, 460, 460]];
const B1 = [['walk', rounds('bird1', 160), 20, 180], ['attack', 4, 180, 180], ['fall', 1, 180, 180]];
const B2 = [['walk', rounds('bird2', 150), 50, 200], ['fly', 1, 200, 550], ['land', 1, 550, 550], ['attack', 3, 550, 550], ['fall', 1, 550, 550]];
const B3 = [['rise', 1, 150, 150], ['walk', rounds('bird3', 380), 150, 530], ['attack', 3, 530, 530], ['fall', 1, 530, 530]];
const [LEFT, RIGHT] = [0, 1];
const fighter = (id, side, x, y, t, more = {}) => ({ id, side, x, y, move: 'attack', t: repeat(t, secondsOf(id, 'attack')), ...more });

export const FORM_SCENES = {
  golem1: {
    seconds: lengthOf('golem1', G1) + 0.9, wide: 560,
    cast(t, only, hit, paint) {
      const now = play('golem1', G1, t, only);
      const begun = only === 'attack' ? 0 : beginsOf('golem1', G1, 'attack');
      if (now?.move === 'attack') hit(now.t, 'g1', 'a');
      const end = begun + 4 * riderOf('golem1').seconds.attack;
      const burns = only === 'attack' ? heat(t, 1.1, 0) : only === null ? heat(t, 1.1, begun, end) : 0;
      aflame(paint, 394, 0, burns, t, 1);
      const list = [fighter('stone-bearer', RIGHT, 394, 0, t, { key: 'a', health: only === null || only === 'attack' ? Math.max(0.12, 1 - burns * 0.1 - Math.min(0.7, Math.max(0, t - begun) * 0.14)) : undefined }), fighter('tide-spear', RIGHT, 462, 12, t)];
      if (now) list.push({ id: 'golem1', side: LEFT, y: 4, mine: true, ...now });
      return list;
    },
  },
  golem2: {
    seconds: lengthOf('golem2', G2) + 0.9, wide: 560,
    cast(t, only, hit, paint) {
      const now = play('golem2', G2, t, only);
      if (now?.move === 'attack') { hit(now.t, 'g2', 'a'); const k = now.t; for (const [x, y, seed] of [[400, -6, 1], [418, 15, 4]]) aflame(paint, x, y, 0.8 * (now.rounds > 1 ? 1 : span(k, STRIKE, 0.6)), t, seed); }
      // While it holds its arms up, all of them hit it.
      const guards = now?.move === 'guard';
      const list = [fighter('stone-bearer', RIGHT, 400, -6, t, { key: 'a', ...(guards ? { t: now.t } : {}) }), fighter('ember-dancer', RIGHT, 418, 15, t, guards ? { t: now.t } : {}), fighter('tide-spear', RIGHT, 480, 0, t, guards ? { t: now.t } : {})];
      if (now) list.push({ id: 'golem2', side: LEFT, y: 4, mine: true, ...now });
      return list;
    },
  },
  golem3: {
    seconds: lengthOf('golem3', G3) + 4.6, wide: 860, tall: 272,
    cast(t, only, hit, paint, under) {
      const now = play('golem3', G3, t, only);
      const list = [];
      if (now?.move === 'attack') hit(now.t, 'g3', 'a');
      if (now?.move === 'rise' && now.t > 0.62 && now.t < 0.68) hit(STRIKE, 'up', 'nobody');
      // Wherever it has put its feet, the ground burns for a while.
      const walks = only === 'walk' ? 0 : beginsOf('golem3', G3, 'walk');
      if (only === null || only === 'walk') {
        const s = riderOf('golem3').seconds.walk;
        const since = (now && only === 'walk' ? now.now : t) - walks;
        const all = G3[1][1] * s;
        for (let i = 0; i < 11; i++) { const at = (i / 11) * all + 0.35; const age = since - at; if (age < 0 || age > 3.4) continue; const x = 150 + 290 * (at / all); under((g, place, ground) => { grounded(g, place(x), ground + (i % 2 ? 12 : -5), (brush) => { burning(brush, 0, Math.min(1, age / 0.2) * (1 - span(age, 1.8, 3.4)) * 0.9, t, i); }); }); }
      }
      const falls = beginsOf('golem3', G3, 'fall') + riderOf('golem3').seconds.fall;
      if (only === null && t >= falls) {
        // Three small golems fight on.
        const since = t - falls;
        PIECES.forEach((dx, i) => {
          const from = 460 + dx * SCALE;
          const to = [500, 522, 548][i];
          const way = (to - from) / (88 * SCALE / 0.7);
          const walking = since < way;
          const last = since > 3.9 ? since - 3.9 : 0;
          list.push({ id: `small${i}`, side: LEFT, x: lerp(from, to, Math.min(1, since / way)), y: [14, -12, 6][i], move: last ? 'idle' : walking ? 'walk' : 'attack', t: last ? repeat(t, 2) : walking ? repeat(since, 0.7) : repeat(since - way + i * 0.3, 1) });
        });
      }
      const fights = now?.move === 'attack' || t > falls;
      for (const [id, x, y, key] of [['stone-bearer', 592, -12, 'a'], ['stone-bearer', 606, 16], ['tide-spear', 690, 0], ['wind-slinger', 760, 10]]) list.push(fighter(id, RIGHT, x, y, t + x, { key, move: fights || only === null ? 'attack' : 'idle' }));
      if (now) list.push({ id: 'golem3', side: LEFT, y: 3, mine: true, ...now });
      return list;
    },
  },
  bird1: {
    seconds: lengthOf('bird1', B1) + 0.9, wide: 640,
    cast(t, only, hit, paint) {
      const now = play('bird1', B1, t, only);
      const target = { x: 462, y: -4 };
      if (now?.move === 'attack') {
        // The spear leaves its hand, and is there almost at once.
        const k = span(now.t, STRIKE - 0.02, 0.56);
        const [from, to] = [[now.x + 76, -66], [target.x - 8, target.y - 46]];
        if (now.t >= 0.56) hit(now.t - 0.1, 'b1', 'a');
        if (k > 0 && k < 1) paint((g, place, ground) => { const at = [lerp(from[0], to[0], k), lerp(from[1], to[1], k) - Math.sin(k * Math.PI) * 26]; grounded(g, place(at[0]), ground + at[1], (brush) => { lightning(brush, [(from[0] - at[0]) / SCALE * 0.6, (from[1] - at[1]) / SCALE * 0.6], [-60, 0], 8, 2); spear(brush, [0, 0], lerp(-0.25, 0.3, k), 172, t); }); });
        const h = span(now.t, 0.56, 0.84);
        if (h > 0 && h < 1) paint((g, place, ground) => { grounded(g, place(to[0]), ground + to[1], (brush) => { burst(brush, h, [0, 0], 1.3); }); });
      }
      const list = [fighter('stone-bearer', LEFT, 300, -10, t), fighter('ember-dancer', LEFT, 314, 14, t), fighter('stone-bearer', RIGHT, 384, 8, t + 0.6), fighter('tide-spear', RIGHT, target.x, target.y, t, { key: 'a' }), fighter('wind-slinger', RIGHT, 560, 8, t)];
      if (now) list.push({ id: 'bird1', side: LEFT, y: 4, mine: true, ...now });
      return list;
    },
  },
  bird2: {
    seconds: lengthOf('bird2', B2) + 0.9, wide: 720, tall: 318,
    cast(t, only, hit) {
      const now = play('bird2', B2, t, only);
      if (now?.move === 'attack') hit(now.t, 'b2', 'a');
      const list = [fighter('stone-bearer', RIGHT, 320, -10, t), fighter('stone-bearer', RIGHT, 340, 14, t + 0.7), fighter('tide-spear', RIGHT, 440, 2, t), { id: 'wind-slinger', side: RIGHT, x: 652, y: 0, key: 'a', move: 'attack', t: repeat(t, 1.1) }];
      if (now) { const rider = riderOf('bird2'); const flies = now.move === 'fly'; list.push({ id: 'bird2', side: LEFT, y: 4, mine: true, ...now, x: flies ? lerp(200, 550, rider.along(now.t)) : now.x, up: flies ? rider.height(now.t) * SCALE : 0 }); }
      return list;
    },
  },
  bird3: {
    seconds: lengthOf('bird3', B3) + 0.9, wide: 860, tall: 322,
    cast(t, only, hit) {
      const now = play('bird3', B3, t, only);
      if (now?.move === 'attack') { hit(now.t, 'b3', 'a'); hit(now.t, 'b3b', 'nobody'); }
      if (now?.move === 'rise' && now.t > 0.5 && now.t < 0.56) hit(STRIKE, 'up', 'nobody');
      const list = [fighter('stone-bearer', LEFT, 270, -10, t), fighter('ember-dancer', LEFT, 284, 15, t), fighter('stone-bearer', RIGHT, 348, 0, t + 0.6), fighter('tide-spear', RIGHT, 440, 8, t), fighter('wind-slinger', RIGHT, 598, -12, t, { key: 'a' }), fighter('wind-slinger', RIGHT, 650, 14, t + 0.5), fighter('tide-spear', RIGHT, 730, -4, t)];
      if (now) list.push({ id: 'bird3', side: LEFT, y: 6, mine: true, shadow: true, ...now });
      return list;
    },
  },
};
