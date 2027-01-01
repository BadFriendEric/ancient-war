// What Ash Hounds, the Spirit Healer and the Moss Ram do, each in a small scene of its own.
import { Brush } from '../../../src/render/drawings/fine/brush.ts';
import { drawFineStronghold } from '../../../src/render/drawings/fine/places.ts';
import { put, putLarge, ring, ringOf, riderOf, SCALE, secondsOf } from './figures.js';
import { FORM_SCENES } from './formscenes.js';
import { healing } from './others.js';
import { calm, clamp, lerp, smooth, span } from './parts.js';
import { STRIKE } from './riders.js';

const HIT_MS = 90;
const repeat = (t, seconds) => ((t / seconds) % 1 + 1) % 1;
/** How far someone has walked after a time, in game pixels. */
const speed = (id) => (riderOf(id).stride * SCALE) / riderOf(id).seconds.walk;

/** Green where health is left, as in the game. */
export function health(g, x, y, share, wide = 46) {
  g.fillStyle = '#17131f';
  g.fillRect(x - wide / 2 - 2, y - 2, wide + 4, 10);
  g.fillStyle = share > 0.5 ? '#7ed957' : share > 0.25 ? '#ffc13d' : '#ff6a4a';
  g.fillRect(x - wide / 2, y, wide * share, 6);
}

/** Each makes a list of who is where. `hit` marks a blow that may flash white. */
const SCENES = {
  hound: {
    seconds: 9.6, wide: 640,
    cast(t, only, hit) {
      const list = [];
      const s = riderOf('hound').seconds;
      // Someone of today's units walks along, to compare their speed.
      if (only === null) list.push({ id: 'ember-dancer', side: 0, x: Math.min(20 + t * 78, 300), y: 15, ...(t < 3.6 ? { move: 'walk', t: repeat(t, 0.8) } : { move: 'idle', t: repeat(t, 2) }) });
      [[372, -13, 0], [414, 13, 0.16], [338, 7, 0.32]].forEach(([stand, y, late], i) => {
        let now = { move: 'walk', t: repeat(t + i * 0.19, s.walk), x: 0 };
        const way = s.walk * 3.2;
        if (only === 'walk') now.x = ((t * speed('hound') * 0.9 + 250 - late * 560) % 1000) - 120;
        else if (only !== null) {
          const long = s[only] + (only === 'attack' ? 0 : 0.7);
          const k = Math.min(0.9999, Math.max(0, ((t + 9 - late * 1.9) % long) / s[only]));
          now = { move: only, t: k, x: only === 'arrive' ? stand - 60 * (1 - smooth(k * 1.5)) : stand };
        } else {
          const at = t - late;
          const falls = [7.4, 99, 6.1][i];
          const fights = way + s.arrive;
          if (at < way) now.x = lerp(stand - 60 - way * speed('hound') * 1.15, stand - 60, at / way);
          else if (at < fights) now = { move: 'arrive', t: (at - way) / s.arrive, x: lerp(stand - 60, stand, smooth(((at - way) / s.arrive) * 1.6)) };
          else if (at < falls) now = { move: 'attack', t: repeat(at - fights, s.attack), x: stand };
          else if (at < falls + s.fall) now = { move: 'fall', t: (at - falls) / s.fall, x: stand };
          else return;
        }
        if (now.move === 'attack' && i !== 2) hit(now.t, `h${i}`, i === 0 ? 'a' : 'b');
        list.push({ id: 'hound', side: 0, y, mine: true, ...now });
      });
      list.push({ id: 'stone-bearer', side: 1, x: 462, y: -8, key: 'a', move: 'attack', t: repeat(t, 1.8) });
      list.push({ id: 'stone-bearer', side: 1, x: 508, y: 12, key: 'b', move: 'attack', t: repeat(t + 0.8, 1.8) });
      return list;
    },
  },
  healer: {
    seconds: 12.8, wide: 640,
    cast(t, only, hit, paint) {
      const s = riderOf('healer').seconds;
      const way = 3.4;
      const begins = way + s.settle;
      let now = { move: 'walk', t: repeat(t, s.walk), x: lerp(170 - way * speed('healer'), 170, clamp(t / way)) };
      let rounds = 0;
      if (only === 'walk') now.x = (t * speed('healer') * 1.6) % 360 + 20;
      else if (only !== null) { const long = s[only] + (only === 'attack' ? 0 : 0.7); now = { move: only, t: Math.min(0.9999, (t % long) / s[only]), x: 170 }; rounds = t / s.attack; } else if (t >= begins + 3 * s.attack + s.fall) now = null;
      else if (t >= begins + 3 * s.attack) now = { move: 'fall', t: (t - begins - 3 * s.attack) / s.fall, x: 170 };
      else if (t >= begins) { rounds = (t - begins) / s.attack; now = { move: 'attack', t: rounds % 1, x: 170 }; } else if (t >= way) now = { move: 'settle', t: (t - way) / s.settle, x: 170 };
      // It looks for whoever is hurt the most.
      const friends = [{ id: 'stone-bearer', x: 388, y: -8, key: 'a' }, { id: 'ember-dancer', x: 372, y: 15, key: 'b' }];
      const given = (i, r) => { let sum = 0; for (let n = 0; n <= Math.floor(r); n++) if (n % 2 === i) sum += smooth(span(r - n, 0.5, 0.9)); return sum; };
      const healed = (i) => (only === null || only === 'attack' ? given(i, only === null && t >= begins + 3 * s.attack ? 2.99 : rounds % 4) : 0);
      const wound = only === null ? t * 0.045 : (rounds % 4) * 0.12;
      const list = friends.map((one, i) => ({ ...one, side: 0, move: 'attack', t: repeat(t + i * 0.4, secondsOf(one.id, 'attack')), health: clamp((i ? 0.66 : 0.58) - wound + healed(i) * 0.3, 0.06, 1) }));
      list.push({ id: 'wind-slinger', side: 0, x: 106, y: -14, move: 'attack', t: repeat(t, 1.1) });
      list.push({ id: 'stone-bearer', side: 1, x: 478, y: -6, move: 'attack', t: repeat(t + 0.5, 1.8) }, { id: 'tide-spear', side: 1, x: 560, y: 10, move: 'attack', t: repeat(t, 2) });
      if (now) list.push({ id: 'healer', side: 0, y: 6, mine: true, ...now });
      if (now?.move === 'attack') { const f = friends[Math.floor(rounds) % 2]; paint((g, place, ground) => { stream(g, [place(now.x), ground + 6], [place(f.x), ground + f.y], now.t, t); }); }
      return list;
    },
  },
  ram: {
    seconds: 16.4, wide: 1080, castle: 960, low: 64,
    cast(t, only, hit) {
      const s = riderOf('ram').seconds;
      const pace = speed('ram');
      const [line, wall] = [330, 786];
      let now;
      const march = 2.7;
      const push = march + 3.4;
      const far = push + (wall - 560) / (pace * 1.35);
      if (only === 'walk') now = { move: 'walk', t: repeat(t, s.walk), x: 60 + ((t * pace) % 200) };
      else if (only === 'push') { const k = (t % 4) / 4; now = { move: 'push', t: repeat(t, s.push), x: lerp(190, 560, k) }; } else if (only !== null) { const long = s[only] + (only === 'attack' ? 0 : 0.8); now = { move: only, t: Math.min(0.9999, (t % long) / s[only]), x: wall }; } else if (t < march) now = { move: 'walk', t: repeat(t, s.walk), x: lerp(190 - pace * march, 190, t / march) };
      else if (t < push) now = { move: 'push', t: repeat(t, s.push), x: lerp(190, 560, (t - march) / (push - march)) };
      else if (t < far) now = { move: 'walk', t: repeat(t, s.walk), x: lerp(560, wall, (t - push) / (far - push)) };
      else if (t < far + 2 * s.attack) now = { move: 'attack', t: repeat(t - far, s.attack), x: wall };
      else if (t < far + 2 * s.attack + s.fall) now = { move: 'fall', t: (t - far - 2 * s.attack) / s.fall, x: wall };
      else now = null;
      if (now?.move === 'attack') hit(now.t, 'r', 'castle');
      const list = [];
      // They step aside when it comes, hit it, and close their line again behind it.
      [['stone-bearer', line, -15], ['stone-bearer', line + 22, 17], ['tide-spear', line + 130, -14], ['ember-dancer', line + 142, 16]].forEach(([id, x, y], i) => {
        const near = now && (only === null || only === 'push') ? 1 - span(Math.abs(now.x + 20 - x), 90, 165) : 0;
        const aside = smooth(near) * (y < 0 ? -40 : 36);
        list.push({ id, side: 1, x: x + smooth(near) * 16, y: y + aside, lean: calm.on ? 0 : smooth(near) * 0.16, back: now !== null && now.x > x + 20, move: near > 0.2 || only === null ? 'attack' : 'idle', t: repeat(t + i * 0.37, secondsOf(id, 'attack')) });
      });
      if (now) list.push({ id: 'ram', side: 0, y: 3, mine: true, ...now });
      return list;
    },
  },
};

/** From the drop in its hand to a friend. Both are feet, in game pixels. */
export function stream(g, from, to, t, time, face = 1) {
  const k = span(t, STRIKE - 0.04, 1);
  if (k <= 0) return;
  g.save();
  g.translate(from[0], from[1]);
  g.scale(SCALE * face, SCALE);
  healing(new Brush(g), riderOf('healer').pour, [((to[0] - from[0]) / SCALE) * face, (to[1] - from[1]) / SCALE - 78], k, time);
  g.restore();
}

export function drawScene(g, w, h, { id, tribe, time, only, shape, limiter, now, memory }) {
  const one = SCENES[id] ?? FORM_SCENES[id];
  const t = only === null ? time % one.seconds : time;
  const k = Math.min(1.9, h / (one.tall ?? 255));
  const wide = w / k;
  const ground = h / k - (one.low ?? 42);
  const after = [];
  const below = [];
  const hit = (phase, name, target) => {
    if (phase < STRIKE || phase > STRIKE + 0.15) return;
    const key = `${name} ${Math.floor(time / riderOf(id).seconds.attack)}`;
    memory.hits ??= {};
    if (memory.hits[name] === key) return;
    memory.hits[name] = key;
    if (limiter.allow(now, calm.on)) memory[target] = now;
  };
  const list = one.cast(t, only, hit, (paint) => after.push(paint), (paint) => below.push(paint));
  const mine = list.find((unit) => unit.mine);
  if (mine) memory.seen = FORM_SCENES[id] ? mine.x + 70 : only === 'walk' && id !== 'healer' ? 330 : mine.x;
  const camera = wide >= one.wide ? (one.wide - wide) / 2 : clamp((memory.seen ?? 200) - wide * 0.42, 0, one.wide - wide);
  const place = (v) => (tribe === 0 ? v - camera : wide - (v - camera));
  const face = tribe === 0 ? 1 : -1;
  g.save();
  g.scale(k, k);
  g.fillStyle = shape ? '#b9b2a4' : '#82b057';
  g.fillRect(0, 0, wide, h / k);
  g.fillStyle = shape ? '#a59d8e' : '#8a6640';
  g.fillRect(0, ground - 40, wide, 78);
  g.fillStyle = shape ? '#cfc8ba' : '#e0bf88';
  g.fillRect(0, ground - 38, wide, 73);
  if (one.castle) {
    const shake = calm.on || now - (memory.castle ?? -1e9) > 260 ? 0 : Math.sin((now - memory.castle) / 16) * 2.4;
    g.save();
    g.translate(place(one.castle) + shake, ground + 4);
    // The game draws the enemy's castle 0.4 as large as its drawing.
    g.scale(0.4, 0.4);
    drawFineStronghold(g, 1 - tribe, t % 2);
    g.restore();
  }
  const both = (paints) => { if (tribe === 0) for (const paint of paints) paint(g, place, ground); else for (const paint of paints) { g.save(); g.translate(wide, 0); g.scale(-1, 1); paint(g, (v) => v - camera, ground); g.restore(); } };
  both(below);
  list.sort((a, b) => a.y - b.y);
  for (const unit of list) if (unit.up > 0 || unit.shadow) { g.fillStyle = 'rgba(20, 16, 32, 0.28)'; g.beginPath(); g.ellipse(place(unit.x), ground + unit.y, unit.shadow ? 74 : 34, unit.shadow ? 15 : 11, 0, 0, 7); g.fill(); }
  for (const unit of list) ring(g, place(unit.x), ground + unit.y, ringOf(unit.id), unit.side === 0 ? tribe : 1 - tribe, unit.move === 'fall' ? 1 - span(unit.t, 0.5, 0.9) : 1);
  for (const unit of list) {
    const flash = unit.key && now - (memory[unit.key] ?? -1e9) < HIT_MS && id !== 'healer';
    const way = (unit.side === 0 ? 1 : -1) * (unit.back ? -1 : 1) * face;
    const side = unit.side === 0 ? tribe : 1 - tribe;
    g.save();
    g.translate(place(unit.x), ground + unit.y - (unit.up ?? 0));
    g.rotate((unit.lean ?? 0) * face);
    (shape || !unit.mine ? put : putLarge)(g, { id: unit.id, move: unit.move, t: unit.t, tribe: side, x: 0, y: 0, face: way, tint: shape ? ['#17131f', 1] : flash ? ['#ffffff', 0.8] : null });
    g.restore();
    if (unit.health !== undefined) health(g, place(unit.x) - (unit.y > 0 ? 24 : -18) * face, ground + unit.y - 116, unit.health);
  }
  both(after);
  g.restore();
}
