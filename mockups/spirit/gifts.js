// Gifts that units wear instead of a tiny symbol. Painted behind and in front of a unit at level 1 or 2.
import { reach } from '../../src/render/drawings/draw.ts';
import { BUILDS } from '../../src/render/drawings/drawFigure.ts';
import { Brush, cycle, disc, poly, TAU, tube } from '../../src/render/drawings/fine/brush.ts';
import { blades, monolith, STONE } from '../../src/render/drawings/fine/parts.ts';
import { drawFineUnit, secondsOf } from '../../src/render/drawings/fine/units.ts';
import { DANCER_SCALE } from '../../src/render/drawings/levelDancer.ts';
import { BODY, moveOf } from '../../src/render/drawings/levelUnits.ts';
import { poseOf } from '../../src/render/drawings/poses.ts';
import { motion } from './kit.js';

/** Where its hands and shoulders are, as in `bodyOf` of the units. In the game, that function would tell. */
function bodyOf(type, level, action, phase) {
  const time = phase * secondsOf(type, action);
  const pose = type === 'melee' ? { ...poseOf('melee', action, phase, time), up: 0, flip: 1 } : moveOf(type, level, action, phase, time);
  const b = type === 'melee' ? { ...BUILDS.melee, scale: DANCER_SCALE[level] } : { ...BUILDS[type], ...BODY[type][level] };
  const { lean } = pose;
  const hip = [pose.x * b.leg * 0.9, -b.leg * pose.crouch - b.foot * 0.35 - pose.up];
  const local = (x, y) => [hip[0] + x * Math.cos(lean) - y * Math.sin(lean), hip[1] + x * Math.sin(lean) + y * Math.cos(lean)];
  const chest = local(0, -b.torso * 0.84);
  const arm = (side, [x, y], bend) => reach(local(side * b.shoulders * 0.42, -b.torso * 0.84), [chest[0] + x * b.arm, chest[1] + y * b.arm], b.arm * 0.5, bend);
  const heavy = type === 'armored';
  return { pose, b, local, lean, near: arm(-1, pose.near, pose.near[1] < -0.3 ? -1 : 1).end, far: arm(1, pose.far, pose.far[1] < -0.5 === heavy ? 1 : -1).end };
}

/** Where its weapon hits. */
function tips({ pose, b, near, far }, type, level) {
  if (type === 'melee') { const long = level === 1 ? 36 : 48; return [[near, pose.nearTurn], [far, pose.farTurn]].map(([[x, y], a]) => [x + Math.cos(a) * long, y + Math.sin(a) * long]); }
  if (type === 'antiArmor') { const a = Math.atan2(far[1] - near[1], far[0] - near[0]); const long = b.arm * (level === 1 ? 1.45 : 1.75); return [[near[0] + Math.cos(a) * long, near[1] + Math.sin(a) * long]]; }
  return [near, far];
}

const WEAR = {
  kindle: {
    front(brush, body, type, level, time) {
      // The weapon burns, and embers fall from it.
      const big = type === 'ranged' ? 0.9 : 1.1;
      tips(body, type, level).forEach(([x, y], i) => {
        brush.fire(x, y + 16 * big, 44 * big, 74 * big, motion.calm ? 0.3 : time + i * 0.4, -16, { light: 0.55, sparks: motion.calm ? 0 : 3 });
        for (let k = 0; k < 3; k++) { const fall = motion.calm ? 0.3 + k * 0.2 : cycle(time, k / 3 + i * 0.2); brush.light(disc(x - 14 + k * 12 - fall * 16, y + 14 + fall * 70, 5 * (1 - fall * 0.7)), fall < 0.5 ? '#ffd27a' : '#ff6a24'); }
      });
    },
  },
  wellspring: {
    // A band of water runs around it, behind and then in front.
    ring(brush, { local, b }, time, front) {
      const [x, y] = local(0, -b.torso * 0.34);
      const r = b.shoulders * 0.92 + 26;
      const turn = motion.calm ? 0.6 : time * Math.PI;
      const points = Array.from({ length: 11 }, (_, i) => { const a = (front ? 0 : Math.PI) + (i / 10) * Math.PI; return [x + Math.cos(a) * r, y + Math.sin(a) * r * 0.34 + Math.sin(a * 2 + turn) * 6]; });
      brush.stream(points, points.map((_, i) => 8 + 11 * Math.sin((i / 10) * Math.PI)), motion.calm ? 0.2 : time, 2);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU + turn;
        if (Math.sin(a) > 0 !== front) continue;
        const [dx, dy] = [x + Math.cos(a) * r * 1.08, y + Math.sin(a) * r * 0.34 - 30];
        brush.light(tube([[dx, dy - 19], [dx, dy - 5], [dx, dy + 6]], [1, 13, 15]), '#175fc4');
        brush.light(tube([[dx, dy - 13], [dx, dy - 3], [dx, dy + 3]], [1, 9, 10]), '#8fe4ff');
      }
    },
    behind(brush, body, type, level, time) { WEAR.wellspring.ring(brush, body, time, false); },
    front(brush, body, type, level, time) { WEAR.wellspring.ring(brush, body, time, true); },
  },
  stoneSkin: {
    behind(brush, { local, b, lean }) {
      const back = (x, y, w, h, turn) => { brush.at(local(x, y), lean + turn, () => { monolith(brush, [0, 0], w, h, 0); }); };
      const s = b.shoulders;
      back(-s * 0.5, -b.torso * 0.2, 42, 96, -1.15); back(-s * 0.4, -b.torso * 0.5, 44, 108, -0.72);
    },
    front(brush, { local, b, lean }) {
      const s = b.shoulders;
      brush.at(local(0, 0), lean, () => {
        // One plate over the chest, tied on, and a slab on each shoulder.
        const h = b.torso;
        brush.fill(poly([[-s * 0.3, -h * 0.72], [s * 0.1, -h * 0.8], [s * 0.42, -h * 0.66], [s * 0.36, -h * 0.26], [s * 0.06, -h * 0.06], [-s * 0.24, -h * 0.28]]), '#e4e1cf', { to: STONE.dark, axis: [-s * 0.3, -h * 0.8, s * 0.3, 0], size: 0.6, inside: () => { brush.stroke([[s * 0.04, -h], [s * 0.1, -h * 0.5], [0, 0]], STONE.deep, 3, 0.7); } });
        for (const side of [1, -1]) brush.fill(poly([[side * s * 0.16, -h * 0.98], [side * s * 0.6, -h * 1.2], [side * (s * 0.62 + 32), -h * 0.82], [side * (s * 0.5 + 24), -h * 0.3], [side * s * 0.34, -h * 0.56]]), '#e4e1cf', { to: STONE.mid, axis: [0, -h, 0, -h * 0.4], size: 0.7, inside: () => { brush.light(poly([[side * s * 0.1, -h * 1.2], [side * (s + 20), -h * 1.2], [side * (s + 20), -h * 0.86], [side * s * 0.6, -h * 0.84], [side * s * 0.36, -h * 0.94]]), '#a9d45a'); } });
      });
    },
  },
  twinBlades: {
    front(brush, { local, b }, type, level, time) {
      // A second pair of blades, made of wind, that follows every blow.
      const turn = motion.calm ? 0.4 : time * TAU;
      const bob = motion.calm ? 0 : Math.sin(time * Math.PI) * 5;
      const [x, y] = local(0, -b.torso);
      const r = type === 'armored' ? 33 : 29;
      for (const side of [-1, 1]) {
        const [bx, by] = [x - b.shoulders * 0.5 - (side < 0 ? 52 : 34), y + (side < 0 ? 8 : -66) + side * bob];
        brush.gust([[bx - 62, by + 16 - side * bob], [bx - 30, by + 20], [bx, by]], 13);
        blades(brush, [bx, by], r, side * turn, 0);
      }
    },
  },
};

/** The unit in its usual picture, wearing a gift. Feet stand at 0,0. */
export function drawGifted(g, type, level, action, phase, gift, time) {
  const wear = gift && WEAR[gift];
  const body = bodyOf(type, level, action, phase);
  const brush = new Brush(g);
  const layer = (paint) => { if (!paint) return; g.save(); g.scale(body.b.scale * body.pose.flip, body.b.scale); paint(brush, body, type, level, time); g.restore(); };
  if (wear) layer(wear.behind);
  drawFineUnit(g, type, level, action, phase);
  if (wear) layer(wear.front);
}
export const WEARERS = { kindle: ['armored', 'ranged', 'antiArmor'], wellspring: ['melee', 'ranged', 'armored'], stoneSkin: ['melee', 'ranged', 'antiArmor'], twinBlades: ['melee', 'armored', 'antiArmor'] };
