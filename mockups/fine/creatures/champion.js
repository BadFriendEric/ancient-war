// The body of today's champion, so that a form can change its hands, its cloak and its armor. Same size, same hide.
import { reach } from '../../../src/render/drawings/draw.ts';
import { TRIBES } from '../../../src/render/drawings/drawFigure.ts';
import { beastHead } from '../../../src/render/drawings/fine/figures.ts';
import { between, blob, BONE, Brush, CLOTHS, curve, disc, furry, LEATHER, mix, OLD_BONE, tube } from '../../../src/render/drawings/fine/brush.ts';
import { clamp, lerp, smooth, TAU } from './parts.js';

export const HIDE = { light: '#7d4f8c', main: '#5d3970', mid: '#472a5a', dark: '#331d47', deep: '#231333' };
export const BODY = { leg: 78, torso: 64, sw: 64, hw: 32, arm: 74, limb: 15, hand: 11, foot: 18, scale: 1.06 };
export const ELEMENTS = ['fire', 'air', 'earth', 'water'];
const shaded = (far, color) => (far ? mix(color, '#241035', 0.38) : color);

/** A brush that swaps some colours for others, so that one drawing can be made of something else. */
export class Dyed extends Brush {
  constructor(g, colors) { super(g); this.colors = colors; }
  fill(path, color, how = {}) { super.fill(path, this.colors[color] ?? color, how.to === undefined ? how : { ...how, to: this.colors[how.to] ?? how.to }); }
  halo(x, y, r, alpha, color) { super.halo(x, y, r, alpha, this.colors[color] ?? color); }
}

/** The champion's head, with its jaws open by `gape` from 0 to 1. `mane` is made of other colours, if given. */
export function championHead(brush, { gape = 0, tribe, sway, drag = [0, 0], mane = {} }) {
  const phase = 0.06 + (0.84 * Math.asin(Math.min(1, gape) ** 2)) / Math.PI;
  beastHead(new Dyed(brush.g, mane), { action: gape > 0 ? 'attack' : 'idle', phase }, sway, tribe, drag);
}

/** One foot of a walk, as [x, y]. */
export const footOf = (p, wide, lift, share = 0.5) => { const k = ((p % 1) + 1) % 1; return k < share ? [lerp(wide, -wide, k / share), 0] : [lerp(-wide, wide, smooth((k - share) / (1 - share))), -lift * Math.sin(((k - share) / (1 - share)) * Math.PI)]; };

/**
 * `p`: hip, lean, head, near and far (hands), nearFoot, farFoot, gape, drag. Everything else is painted by `o`: `behind` and
 * `cape` at the hip, `sleeve` and `shin` over a limb, `weapon` before the closer arm, `hand` over a hand, `chest` and
 * `shoulder` over the body, and `crown` over the head.
 */
export function champion(brush, p, { time, tribe, moving = false, mane, behind, cape, sleeve, shin, weapon, hand, chest, shoulder, crown }) {
  const { torso: h, sw, hw, limb: w } = BODY;
  const glow = TRIBES[tribe];
  const sway = (k) => Math.sin(time * TAU * (moving ? 1 : 0.5) + k) * 4;
  const on = (x, y) => [p.hip[0] + x * Math.cos(p.lean) - y * Math.sin(p.lean), p.hip[1] + x * Math.sin(p.lean) + y * Math.cos(p.lean)];
  const arm = (s, to, bend) => reach(on(s * sw * 0.42, -h * 0.84), to, BODY.arm * 0.5, bend);
  const leg = (s, to) => reach(on(s * hw * 0.26, -2), [to[0], to[1] - 6], BODY.leg * 0.52, -1);
  const [near, far] = [arm(-1, p.near, p.nearBend ?? 1), arm(1, p.far, p.farBend ?? 1)];
  const [dx, dy] = p.drag ?? [0, 0];
  const armOf = (limb, isFar) => {
    const { from, joint, end } = limb;
    const at = (k) => between(joint, end, k);
    brush.fill(tube([from, joint, end], [w * 1.5, w * 1.2, w * 0.95]), shaded(isFar, HIDE.mid), { size: 0.7 });
    const [a, b] = [at(0.05), at(0.8)];
    const [ox, oy] = [(b[1] - a[1]) * 0.24, -(b[0] - a[0]) * 0.24];
    brush.fill(furry([[a[0] - ox, a[1] - oy], [b[0] - ox * 0.8, b[1] - oy * 0.8], [b[0] + ox * 0.8, b[1] + oy * 0.8], [a[0] + ox, a[1] + oy]], 7, [0, 0.2], 2), shaded(isFar, HIDE.main), { size: 0.6 });
    if (sleeve) sleeve(limb, isFar);
    else { brush.fill(tube([at(0.5), at(0.72)], [w * 1.7, w * 1.5]), shaded(isFar, BONE), { to: shaded(isFar, OLD_BONE), axis: [...at(0.5), ...at(0.8)], size: 0.4 }); brush.stroke([at(0.54), at(0.68)], isFar ? glow[2] : glow[1], 4); }
    brush.fill(disc(...end, BODY.hand * 1.15), shaded(isFar, HIDE.deep), { size: 0.5 });
    hand?.(limb, isFar);
  };
  const legOf = (limb, isFar) => {
    const { from, joint, end } = limb;
    const f = BODY.foot * 1.08;
    const [x, y] = end;
    const at = (k) => between(joint, end, k);
    brush.fill(tube([from, joint, end], [w * 1.75, w * 1.25, w * 0.9]), shaded(isFar, HIDE.dark), { size: 0.7 });
    brush.fill(blob([[x - f * 0.55, y + f * 0.33], [x - f * 0.55, y - f * 0.4], [x + f * 0.1, y - f * 0.5], [x + f * 0.9, y - f * 0.08], [x + f * 0.92, y + f * 0.33]]), shaded(isFar, HIDE.mid), { size: 0.6 });
    for (const k of [0.42, 0.7, 0.95]) brush.fang(x + f * k, y, 3.4, 9, 0.4, isFar ? '#a89a9a' : BONE);
    if (shin) shin(limb, isFar);
    else for (const [k, name] of [[0.36, 'fire'], [0.52, 'air'], [0.68, 'earth'], [0.84, 'water']]) brush.fill(tube([at(k), at(k + 0.05)], [w * 1.35, w * 1.25]), shaded(isFar, CLOTHS[name].main), { size: 0.35 });
  };
  const strips = () => {
    ELEMENTS.forEach((name, i) => {
      const x = sw * (-0.42 + i * 0.2);
      const c = CLOTHS[name];
      const k = 1 - i * 0.12;
      const path = [[x * 0.6, -h + 8], [x - 22 + sway(i) + dx * 0.4 * k, -h * 0.35], [x - 34 + i * 3 + sway(i + 1) + dx * 0.9 * k, 27 + dy * 0.6], [x - 50 + i * 6 + sway(i + 2) * 1.8 + dx * 1.4 * k, 58 + (i % 2) * 8 + dy]];
      brush.fill(tube(path, [16, 22, 24, 4]), c.main, { to: c.dark, axis: [...path[0], ...path[3]], size: 0.7, inside: () => { brush.stroke(curve(path), c.light, 2.6, 0.6); } });
    });
  };
  const body = () => {
    brush.fill(blob([[-hw * 0.5, 2], [-hw * 0.46, -h * 0.34], [-sw * 0.48, -h * 0.8], [-sw * 0.24, -h], [sw * 0.26, -h], [sw * 0.5, -h * 0.8], [hw * 0.52, -h * 0.34], [hw * 0.55, 2]], 7), HIDE.mid, {
      to: HIDE.deep, axis: [0, -h, 0, 0],
      inside: () => { for (const k of [0.32, 0.46, 0.6]) for (const s of [-1, 1]) brush.crack([[s * 3, -h * k], [s * sw * 0.2, -h * (k + 0.05)], [s * sw * 0.34, -h * (k + 0.14)]], 5, glow); },
    });
    [[-17, 'fire', 38], [17, 'water', 36], [-8.5, 'air', 33], [9, 'earth', 32]].forEach(([x, name, long], i) => {
      const c = CLOTHS[name];
      const s = dx * 0.35 + sway(i) * 0.7 - p.lean * 12;
      brush.fill(blob([[x - 7, -4], [x + 7, -4], [x + 8 + s * 0.7, long * 0.6], [x + s * 1.2, long * 1.12], [x - 7.5 + s * 0.7, long * 0.62]], 8), c.main, { to: c.dark, axis: [0, 0, 0, long], size: 0.5 });
    });
    brush.fill(tube([[-hw * 0.6, -5], [0, -1], [hw * 0.62, -5]], [12, 13, 12]), LEATHER, { size: 0.5 });
    brush.fill(disc(2, -1, 9, 8.5), '#f2c14a', { size: 0.5 });
    brush.light(disc(2, -1, 4), glow[0]);
    const ruff = (wide, top, long, color, to) => { brush.fill(furry([[-wide, top + 16], [-wide * 0.86, top - 4], [-wide * 0.4, top - 14], [wide * 0.4, top - 14], [wide * 0.86, top - 4], [wide, top + 16], [wide * 0.5, top + 26], [0, top + 32], [-wide * 0.5, top + 26]], long, [dx * 0.012, 0.6], 3), color, { to, axis: [0, top - 14, 0, top + 40], size: 0.8 }); };
    ruff(sw * 0.76, -h * 0.86, 11, HIDE.main, HIDE.dark);
    ruff(sw * 0.56, -h * 0.98, 9, HIDE.light, HIDE.main);
    chest?.();
  };
  const { g } = brush;
  g.save();
  g.scale(BODY.scale, BODY.scale);
  behind?.(on);
  brush.at(p.hip, p.lean, () => { (cape ?? strips)(sway); });
  armOf(far, true);
  legOf(leg(1, p.farFoot), true);
  legOf(leg(-1, p.nearFoot), false);
  brush.at(p.hip, p.lean, body);
  brush.at(on(sw * 0.05, -h * 0.95), p.lean * 0.45 + p.head, () => { championHead(brush, { gape: p.gape, tribe, sway, drag: [clamp(dx, -40, 30), dy], mane }); crown?.(sway); }, 1.22);
  weapon?.(near);
  armOf(near, false);
  brush.at(between(on(0, -h * 0.84), near.from, 0.9), p.lean, () => {
    if (shoulder) { shoulder(); return; }
    brush.fill(blob([[-20, 8], [-19, -10], [0, -20], [17, -9], [15, 7], [0, 2]], 7), BONE, { to: OLD_BONE, axis: [0, -20, 0, 8], size: 0.6 });
    brush.crack([[-11, -4], [-3, -10], [4, -5], [10, -8]], 5, glow);
  });
  g.restore();
}
