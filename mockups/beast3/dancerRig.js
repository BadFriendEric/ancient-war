// How the three Ember Dancers move: one weapon in each hand, or one staff that whirls. Built on the skeleton in rig.js.
import { ankleOf, clamp, ease, Figure, lerp, limb, plus, step, STRIDE, STRIKE, track, turned } from './rig.js';

const TAU = Math.PI * 2;
/** Seconds for one repeat. The attack is as long as in the game. */
export const DANCE = { idle: 4, walk: 0.84, attack: 1.1 };

// As in rig.js, and: hx, hy, hw: the near hand and the angle of its weapon. gx, gy, gw: the far one.
// hold: 1 when the far hand is on the same staff. flare: how far wings are spread.
const REST = { px: 0, py: 0.9, lean: 0.14, yaw: 0.78, head: 0, hx: -0.84, hy: 0.2, hw: -1.95, gx: 0.94, gy: 0.2, gw: -0.85, hold: 0, grip: 0.5, flare: 0, nx: -0.44, nl: 0, na: 0.08, fx: 0.4, fl: 0, fa: 0 };

const tracks = (keys) => Object.fromEntries(Object.entries(keys).map(([name, list]) => [name, track(list)]));
const read = (base, list, t) => ({ ...base, ...Object.fromEntries(Object.entries(list).map(([name, at]) => [name, at(t)])) });

/** A lunge that all three share: weight goes back, the front foot flies forward, and everything follows it. */
const LUNGE = {
  px: [[0, 0], [0.12, -0.04], [0.32, -0.16], [0.4, -0.06], [0.47, 0.32], [0.56, 0.42], [0.68, 0.36], [0.9, 0.03], [1, 0]],
  py: [[0, 0.9], [0.3, 0.84], [0.4, 0.93], [0.48, 0.74], [0.57, 0.7], [0.7, 0.76], [0.9, 0.9], [1, 0.9]],
  lean: [[0, 0.14], [0.32, -0.14], [0.39, -0.1], [0.48, 0.42], [0.58, 0.54], [0.7, 0.4], [0.9, 0.14], [1, 0.14]],
  yaw: [[0, 0.78], [0.32, 1.15], [0.39, 1.1], [0.47, 0], [0.56, -0.3], [0.68, 0.1], [0.9, 0.78], [1, 0.78]],
  head: [[0, 0], [0.32, 0.1], [0.44, 0.06], [0.56, -0.12], [0.72, -0.06], [1, 0]],
  nx: [[0, -0.44], [0.44, -0.44], [0.54, -0.34], [0.74, -0.34], [0.88, -0.44], [1, -0.44]],
  na: [[0, 0.08], [0.3, 0], [0.42, 0.2], [0.48, 0.7], [0.56, 0.85], [0.68, 0.6], [0.88, 0.08], [1, 0.08]],
  fx: [[0, 0.4], [0.32, 0.4], [0.455, 0.98], [0.7, 0.98], [0.88, 0.4], [1, 0.4]],
  fl: [[0, 0], [0.31, 0], [0.39, 0.17], [0.455, 0], [0.69, 0], [0.79, 0.12], [0.88, 0], [1, 0]],
  fa: [[0, 0], [0.3, 0], [0.35, 0.3], [0.44, -0.28], [0.47, 0], [0.67, 0], [0.74, 0.25], [0.85, -0.12], [0.89, 0], [1, 0]],
};

/** Two torches come down one after the other, and cross. */
const HOUND = {
  base: { ...REST },
  attack: tracks({
    ...LUNGE,
    hx: [[0, -0.84], [0.2, -0.8], [0.33, -0.52], [0.4, -0.16], [0.465, 0.78], [0.52, 0.84], [0.62, 0.5], [0.76, -0.1], [1, -0.84]],
    hy: [[0, 0.2], [0.2, -0.2], [0.33, -0.72], [0.4, -0.86], [0.465, -0.02], [0.52, 0.42], [0.62, 0.72], [0.76, 0.68], [1, 0.2]],
    hw: [[0, -1.95], [0.2, -2.5], [0.33, -2.65], [0.4, -2], [0.465, 0.1], [0.52, 0.8], [0.62, 1.5], [0.8, 1.2], [1, -1.95]],
    gx: [[0, 0.94], [0.2, 0.62], [0.36, 0.2], [0.46, 0.35], [0.54, 0.9], [0.6, 0.92], [0.72, 0.7], [0.9, 0.86], [1, 0.94]],
    gy: [[0, 0.2], [0.2, -0.4], [0.36, -0.86], [0.46, -0.8], [0.54, 0.1], [0.6, 0.36], [0.72, 0.5], [0.9, 0.24], [1, 0.2]],
    gw: [[0, -0.85], [0.2, -1.5], [0.36, -2.3], [0.46, -1.8], [0.54, 0.2], [0.6, 0.75], [0.72, 0.8], [0.9, -0.7], [1, -0.85]],
  }),
  // A torch goes round once behind and then once in front.
  idle: tracks({ hw: [[0, -1.95], [0.06, -1.7], [0.24, -1.95 - TAU], [1, -1.95 - TAU]], gw: [[0, -0.85], [0.52, -0.85], [0.58, -1.1], [0.76, -0.85 + TAU], [1, -0.85 + TAU]] }),
  carry: (s, a) => ({ hx: -0.76 - 0.1 * s, hy: 0.3 + 0.05 * Math.cos(a * 2), hw: -2.25 - 0.14 * s, gx: 0.84 - 0.12 * s, gy: 0.24 + 0.04 * Math.cos(a * 2), gw: -0.85 - 0.14 * s }),
};

/** The staff goes round twice. Both of its ends come down in front. */
const CAT = {
  base: { ...REST, hx: 0.28, hy: 0.52, hw: -0.34, gx: 0.72, gy: 0.3, gw: 0, hold: 1, grip: 0.56, py: 0.93, lean: 0.09 },
  attack: tracks({
    ...LUNGE,
    py: [[0, 0.93], [0.28, 0.86], [0.4, 0.97], [0.48, 0.76], [0.57, 0.7], [0.7, 0.77], [0.9, 0.93], [1, 0.93]],
    lean: [[0, 0.09], [0.32, -0.12], [0.39, -0.1], [0.48, 0.34], [0.58, 0.46], [0.7, 0.34], [0.9, 0.09], [1, 0.09]],
    hold: [[0, 1], [0.1, 0], [0.74, 0], [0.92, 1], [1, 1]],
    hx: [[0, 0.28], [0.18, -0.28], [0.32, -0.3], [0.4, 0.02], [0.47, 0.8], [0.6, 0.82], [0.72, 0.5], [0.92, 0.28], [1, 0.28]],
    hy: [[0, 0.52], [0.18, -0.3], [0.32, -0.72], [0.4, -0.84], [0.47, -0.06], [0.6, 0.22], [0.72, 0.46], [0.92, 0.52], [1, 0.52]],
    hw: [[0, -0.34], [0.1, -0.7], [0.22, 1.2], [0.33, 3.2], [0.4, 4.5], [0.47, 6.75], [0.53, 8.3], [0.62, 10.2], [0.74, 11.3], [0.92, 12.226], [1, 12.226]],
    gx: [[0, 0.62], [0.16, 0.8], [0.34, 0.85], [0.47, 0.2], [0.58, 0.05], [0.74, 0.5], [1, 0.62]],
    gy: [[0, 0.2], [0.16, 0], [0.34, -0.3], [0.47, 0.4], [0.58, 0.55], [0.74, 0.4], [1, 0.2]],
  }),
  idle: tracks({ hold: [[0, 1], [0.44, 1], [0.49, 0], [0.7, 0], [0.76, 1], [1, 1]], hw: [[0, -0.34], [0.44, -0.34], [0.49, -0.5], [0.72, -0.34 + TAU], [1, -0.34 + TAU]], hy: [[0, 0.52], [0.44, 0.52], [0.56, 0.3], [0.66, 0.3], [0.78, 0.52], [1, 0.52]], gy: [[0, 0.3], [0.5, 0.2], [0.6, -0.1], [0.7, 0.2], [1, 0.3]] }),
  carry: (s, a) => ({ hx: 0.3 - 0.07 * s, hy: 0.56 + 0.03 * Math.cos(a * 2), hw: -0.16 + 0.09 * s, hold: 1 }),
};

/** Sinks down, leaps with open wings, and cuts a cross on the way down. */
const BAT = {
  base: { ...REST, py: 0.76, lean: 0.34, head: -0.1, hx: -0.8, hy: 0.12, hw: -2.5, gx: 0.72, gy: 0.3, gw: -0.75, nx: -0.6, na: 0.2, fx: 0.52, flare: 0.12 },
  attack: tracks({
    px: [[0, 0], [0.24, -0.14], [0.32, 0], [0.47, 0.5], [0.56, 0.6], [0.7, 0.52], [0.9, 0.03], [1, 0]],
    py: [[0, 0.76], [0.23, 0.56], [0.39, 1.34], [0.5, 0.66], [0.56, 0.56], [0.7, 0.68], [0.8, 0.86], [0.92, 0.74], [1, 0.76]],
    lean: [[0, 0.34], [0.24, 0.5], [0.36, 0.02], [0.47, 0.44], [0.56, 0.62], [0.72, 0.42], [1, 0.34]],
    yaw: [[0, 0.78], [0.24, 0.95], [0.38, 1.1], [0.48, -0.1], [0.58, -0.3], [0.72, 0.3], [0.92, 0.78], [1, 0.78]],
    head: [[0, -0.1], [0.24, -0.24], [0.38, 0.08], [0.56, -0.26], [0.74, -0.16], [1, -0.1]],
    flare: [[0, 0.12], [0.22, 0], [0.38, 1], [0.46, 0.9], [0.6, 0.1], [1, 0.12]],
    hx: [[0, -0.8], [0.24, -0.66], [0.38, -0.42], [0.43, 0.02], [0.48, 0.8], [0.56, 0.66], [0.72, 0.1], [1, -0.8]],
    hy: [[0, 0.12], [0.24, 0.3], [0.38, -0.76], [0.43, -0.82], [0.48, 0.1], [0.56, 0.7], [0.72, 0.76], [1, 0.12]],
    hw: [[0, -2.5], [0.24, -2.9], [0.38, -2.5], [0.43, -1.8], [0.48, 0.1], [0.56, 1.3], [0.72, 2], [1, -2.5 + TAU]],
    gx: [[0, 0.72], [0.24, 0.5], [0.38, 0.72], [0.45, 0.66], [0.51, 0.95], [0.6, 0.7], [0.74, 0.66], [1, 0.72]],
    gy: [[0, 0.3], [0.24, 0.5], [0.38, -0.55], [0.45, -0.6], [0.51, 0.16], [0.6, 0.6], [0.74, 0.5], [1, 0.3]],
    gw: [[0, -0.75], [0.24, 0], [0.38, -1.7], [0.45, -1.5], [0.51, 0.45], [0.6, 1.3], [0.74, 0.7], [1, -0.75]],
    nx: [[0, -0.6], [0.28, -0.6], [0.38, -0.34], [0.48, -0.4], [0.72, -0.4], [0.84, -0.6], [1, -0.6]],
    nl: [[0, 0], [0.28, 0], [0.38, 0.5], [0.48, 0], [0.72, 0], [0.79, 0.12], [0.86, 0], [1, 0]],
    na: [[0, 0.2], [0.27, 0.8], [0.38, 0.9], [0.47, 0.3], [0.56, 0.8], [0.72, 0.5], [0.86, 0.2], [1, 0.2]],
    fx: [[0, 0.52], [0.26, 0.52], [0.38, 0.72], [0.475, 1.12], [0.72, 1.12], [0.84, 0.52], [1, 0.52]],
    fl: [[0, 0], [0.26, 0], [0.37, 0.62], [0.475, 0], [0.72, 0], [0.78, 0.14], [0.84, 0], [1, 0]],
    fa: [[0, 0], [0.26, 0.5], [0.38, 0.2], [0.46, -0.3], [0.49, 0], [0.7, 0], [0.78, 0.2], [0.85, 0], [1, 0]],
  }),
  idle: tracks({ gw: [[0, -0.75], [0.3, -0.75], [0.36, -1], [0.5, -0.75 + TAU], [1, -0.75 + TAU]], hw: [[0, -2.5], [0.66, -2.5], [0.84, -2.5 + TAU], [1, -2.5 + TAU]] }),
  // Runs low with one blade behind it, and the wings stream.
  carry: (s, a) => ({ py: 0.77 + 0.028 * Math.cos(a * 2 - 1.2), lean: 0.52, head: -0.28, hx: -0.8 - 0.06 * s, hy: 0.12, hw: -2.8 + 0.1 * s, gx: 0.8 - 0.1 * s, gy: 0.34, gw: -0.5 - 0.12 * s, flare: 0.25 + 0.1 * Math.sin(a * 2) }),
};

function poses(set) {
  return (action, phase) => {
    const a = phase * TAU;
    const { base } = set;
    if (action === 'attack') return read(base, set.attack, phase);
    if (action === 'walk') {
      // Light on its feet: it bounces more than a spear does.
      const [n, f] = [step((phase + 0.5) % 1), step(phase)];
      const s = Math.cos(a - 0.5);
      return {
        ...base, px: 0.03 + 0.015 * Math.sin(a * 2), py: 0.855 + 0.036 * Math.cos(2 * (a - 0.3 * TAU)), lean: 0.24 + 0.025 * Math.cos(a * 2 - 0.4), yaw: 0.66 + 0.26 * s, head: 0.02 + 0.03 * Math.cos(a * 2 - 1.4),
        ...set.carry(s, a), nx: n.x - 0.02, nl: n.lift * 1.15, na: n.roll, fx: f.x - 0.02, fl: f.lift * 1.15, fa: f.roll,
      };
    }
    // Sways from hip to hip to a drum that only it can hear.
    const beat = Math.sin(a * 4);
    const sway = Math.sin(a * 2);
    const made = read(base, set.idle, phase);
    return {
      ...made, px: base.px + 0.06 * sway, py: base.py - 0.018 - 0.022 * beat, lean: base.lean - 0.05 * Math.sin(a * 2 - 0.5), yaw: base.yaw + 0.12 * Math.sin(a * 2 - 0.4), head: base.head + 0.05 * Math.sin(a * 2 - 1.1) + 0.02 * Math.sin(a * 4 - 1),
      hx: made.hx + 0.05 * Math.sin(a * 2 - 0.7), hy: made.hy + 0.05 * Math.sin(a * 4 - 0.9), gx: made.gx + 0.04 * Math.sin(a * 2 - 1), gy: made.gy + 0.06 * Math.sin(a * 4 - 1.6),
      na: base.na + 0.16 * ease(0.5 + sway * 0.5), flare: base.flare + 0.06 * sway,
    };
  };
}

function solveDance(p, b) {
  const near = ankleOf(p.nx, p.nl, p.na, b);
  const far = ankleOf(p.fx, p.fl, p.fa, b);
  let hip = [p.px * b.leg, -p.py * b.leg - b.ankle];
  for (const [x, y] of [near, far]) {
    const wide = Math.min(Math.abs(x - hip[0]), b.leg * 0.9);
    hip = [hip[0], Math.max(hip[1], y - Math.sqrt((b.leg * 0.985) ** 2 - wide * wide))];
  }
  const waist = plus(hip, turned([0, -b.torso * 0.42], p.lean * 0.45));
  const lean = p.lean * 1.15;
  const chest = plus(waist, turned([0, -b.torso * 0.58], lean));
  const shoulder = (side) => plus(chest, turned([side * p.yaw * b.shoulders * 0.46, 3 + side * -1.5], lean));
  const half = b.arm * 0.5;
  const nearArm = limb(shoulder(-1), [chest[0] + p.hx * b.arm, chest[1] + p.hy * b.arm], half, half, 1);
  const fs = shoulder(1);
  // The far hand finds the staff where it can reach it.
  const dir = [Math.cos(p.hw), Math.sin(p.hw)];
  const rel = [fs[0] - nearArm.end[0], fs[1] - nearArm.end[1]];
  const middle = rel[0] * dir[0] + rel[1] * dir[1];
  const reach = Math.sqrt(Math.max(0, (b.arm * 0.95) ** 2 - (rel[0] * dir[1] - rel[1] * dir[0]) ** 2));
  const grip = clamp(p.grip * b.arm, middle - reach, middle + reach);
  const free = [chest[0] + p.gx * b.arm, chest[1] + p.gy * b.arm];
  const farArm = limb(fs, [0, 1].map((d) => lerp(free[d], nearArm.end[d] + dir[d] * grip, p.hold)), half, half, 1);
  const hipAt = (side) => [hip[0] + side * b.hips * 0.25 * clamp(0.6 + p.yaw * 0.4, 0.3, 1), hip[1] + 2];
  return {
    b, pose: p, hip, waist, chest, lean, hipLean: p.lean * 0.45, yaw: p.yaw, flare: p.flare,
    neck: plus(chest, turned([b.shoulders * 0.05, -b.neck], lean)), head: lean * 0.35 + p.head,
    near: nearArm, far: farArm,
    nearLeg: { ...limb(hipAt(-1), near, b.leg * 0.5, b.leg * 0.5, -1), roll: p.na },
    farLeg: { ...limb(hipAt(1), far, b.leg * 0.5, b.leg * 0.5, -1), roll: p.fa },
    nearGrip: { at: nearArm.end, turn: p.hw }, farGrip: { at: farArm.end, turn: p.hold > 0.5 ? p.hw : p.gw },
  };
}

export const MOVES = Object.fromEntries(Object.entries({ hound: HOUND, cat: CAT, bat: BAT }).map(([name, set]) => [name, { poseAt: poses(set), solve: solveDance, length: DANCE }]));

/** How many steps of 1/120 second a dancer remembers, for its fire. */
const MEMORY = 110;

/** A figure that remembers where its flames have been. */
export class Dancer extends Figure {
  constructor(style) { super(style.build, style.chains, style.moves); this.style = style; for (let i = 0; i < 60; i++) this.tick(); }

  tick() {
    super.tick();
    if (this.style === undefined) return;
    this.trails ??= this.style.fires.map((fire) => ({ ...fire, past: [] }));
    for (const trail of this.trails) {
      trail.past.unshift({ tip: trail.at(this.joints), root: trail.root(this.joints) });
      if (trail.past.length > MEMORY) trail.past.pop();
    }
    // How fast the ground goes by.
    this.ground = (this.speed * STRIDE * this.b.leg) / DANCE.walk;
  }
}

export const sinceBlow = (f, long = 0.3, late = 0) => { const p = (f.phase - STRIKE - late + 0.005) / long; return f.action === 'attack' && p > 0 && p < 1 ? p : null; };
