// The new skeleton. Every style of this mockup moves with it, so only the drawing differs.
//
// What is new compared to src/render/drawings/poses.ts:
// - Both hands hold the spear. It is moved by the near hand, and the far hand slides along it where it can reach.
// - Elbows and knees bend to one side only, and arms slow down before they are straight, so nothing flips or snaps.
// - Shoulders and hips turn against each other. A thrust comes from the legs, then the hips, then the arms.
// - Feet stay where they are planted and roll from heel to toe.
// - Cloth, hair and ribbons have weight, and follow the body by themselves.

const TAU = Math.PI * 2;
export const clamp = (v, low = 0, high = 1) => Math.min(high, Math.max(low, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => { const c = clamp(t); return c * c * (3 - 2 * c); };
export const turned = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
export const plus = ([a, b], [c, d]) => [a + c, b + d];

/** Seconds for one repeat. */
export const LENGTH = { idle: 4, walk: 1.1, attack: 2.2 };
/** When the blow lands, as in the game. */
export const STRIKE = 0.46;

/** A curve through [time, value] that never swings past a value, so a held pose is really held. */
export function track(keys) {
  const n = keys.length;
  const slope = keys.slice(1).map(([t, v], i) => (v - keys[i][1]) / (t - keys[i][0]));
  const m = keys.map((_, i) => {
    if (i === 0 || i === n - 1) return 0;
    const [a, b] = [slope[i - 1], slope[i]];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return (t) => {
    let i = 0;
    while (i < n - 2 && t > keys[i + 1][0]) i++;
    const [[t0, a], [t1, b]] = [keys[i], keys[i + 1]];
    const h = t1 - t0;
    const s = clamp((t - t0) / h);
    return a * (1 + 2 * s) * (1 - s) ** 2 + m[i] * h * s * (1 - s) ** 2 + b * s * s * (3 - 2 * s) + m[i + 1] * h * s * s * (s - 1);
  };
}

// px, py: the hips, in leg lengths. lean and head: angles. yaw: how far the near shoulder is behind the far one.
// hx, hy: the near hand from the middle of the shoulders, in arm lengths. sa: the angle of the spear. grip: between the hands.
// n.., f..: the near and far foot: where it stands, how high, and how it is rolled.
const GUARD = { px: 0, py: 0.91, lean: 0.1, yaw: 0.8, head: 0, hx: -0.34, hy: 0.66, sa: -0.17, grip: 0.95, nx: -0.44, nl: 0, na: 0.06, fx: 0.4, fl: 0, fa: 0 };

const ATTACK = Object.fromEntries(Object.entries({
  px: [[0, 0], [0.14, 0.04], [0.34, -0.15], [0.395, -0.17], [0.43, -0.02], [0.465, 0.3], [0.51, 0.42], [0.62, 0.38], [0.84, 0.05], [1, 0]],
  py: [[0, 0.91], [0.14, 0.93], [0.34, 0.83], [0.425, 0.82], [0.47, 0.76], [0.52, 0.69], [0.64, 0.73], [0.86, 0.89], [1, 0.91]],
  lean: [[0, 0.1], [0.14, 0.13], [0.34, -0.03], [0.425, -0.06], [0.465, 0.3], [0.52, 0.5], [0.64, 0.42], [0.86, 0.1], [1, 0.1]],
  yaw: [[0, 0.8], [0.14, 0.72], [0.34, 1.12], [0.425, 1.18], [0.465, 0.1], [0.52, -0.22], [0.64, -0.12], [0.86, 0.76], [1, 0.8]],
  head: [[0, 0], [0.34, 0.06], [0.425, 0.09], [0.48, 0.05], [0.54, 0.2], [0.66, 0.12], [0.9, -0.02], [1, 0]],
  hx: [[0, -0.34], [0.14, -0.28], [0.35, -0.58], [0.43, -0.64], [0.465, 0.42], [0.51, 0.66], [0.64, 0.52], [0.86, -0.28], [1, -0.34]],
  hy: [[0, 0.66], [0.14, 0.7], [0.35, 0.44], [0.43, 0.4], [0.465, 0.28], [0.52, 0.3], [0.64, 0.38], [0.86, 0.66], [1, 0.66]],
  sa: [[0, -0.17], [0.14, -0.22], [0.35, -0.1], [0.43, -0.08], [0.465, 0], [0.52, 0.04], [0.64, 0.06], [0.86, -0.2], [1, -0.17]],
  grip: [[0, 0.95], [0.35, 1.08], [0.43, 1.1], [0.465, 0.7], [0.52, 0.52], [0.64, 0.56], [0.86, 0.92], [1, 0.95]],
  nx: [[0, -0.44], [0.45, -0.44], [0.53, -0.36], [0.74, -0.36], [0.86, -0.44], [1, -0.44]],
  na: [[0, 0.06], [0.3, 0], [0.42, 0.1], [0.48, 0.6], [0.53, 0.82], [0.66, 0.72], [0.86, 0.06], [1, 0.06]],
  fx: [[0, 0.4], [0.37, 0.4], [0.455, 1.02], [0.7, 1.02], [0.86, 0.4], [1, 0.4]],
  fl: [[0, 0], [0.37, 0], [0.42, 0.11], [0.455, 0], [0.7, 0], [0.79, 0.09], [0.86, 0], [1, 0]],
  fa: [[0, 0], [0.36, 0], [0.395, 0.25], [0.44, -0.26], [0.468, 0], [0.68, 0], [0.74, 0.25], [0.83, -0.1], [0.88, 0], [1, 0]],
}).map(([name, keys]) => [name, track(keys)]));

/** Half a stride in leg lengths, and the share of a step that a foot is on the ground. */
const [HALF, DUTY] = [0.56, 0.6];
/** How far one repeat of the walk goes, in leg lengths. */
export const STRIDE = (2 * HALF) / DUTY;

export function step(p) {
  if (p < DUTY) {
    const u = p / DUTY;
    return { x: lerp(HALF, -HALF, u), lift: 0, roll: u < 0.18 ? -0.34 * (1 - ease(u / 0.18)) : 0.8 * ease((u - 0.58) / 0.42) };
  }
  const v = (p - DUTY) / (1 - DUTY);
  // Leaves and meets the ground at the speed of the ground.
  const m = ((-2 * HALF) / DUTY) * (1 - DUTY);
  const x = -HALF * (1 + 2 * v) * (1 - v) ** 2 + m * v * (1 - v) ** 2 + HALF * v * v * (3 - 2 * v) + m * v * v * (v - 1);
  return { x, lift: 0.15 * Math.sin(Math.PI * v) ** 1.4, roll: lerp(0.8, -0.34, ease(v * 1.15)) };
}

function poseAt(action, phase) {
  const a = phase * TAU;
  if (action === 'attack') return { ...GUARD, ...Object.fromEntries(Object.entries(ATTACK).map(([name, at]) => [name, at(phase)])) };
  if (action === 'walk') {
    const [n, f] = [step((phase + 0.5) % 1), step(phase)];
    const swing = Math.cos(a - 0.5);
    return {
      ...GUARD, px: 0.02 + 0.015 * Math.sin(a * 2), py: 0.865 + 0.028 * Math.cos(2 * (a - 0.3 * TAU)), lean: 0.2 + 0.02 * Math.cos(a * 2 - 0.4), yaw: 0.72 + 0.2 * swing,
      head: 0.04 + 0.025 * Math.cos(a * 2 - 1.4), hx: -0.34 - 0.07 * swing, hy: 0.64 + 0.03 * Math.cos(a * 2 - 1), sa: -0.12 + 0.035 * Math.sin(a * 2 - 0.9),
      nx: n.x - 0.02, nl: n.lift, na: n.roll, fx: f.x - 0.02, fl: f.lift, fa: f.roll,
    };
  }
  // Breathes, and moves its weight from one foot to the other.
  const breath = Math.sin(a * 2);
  const late = Math.sin(a * 2 - 0.7);
  return {
    ...GUARD, px: 0.035 * Math.sin(a), py: 0.905 + 0.012 * breath, lean: 0.1 + 0.02 * Math.sin(a - 0.4) - 0.012 * breath, yaw: 0.8 + 0.05 * Math.sin(a - 0.6),
    head: -0.01 + 0.025 * Math.sin(a * 2 - 1.3) + 0.03 * Math.sin(a - 1), hx: -0.34 + 0.02 * Math.sin(a - 0.8), hy: 0.655 - 0.035 * late, sa: -0.17 + 0.022 * Math.sin(a * 2 - 1.2) + 0.02 * Math.sin(a - 1.2),
  };
}

const blendPose = (a, b, t) => Object.fromEntries(Object.keys(a).map((key) => [key, TURNS.has(key) ? a[key] + Math.atan2(Math.sin(b[key] - a[key]), Math.cos(b[key] - a[key])) * t : lerp(a[key], b[key], t)]));

/** Two bones from `from` towards `to`. `side` decides which way it bends, and never changes. */
export function limb(from, to, l1, l2, side) {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const far = Math.hypot(dx, dy) || 0.001;
  const full = l1 + l2;
  const soft = full * 0.92;
  // Slows down before it is straight.
  const d = Math.max(Math.abs(l1 - l2) + 1, far <= soft ? far : soft + full * 0.075 * (1 - Math.exp(-(far - soft) / (full * 0.075))));
  const [ux, uy] = [dx / far, dy / far];
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const out = Math.sqrt(Math.max(0, l1 * l1 - along * along)) * side;
  return { from, joint: [from[0] + ux * along - uy * out, from[1] + uy * along + ux * out], end: [from[0] + ux * d, from[1] + uy * d] };
}

/** Where the ankle is when the foot rolls over its heel or its ball. */
export function ankleOf(x, lift, roll, b) {
  const pivot = roll > 0 ? b.foot * 0.62 : -b.foot * 0.34;
  const [ax, ay] = turned([-pivot, -b.ankle], roll);
  return [x * b.leg + pivot + ax, ay - lift * b.leg];
}

export function solve(p, b) {
  const near = ankleOf(p.nx, p.nl, p.na, b);
  const far = ankleOf(p.fx, p.fl, p.fa, b);
  let hip = [p.px * b.leg, -p.py * b.leg - b.ankle];
  // The hips sink when the feet are far apart, instead of the legs growing.
  for (const [x, y] of [near, far]) {
    const wide = Math.min(Math.abs(x - hip[0]), b.leg * 0.9);
    hip = [hip[0], Math.max(hip[1], y - Math.sqrt((b.leg * 0.985) ** 2 - wide * wide))];
  }
  const waist = plus(hip, turned([0, -b.torso * 0.42], p.lean * 0.45));
  const chest = plus(waist, turned([0, -b.torso * 0.58], p.lean * 1.15));
  const lean = p.lean * 1.15;
  const shoulder = (side) => plus(chest, turned([side * p.yaw * b.shoulders * 0.46, 3 + side * -1.5], lean));
  const [ns, fs] = [shoulder(-1), shoulder(1)];
  const nearArm = limb(ns, [chest[0] + p.hx * b.arm, chest[1] + p.hy * b.arm], b.arm * 0.5, b.arm * 0.5, 1);
  // The far hand lets the shaft slide through when it can't reach any further.
  const hand = nearArm.end;
  const dir = [Math.cos(p.sa), Math.sin(p.sa)];
  const rel = [fs[0] - hand[0], fs[1] - hand[1]];
  const middle = rel[0] * dir[0] + rel[1] * dir[1];
  const off = Math.abs(rel[0] * dir[1] - rel[1] * dir[0]);
  const reach = Math.sqrt(Math.max(0, (b.arm * 0.95) ** 2 - off * off));
  const grip = clamp(p.grip * b.arm, middle - reach, middle + reach);
  const farArm = limb(fs, [hand[0] + dir[0] * grip, hand[1] + dir[1] * grip], b.arm * 0.5, b.arm * 0.5, 1);
  const hipAt = (side) => [hip[0] + side * b.hips * 0.25 * clamp(0.6 + p.yaw * 0.4, 0.3, 1), hip[1] + 2];
  return {
    b, pose: p, hip, waist, chest, lean, hipLean: p.lean * 0.45, yaw: p.yaw,
    neck: plus(chest, turned([b.shoulders * 0.05, -b.neck], lean)), head: lean * 0.35 + p.head,
    near: nearArm, far: farArm,
    nearLeg: { ...limb(hipAt(-1), near, b.leg * 0.5, b.leg * 0.5, -1), roll: p.na },
    farLeg: { ...limb(hipAt(1), far, b.leg * 0.5, b.leg * 0.5, -1), roll: p.fa },
    spear: { at: hand, turn: p.sa, grip },
  };
}

/**
 * A strip of cloth or hair. Every piece turns on the end of the one before, pulled by its weight, the wind and the
 * movement of the body. It can only bend so far, so it never crumples or stretches.
 */
export class Chain {
  constructor({ count = 7, long = 60, stiff = 60, drag = 7, weight = 1000, wind = 1, curl = 0, bend = 0.55 }) {
    Object.assign(this, { count, piece: long / (count - 1), long, stiff, drag, weight, wind, curl, bend, turns: null, pull: [0, 0] });
  }

  step(dt, at, turn, blow, time, seed) {
    const { count, curl, bend } = this;
    if (this.turns === null) Object.assign(this, { turns: Array.from({ length: count - 1 }, (_, i) => turn + curl * i), spins: new Array(count - 1).fill(0), last: at, speed: [0, 0] });
    const speed = [0, 1].map((d) => (at[d] - this.last[d]) / dt);
    // The body drags the cloth along, but never violently.
    const jolt = [0, 1].map((d) => clamp((this.speed[d] - speed[d]) / dt, -9000, 9000) * 0.5);
    this.pull = this.pull.map((v, d) => lerp(v, jolt[d] - speed[d] * 2.4, 1 - Math.exp(-dt * 30)));
    this.last = at; this.speed = speed;
    let before = turn;
    for (let i = 0; i < count - 1; i++) {
      const gust = this.wind * (1 + 0.55 * Math.sin(time * Math.PI - i * 0.6 + seed) + 0.3 * Math.sin(time * Math.PI * 2 - i * 0.95 + seed * 2));
      const force = [this.pull[0] + blow * gust, this.pull[1] + this.weight];
      const a = this.turns[i];
      const torque = (-Math.sin(a) * force[0] + Math.cos(a) * force[1]) / (this.long * 0.62);
      const rest = before + (i === 0 ? 0 : curl);
      this.spins[i] = (this.spins[i] + (torque + this.stiff * (rest - a)) * dt) * Math.exp(-this.drag * dt);
      const next = clamp(a + this.spins[i] * dt, rest - bend, rest + bend);
      this.spins[i] = (next - a) / dt;
      this.turns[i] = before = next;
    }
    this.at = at;
  }

  get list() {
    const out = [this.at];
    for (const a of this.turns) out.push(plus(out.at(-1), [Math.cos(a) * this.piece, Math.sin(a) * this.piece]));
    return out;
  }
}

const STEP = 1 / 120;
const BLEND = 0.28;
/** Angles of weapons that may go round and round. They blend the short way. */
const TURNS = new Set(['hw', 'gw']);

/** One character on the stage: what it does, and the cloth it drags along. */
export class Figure {
  constructor(build, chains, moves = { poseAt, solve, length: LENGTH }) {
    this.moves = moves;
    this.b = build;
    this.time = 0;
    this.left = 0;
    this.since = 0;
    this.action = 'idle';
    this.start = 0;
    this.from = null;
    this.walked = 0;
    this.chains = Object.entries(chains).map(([name, { at, turn, ...rest }], i) => ({ name, at, turn, seed: i * 1.7, chain: new Chain(rest) }));
    this.pose = moves.poseAt('idle', 0);
    // Lets the cloth come to rest.
    for (let i = 0; i < 240; i++) this.tick();
    this.start = this.time;
  }

  play(action) {
    if (action === this.action) return;
    this.from = this.pose;
    this.action = action;
    this.start = this.time;
  }

  get phase() { return ((this.time - this.start) / this.moves.length[this.action]) % 1; }

  tick() {
    this.time += STEP;
    const age = this.time - this.start;
    const aim = this.moves.poseAt(this.action, this.phase);
    this.pose = this.from !== null && age < BLEND ? blendPose(this.from, aim, ease(age / BLEND)) : aim;
    const walking = this.action === 'walk' ? ease(age / BLEND) : this.from !== null ? 1 - ease(age / BLEND) : 0;
    this.speed = this.action === 'walk' || this.was === 'walk' ? walking : 0;
    if (age >= BLEND) this.was = this.action;
    this.walked += (this.speed * STRIDE * this.b.leg * STEP) / this.moves.length.walk;
    const j = this.moves.solve(this.pose, this.b);
    for (const { chain, at, turn, seed } of this.chains) chain.step(STEP, at(j), turn(j), -110 - this.speed * 560, this.time, seed);
    this.joints = j;
  }

  /** Moves on by this many seconds. */
  go(seconds) {
    this.left += Math.min(seconds, 0.1);
    while (this.left >= STEP) { this.left -= STEP; this.tick(); }
  }

  line(name) { return this.chains.find((one) => one.name === name).chain.list; }
}
