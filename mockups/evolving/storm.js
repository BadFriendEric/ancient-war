// The Stormcaller: 200 Air and 150 Fire. The beak stays, because it counts as a Ranged unit.
import { at, BONE, bolt, bright, burst, disc, drawFigure, ease, lit, mix, PALETTES, Pen, pic, poly, poseOf, tube, WOOD } from './common.js';

const { fire } = PALETTES;
const CLOUD = '#5b6b86';
export const HIT = 0.42;

/** Raised hands before the strike. `t` is the share of one attack, or null when it rests. */
function body(g, t, time) {
  const rest = poseOf('ranged', 'idle', (time / 2) % 1, time);
  const pull = t === null ? 0 : t < HIT ? ease(t / HIT) : Math.max(0, 1 - (t - HIT) / 0.12);
  const push = t === null || t < HIT ? 0 : Math.max(0, 1 - (t - HIT) / 0.4);
  const go = (a, b, c) => [a[0] + (b[0] - a[0]) * pull + (c[0] - a[0]) * push, a[1] + (b[1] - a[1]) * pull + (c[1] - a[1]) * push];
  // This moment of an attack is the only one without a weapon in the hand.
  const pose = { ...rest, action: 'attack', phase: 0.8, angry: t !== null && t > 0.12 && t < 0.8, near: go(rest.near, [0.15, -0.95], [0.95, -0.1]), far: go(rest.far, [0.5, -0.9], [0.95, 0.1]), lean: rest.lean - pull * 0.14 + push * 0.22 };
  drawFigure(g, 'ranged', pose);
  const arm = 64;
  const hip = [pose.x * 74 * 0.9, -74 * pose.crouch - 5.6];
  const chest = [hip[0] + Math.sin(pose.lean) * 42, hip[1] - Math.cos(pose.lean) * 42];
  return { hand: [chest[0] + pose.near[0] * arm, chest[1] + pose.near[1] * arm], chest, pull, push };
}

function cloud(pen, x, y, k, time, dark = 0) {
  for (const [dx, dy, r] of [[-44, 4, 24], [-18, -12, 30], [16, -14, 32], [44, 2, 25], [0, 8, 30]]) pen.fill(disc((x + dx * k) + Math.sin(time * 1.3 + dx) * 2, y + dy * k, r * k, r * k * 0.8), mix(CLOUD, '#20263a', dark), dy < 0 ? bright : {});
}

const STAFF_TIP = 92;
export const STORM = [
  {
    name: 'A. Storm staff',
    text: 'A forked staff that catches lightning. The bolt leaps from enemy to enemy, up to three.',
    draw(g, t, time) {
      const pen = new Pen(g);
      const { hand, pull, push } = body(g, t, time);
      let tip;
      at(g, hand[0], hand[1], 1, () => {
        pen.fill(tube([[-46, 0], [20, 0], [STAFF_TIP - 28, 0]], [8, 9, 9]), WOOD);
        for (const side of [-1, 1]) pen.fill(tube([[STAFF_TIP - 32, 0], [STAFF_TIP - 12, side * 23], [STAFF_TIP + 26, side * 15]], [13, 12, 2]), BONE, bright);
        pen.fill(disc(STAFF_TIP + 8, 0, 9 + pull * 9), fire.glow[1], lit);
        pen.fill(disc(STAFF_TIP + 8, 0, 5 + pull * 5), '#ffffff', lit);
        bolt(g, [STAFF_TIP - 6, -14], [STAFF_TIP - 2, 15], 6, Math.floor(time * 3));
      }, -1.25 + push * 1.1);
      const a = -1.25 + push * 1.1;
      tip = [hand[0] + Math.cos(a) * (STAFF_TIP + 8), hand[1] + Math.sin(a) * (STAFF_TIP + 8)];
      return tip;
    },
    strike(g, tip, targets, k, seed) {
      let from = tip;
      targets.forEach((to, i) => { if (k > i * 0.13) bolt(g, from, to, 19 - i * 3, seed + i, (1 - k) * 2.2); from = to; });
      return (i) => k - i * 0.13;
    },
  },
  {
    name: 'B. Cloud rider',
    text: 'It rides its own little thundercloud. A bigger cloud drops one bolt on each enemy.',
    draw(g, t, time) {
      const pen = new Pen(g);
      const float = -40 + Math.sin(time * 2.4) * 6;
      cloud(pen, 0, float + 8, 1.25, time, 0.35);
      at(g, 0, float, 1, () => body(g, t, time));
      cloud(pen, 6, float + 18, 1.1, time + 1, 0.05);
      const spark = (time * 0.7) % 1;
      if (spark < 0.4) bolt(g, [-20, float + 32], [-12, 8], 7, 3, 1 - spark * 2);
      return [20, -190];
    },
    strike(g, tip, targets, k, seed) {
      const middle = targets.reduce((sum, [x]) => sum + x, 0) / targets.length;
      const top = Math.min(...targets.map(([, y]) => y)) - 175;
      at(g, 0, 0, 1, () => cloud(new Pen(g), middle, top, 1 + targets.length * 0.55, k, 0.45), 0, Math.min(1, (1 - k) * 2.5));
      targets.forEach((to, i) => { if (k > i * 0.1) bolt(g, [middle + (i - 1) * 54, top + 20], to, 17, seed + i, (1 - k) * 2.2); });
      return (i) => k - i * 0.1;
    },
  },
  {
    name: 'C. Lightning wings',
    text: 'Jagged wings of lightning light up as it charges. Three bolts fan out from its hands at once.',
    draw(g, t, time) {
      const pull = t === null ? 0.25 : t < HIT ? 0.25 + ease(t / HIT) * 0.75 : Math.max(0.25, 1 - (t - HIT) * 2);
      const pen = new Pen(g);
      [0, 1, 2].forEach((i) => {
        const long = 112 + pull * 84 - i * 17;
        const a = -2.55 + i * 0.44 - pull * 0.12;
        const s = [-10, -116 + i * 9];
        const p = (d, off) => [s[0] + Math.cos(a) * d * long - Math.sin(a) * off, s[1] + Math.sin(a) * d * long + Math.cos(a) * off];
        const wing = (w) => poly([p(0, -w), p(0.38, -w * 1.6), p(0.34, -w * 0.3), p(0.72, -w * 1.2), p(0.67, -w * 0.1), p(1.08, 0), p(0.52, w), p(0.55, w * 0.3), p(0.1, w)]);
        pen.fill(wing(20), fire.glow[2], lit); pen.fill(wing(13), fire.glow[1], lit); if (pull > 0.5) pen.fill(wing(6), '#ffffff', lit);
      });
      const { hand } = body(g, t, time);
      pen.fill(disc(hand[0] + 6, hand[1], 7 + pull * 8), fire.glow[1], lit); pen.fill(disc(hand[0] + 6, hand[1], 3 + pull * 5), '#ffffff', lit);
      return [hand[0] + 8, hand[1]];
    },
    strike(g, tip, targets, k, seed) {
      targets.forEach((to, i) => bolt(g, tip, to, 15, seed + i, (1 - k) * 2.2));
      return () => k;
    },
  },
];

/** A whole attack on some units. `figures` draws an enemy at its spot. */
export function attackScene(g, option, t, time, targets, enemy, seed) {
  const k = (t - HIT) / 0.34;
  const since = () => (k < 0 || k >= 1 ? -1 : k);
  targets.forEach(([x, y], i) => {
    const hit = since();
    at(g, x + (hit >= 0 ? Math.sin(Math.min(1, hit * 2) * Math.PI) * 16 : 0), y, 1, () => enemy(i));
  });
  const tip = option.draw(g, t, time);
  if (k < 0 || k >= 1.3) return;
  const chests = targets.map(([x, y]) => [x, y - 88]);
  if (k < 1) {
    const when = option.strike(g, tip, chests, k, seed);
    chests.forEach(([x, y], i) => {
      const p = when(i);
      if (p <= 0) return;
      pic(g, 'fire-star', x, y, 1.25 * Math.min(1, p * 6), 0.4 + i, (1 - p) * 1.6);
      burst(g, 'mixed', x, y, 9, 105, p);
    });
  }
}
