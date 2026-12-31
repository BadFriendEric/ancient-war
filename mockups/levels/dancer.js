// Three directions for the Ember Dancer's levels. Throwaway: nothing here is used by the game.
import { blob, disc, mix, Pen, poly, reach, tube } from '../../src/render/drawings/draw.ts';
import { BONE, BUILDS, HIDE, HOLLOW, PALETTES, ROCK, WOOD } from '../../src/render/drawings/drawFigure.ts';
import { poseOf } from '../../src/render/drawings/poses.ts';

const TAU = Math.PI * 2;
export const FIRE = PALETTES.fire;
export const EARTH = PALETTES.earth;
const lit = { glow: true };
const bright = { bright: true };
export const CHAR = '#3a1420';
const GOLD = '#f2c14a';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/** What each level changes in the body and the way it stands. */
const BODY = {
  beast: [
    { scale: 0.9 },
    { scale: 1, shoulders: 52, lean: 0.06 },
    { scale: 1.12, shoulders: 68, torso: 58, limb: 16, hand: 12, foot: 20, lean: 0.42, crouch: 0.86 },
  ],
  gear: [
    { scale: 0.9 },
    { scale: 1, shoulders: 50 },
    { scale: 1.12, shoulders: 58, limb: 14, leg: 70, lean: -0.1 },
  ],
  flame: [
    { scale: 0.9 },
    { scale: 1 },
    { scale: 1.08, shoulders: 52, lean: 0.02, float: 26 },
  ],
};

export function drawDancer(g, way, level, action, phase, time) {
  const change = BODY[way][level - 1];
  const b = { ...BUILDS.melee, ...change };
  const pose = poseOf('melee', action, phase, time);
  pose.lean += change.lean ?? 0;
  pose.crouch *= change.crouch ?? 1;
  const pen = new Pen(g);
  const { lean } = pose;
  const float = change.float ? change.float + Math.sin(time * Math.PI) * 5 : 0;
  if (float) {
    // It hangs in the air, with its toes trailing.
    pose.feet = action === 'attack' ? [-0.85, 0.35] : [-0.55 + pose.feet[0] * 0.12, 0.08 + pose.feet[1] * 0.12];
    pose.lift = [-0.08, -0.26];
  }
  const hip = [pose.x * b.leg * 0.9, -b.leg * pose.crouch - b.foot * 0.35 - float];
  const local = (x, y) => [hip[0] + x * Math.cos(lean) - y * Math.sin(lean), hip[1] + x * Math.sin(lean) + y * Math.cos(lean)];
  const chest = local(0, -b.torso * 0.84);
  const arm = (side, [x, y], bend) => reach(local(side * b.shoulders * 0.42, -b.torso * 0.84), [chest[0] + x * b.arm, chest[1] + y * b.arm], b.arm * 0.5, bend);
  const leg = (side, foot, lift) => reach(local(side * b.hips * 0.26, -2), [hip[0] * 0.55 + foot * b.leg * 0.72, lift * b.leg - b.foot * 0.35 - float * 0.75], b.leg * 0.52, -1);
  const near = arm(-1, pose.near, pose.near[1] < -0.3 ? -1 : 1);
  const far = arm(1, pose.far, pose.far[1] < -0.5 ? -1 : 1);
  const sway = (k) => Math.sin(time * TAU + k) * 4;
  const c = { pen, b, pose, chest, near, far, sway, time, level, hip };
  const look = LOOKS[way];

  pen.at([0, 0], 0, () => {
    pen.at(hip, lean, () => look.behind(c));
    if (action === 'attack') smear(c, way);
    look.weapon(c, far.end, pose.farTurn, 0.4);
    limb(c, way, far, true, true);
    limb(c, way, leg(1, pose.feet[1], pose.lift[1]), true, false);
    limb(c, way, leg(-1, pose.feet[0], pose.lift[0]), false, false);
    pen.at(hip, lean, () => look.torso(c));
    pen.at(local(b.shoulders * 0.05, -b.torso * 0.95), lean * 0.45 + pose.head, () => look.head(c), way === 'beast' ? [1.16, 1.3, 1.4][level - 1] : 1.26);
    look.weapon(c, near.end, pose.nearTurn, 0);
    limb(c, way, near, false, true);
  }, b.scale);
}

// ---------- Shared parts ----------

function limb({ pen, b, level }, way, { from, joint, end }, isFar, isArm) {
  const burnt = way === 'flame' && level === 3;
  const dark = (color) => (isFar ? mix(color, '#201028', 0.28) : color);
  const w = b.limb;
  const [x, y] = end;
  const at = (k) => [joint[0] + (end[0] - joint[0]) * k, joint[1] + (end[1] - joint[1]) * k];
  pen.fill(tube([from, joint, end], isArm ? [w * 1.2, w * 1.05, w * 0.8] : [w * 1.35, w * 1.1, w * 0.85]), dark(burnt ? CHAR : isArm ? FIRE.deep : '#4a3a4c'));
  if (burnt) pen.stroke([from, joint, end], FIRE.glow[2], 4);
  if (isArm) {
    if (way === 'gear' && level > 1) {
      pen.fill(tube([at(0.15), at(0.5), at(0.85)], [w * 1.3, w * 1.45, w * 1.2]), BONE, bright);
      pen.stroke([at(0.45), at(0.55)], EARTH.main, w * 1.2);
    } else if (!burnt) pen.fill(tube([at(0.3), at(0.55), at(0.82)], [w * 1.15, w * 1.2, w * 1.05]), dark(FIRE.main));
    pen.fill(disc(x, y, b.hand), burnt ? FIRE.glow[1] : dark(FIRE.deep), burnt ? lit : {});
    if (way === 'beast' && level === 3) for (const k of [-1, 0, 1]) pen.fill(poly([[x + k * 7 - 4, y + 5], [x + k * 7 + 4, y + 5], [x + k * 9 + 5, y + 22]]), BONE, bright);
    return;
  }
  const f = b.foot;
  pen.fill(blob([[x - f * 0.5, y + f * 0.35], [x - f * 0.52, y - f * 0.35], [x + f * 0.1, y - f * 0.42], [x + f * 0.85, y], [x + f * 0.85, y + f * 0.35]]), dark(burnt ? CHAR : HIDE));
  if (way === 'beast' && level > 1) for (const k of [0.25, 0.6]) pen.fill(poly([[x + f * k, y - 2], [x + f * k + 7, y + 1], [x + f * (k + 0.75), y + f * 0.4]]), BONE, bright);
  if (way === 'gear' && level === 3) pen.fill(tube([at(0.1), at(0.5), at(0.85)], [w * 1.1, w * 1.5, w * 1.1]), BONE, bright);
  const shin = at(0.66);
  if (burnt) pen.flame([x - 4, y + 5], 26, -30, 0.3, FIRE.glow, -8);
  else pen.stroke([[shin[0] - w * 0.42, shin[1] - 3], [shin[0] + w * 0.42, shin[1] - 1]], isFar ? FIRE.main : EARTH.soft, 5);
}

function skirt({ pen, b, pose, sway }, { colors, burning = false, long = 0.6 }) {
  const hw = b.hips;
  for (const i of [0, 4, 1, 3, 2]) {
    const x = hw * (-0.46 + i * 0.23);
    const w = hw * 0.31;
    const swing = sway(i * 0.9) * 0.6 + (pose.action === 'walk' ? Math.sin(pose.phase * TAU + i) * 5 : 0) - pose.lean * 14;
    const down = b.leg * long * (i === 2 ? 1.12 : 0.9);
    if (burning) pen.fill(poly([[x - w * 0.8 + swing, down * 0.6], [x + w * 0.8 + swing, down * 0.6], [x + swing * 1.6 - 8, down * 1.5 + sway(i) * 2]]), FIRE.glow[i % 2 ? 1 : 2], lit);
    pen.fill(poly([[x - w * 0.42, -3], [x + w * 0.42, -3], [x + w * 0.52 + swing, down * 0.72], [x + swing * 1.2, down], [x - w * 0.52 + swing, down * 0.72]]), colors[i % colors.length]);
  }
  pen.fill(tube([[-hw * 0.52, -4], [0, -1], [hw * 0.52, -4]], [9, 10, 9]), HIDE);
}

function trunk({ pen, b }, color) {
  const { torso: h, shoulders: sw, hips: hw } = b;
  pen.fill(blob([[-hw * 0.5, 2], [-hw * 0.5, -h * 0.32], [-sw * 0.5, -h * 0.8], [-sw * 0.26, -h * 1.02], [sw * 0.26, -h * 1.02], [sw * 0.5, -h * 0.8], [hw * 0.5, -h * 0.32], [hw * 0.5, 2]], 7), color);
}

function mantle({ pen, b, sway }, color, mark, wide = 0.72, deep = 1) {
  const { torso: h, shoulders: sw } = b;
  const s = sw * wide;
  const t = (k) => sway(k) * 0.5;
  pen.fill(poly([[-s, -h * 0.5 * deep + t(0)], [-s * 0.98, -h * 0.86], [-sw * 0.3, -h * 1.12], [sw * 0.3, -h * 1.12], [s * 0.9, -h * 0.86], [s * 0.86, -h * 0.56 * deep + t(1)], [s * 0.5, -h * 0.68], [s * 0.3, -h * 0.42 + t(2)], [0, -h * 0.62], [-s * 0.3, -h * 0.34 + t(3)], [-s * 0.55, -h * 0.62]]), color);
  pen.stroke([[-s * 0.75, -h * 0.74], [-s * 0.3, -h * 0.66], [s * 0.1, -h * 0.78], [s * 0.5, -h * 0.74]], mark, 4);
}

/** The hood and the eyes under it. */
function hood({ pen, pose, level }, cloth, eye = 1, trail = true) {
  const gape = pose.angry ? 7 : 0;
  pen.fill(blob([[-26, 2], [-34, -34], [-20, -58], [8, -62], [30, -48], [24, -32], [-6, -36], [-10, 2]], 7), cloth);
  pen.fill(blob([[-16, -4], [-14, -30], [6, -40], [28, -34], [30, -12 + gape * 0.5], [14, 4]], 7), HOLLOW, lit);
  const tall = (pose.angry ? 9 : 7.5) * eye;
  for (const [x, w] of [[2, 9 * eye], [21, -8 * eye]]) {
    if (level === 3 && trail) pen.fill(poly([[x, -23], [x - 36, -34], [x - 6, -13]]), FIRE.glow[2], lit);
    pen.at([x, -18], Math.sign(w) * 0.32, () => {
      [[1, FIRE.glow[2]], [0.68, FIRE.glow[1]], [0.34, FIRE.glow[0]]].forEach(([k, color]) => pen.fill(poly([[-w * k, -tall * 0.55 * k], [w * k, tall * 0.1 * k], [w * 0.5 * k, tall * 0.8 * k], [-w * 0.75 * k, tall * 0.6 * k]]), color, lit));
    });
  }
}

function ears({ pen, sway }, size = 1) {
  [[-14, -50, -30, -94, FIRE.deep], [8, -56, 6, -102, FIRE.main]].forEach(([x, y, tx, ty, color], i) => {
    pen.fill(poly([[x - 12, y + 6], [x + (tx - x) * size + sway(i) * 0.4, y + (ty - y) * size], [x + 15, y]]), color);
  });
}

/** The fanged skull. `long` stretches the snout, and `jaw` adds the lower half. */
function skull(pen, { gape = 0, long = 1, jaw = false, eyes = false, color = BONE } = {}) {
  const X = (x) => (x < 22 ? x : 22 + (x - 22) * long);
  const bone = (points, tight) => pen.fill(tight ? blob(points, tight) : poly(points), color, bright);
  if (jaw) {
    bone([[-4, -8], [18, 4 + gape], [X(54), 0 + gape * 1.7], [X(62), -9 + gape * 1.7], [X(36), -7 + gape], [10, -16]], 8);
    for (const x of [30, 44, 56]) bone([[X(x) - 5, -4 + gape * 1.5], [X(x) + 5, -5 + gape * 1.6], [X(x) + 1, -20 + gape * 1.5]]);
  }
  bone([[-10, -46], [0, -64], [22, -66], [X(44), -54 - gape * 0.5], [X(66), -44 - gape], [X(62), -33 - gape], [X(38), -33 - gape * 0.6], [12, -38]], 8);
  pen.fill(blob([[12, -56], [24, -57], [29, -47], [17, -46]]), HOLLOW, lit);
  if (eyes) pen.fill(disc(21, -51, 4.6), FIRE.glow[1], lit);
  for (const [x, y] of [[28, -35 - gape * 0.4], [42, -35 - gape * 0.7], [57, -36 - gape]]) bone([[X(x) - 6, y], [X(x) + 6, y], [X(x) - 1, y + 17 * (jaw ? 1.2 : 1)]]);
}

function smear({ pen, pose, chest: [x, y], b, level }, way) {
  const p = clamp((pose.phase - 0.38) / 0.24);
  if (p <= 0 || p >= 1) return;
  const fade = Math.sin(p * Math.PI);
  const arc = (r, from, to, width, color) => {
    const outer = [];
    const inner = [];
    for (let i = 0; i <= 9; i++) {
      const a = from + ((to - from) * i) / 9;
      const w = width * Math.sin((i / 9) * Math.PI * 0.86 + 0.42) * fade;
      outer.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
      inner.unshift([x + Math.cos(a) * (r - w), y + Math.sin(a) * (r - w)]);
    }
    pen.fill(blob([...outer, ...inner]), color, lit);
  };
  const r = b.arm * (1.7 + level * 0.2);
  arc(r, -2.3, 0.55, 16 + level * 9, FIRE.glow[2]);
  arc(r * 0.95, -2, 0.5, 8 + level * 5, FIRE.glow[1]);
  if (level > 1) arc(r * 0.76, -1.8, 0.4, 9, EARTH.glow[1]);
  if (level === 3) {
    if (way === 'beast') for (const k of [0, 1, 2]) arc(r * (1.16 - k * 0.13), -1.7, 0.8, 9, FIRE.glow[k === 1 ? 0 : 1]);
    else arc(r * 1.2, -2.7, 0.9, 12, FIRE.glow[way === 'flame' ? 0 : 1]);
  }
}

/** A burning club. */
function club({ pen, pose, time }, [x, y], turn, k, { length = 44, width = 38, height = 58, wood = WOOD, band = EARTH.main } = {}) {
  pen.at([x, y], turn, () => {
    pen.fill(tube([[-12, 0], [length * 0.4, 0], [length, 0]], [7, 8, 15]), wood);
    pen.fill(tube([[length * 0.36, 0], [length * 0.5, 0], [length * 0.62, 0]], [12, 13, 13]), band);
  });
  const lean = pose.action === 'attack' ? -Math.cos(turn) * 24 : -10;
  pen.flame([x + Math.cos(turn) * length, y + Math.sin(turn) * length + 11], width, height, time + k, FIRE.glow, lean);
}

// ---------- A. The beast takes over ----------

const beast = {
  behind({ pen, b, sway, time, level }) {
    const top = -b.torso;
    if (level === 1) {
      pen.fill(tube([[-6, top + 4], [-22 + sway(0), top * 0.45], [-32 + sway(1), 4]], [16, 18, 4]), FIRE.main);
      return;
    }
    // One burning tail for each level.
    const tails = level === 2 ? [[-88, -34], [-84, 20]] : [[-160, -84], [-172, -4], [-134, 66]];
    tails.forEach(([x, y], i) => {
      const [tx, ty] = [x + sway(i) * 1.4, y + sway(i + 1) * 2];
      const fat = level === 2 ? 1 : 1.35;
      pen.flame([tx + 6, ty + 14], 36 * fat, 60 * fat, time + i * 0.3, FIRE.glow, -16);
      pen.fill(tube([[-6, -6], [x * 0.45, y * 0.35 + 24], [x * 0.85, y * 0.8 + 16], [tx, ty]], [15 * fat, 22 * fat, 20 * fat, 8]), i % 2 ? FIRE.deep : FIRE.main);
      pen.fill(tube([[x * 0.62, y * 0.55 + 22], [x * 0.72, y * 0.66 + 20]], [21 * fat, 21 * fat]), EARTH.main);
    });
    // The hide, with fur standing up along its back.
    const s = b.shoulders;
    pen.fill(poly([[0, top * 1.1], [-s * 0.5, top * 1.25], [-s * 0.62, top * 0.98], [-s * 0.95, top * 0.95], [-s * 0.8, top * 0.62], [-s * 1.05, top * 0.42], [-s * 0.78, top * 0.2], [-s * 0.92, 8], [-8, 6]]), FIRE.main);
    if (level === 3) for (const [x, y, size] of [[-0.86, 0.34, 0.8], [-0.82, 0.72, 1], [-0.52, 1.08, 1.2]]) pen.flame([s * x, top * y + 12], 44 * size, 62 * size, time + x, FIRE.glow, -26);
  },
  torso(c) {
    const { pen, b, level } = c;
    trunk(c, FIRE.deep);
    skirt(c, { colors: [FIRE.main, EARTH.main], long: level === 3 ? 0.5 : 0.6 });
    mantle(c, FIRE.main, level === 1 ? EARTH.main : EARTH.glow[1], [0.66, 0.8, 0.86][level - 1], [1, 0.8, 0.6][level - 1]);
    if (level < 3) return;
    for (const side of [-1, 1]) for (const k of [0, 1, 2]) {
      const x = side * b.shoulders * (0.42 + k * 0.17);
      pen.fill(poly([[x - 9, -b.torso * (1.02 - k * 0.13)], [x + 9, -b.torso * (0.95 - k * 0.13)], [x + side * 15, -b.torso * (1.36 - k * 0.2)]]), k === 1 ? FIRE.soft : FIRE.main);
    }
  },
  head(c) {
    const { pen, pose, time, level } = c;
    const gape = pose.angry ? 7 : 0;
    if (level > 1) pen.flame([-22, -32], [0, 0, 58, 74][level], [0, 0, 66, 104][level], time, FIRE.glow, -34);
    if (level === 3) pen.flame([-34, -10], 50, 80, time + 0.5, FIRE.glow, -44);
    ears(c, [0.75, 0.95, 0.9][level - 1]);
    if (level > 1) {
      // Horns that sweep back over the mane.
      const h = level === 2 ? 0.72 : 0.98;
      for (const [x, y, color] of [[-4, -58, mix(BONE, '#5a3a4a', 0.3)], [16, -62, BONE]]) {
        const at = (dx, dy) => [x + dx * h, y + dy * h];
        pen.fill(tube([at(0, 0), at(-20, -34), at(-52, -52), at(-88, -46)], [17 * h, 16 * h, 11 * h, 2]), color, bright);
        pen.fill(tube([at(-15, -27), at(-21, -34)], [16 * h, 16 * h]), EARTH.main);
      }
    }
    hood(c, FIRE.main, level === 3 ? 1.2 : 1, false);
    skull(pen, { gape: level === 3 ? gape * 1.5 + 2 : gape, long: [0.72, 1, 1.18][level - 1], jaw: level === 3, eyes: level === 3 });
  },
  weapon(c, end, turn, k) {
    const { pen, level } = c;
    const size = [{ length: 34, width: 27, height: 38 }, { length: 46, width: 40, height: 62 }, { length: 54, width: 56, height: 88 }][level - 1];
    club(c, end, turn, k, size);
    // Claws of bone around the fire.
    if (level > 1) pen.at(end, turn, () => {
      for (const side of [-1, 1]) pen.fill(tube([[size.length - 8, side * 5], [size.length + 10, side * 18], [size.length + (level === 3 ? 38 : 28), side * 10]], [10, 9, 2]), BONE, bright);
    });
  },
};

// ---------- B. Battle gear ----------

/** The blade of an axe whose shaft points along x, with two sharp ends. */
export function crescent(x, side, s) {
  const at = (dx, dy) => [x + dx * s, side * dy * s];
  return poly([at(-7, 4), at(-9, 18), at(-34, 26), at(-22, 40), at(0, 48), at(24, 42), at(38, 26), at(11, 18), at(9, 4)]);
}

const gear = {
  behind({ pen, b, sway, time, level }) {
    const top = -b.torso;
    if (level === 3) {
      // The ribs of a kill, strapped to its back, each with a flame.
      [-2.62, -2.2, -1.78, -1.36, -0.94].forEach((a, i) => {
        const r = [140, 172, 180, 164, 124][i];
        const at = (k, bend = 0) => [-22 + Math.cos(a + bend) * r * k, top * 0.7 + Math.sin(a + bend) * r * k];
        const tip = at(1.04);
        pen.flame([tip[0], tip[1] + 11], 40, 62, time + i * 0.23, FIRE.glow, -8);
        pen.fill(tube([at(0.1), at(0.55, (i - 2) * 0.07), at(1.04)], [15, 15, 5]), BONE, bright);
      });
      [[-2.41, 0], [-1.99, 1], [-1.57, 2], [-1.15, 3]].forEach(([a, i]) => {
        const at = (k, o) => [-22 + Math.cos(a + o) * k, top * 0.7 + Math.sin(a + o) * k];
        pen.fill(poly([at(16, 0), at(128, -0.17), at(104, 0), at(128, 0.17)]), i % 2 ? FIRE.main : EARTH.main);
      });
    }
    if (level === 2) {
      // Two pennants.
      [[-84, -112, EARTH.main], [-52, -176, FIRE.main]].forEach(([x, y, color], i) => {
        pen.fill(tube([[-6, -12], [x * 0.6, (y + top) * 0.5], [x, top + y * 0.72]], [6, 6, 5]), WOOD);
        pen.fill(poly([[x, top + y * 0.7], [x - 44 + sway(i), top + y * 0.7 + 8 + sway(i + 1)], [x - 30 + sway(i), top + y * 0.7 + 20], [x - 46 + sway(i + 2), top + y * 0.7 + 34], [x + 4, top + y * 0.7 + 32]]), color);
      });
    }
    const cape = level === 3 ? [[-8, top + 4], [-44 + sway(0), top * 0.4], [-62 + sway(1), 26], [-78 + sway(2), 46]] : [[-6, top + 4], [-24 + sway(0), top * 0.45], [-36 + sway(1), 8]];
    pen.fill(tube(cape, level === 3 ? [26, 38, 34, 6] : [18, 20, 4]), FIRE.main);
    if (level === 3) pen.fill(tube([[-10, top + 14], [-42 + sway(0), top * 0.4 + 6], [-58 + sway(1), 26], [-72 + sway(2), 40]], [6, 9, 8, 2]), GOLD);
  },
  torso(c) {
    const { pen, b, level } = c;
    const { torso: h, shoulders: sw } = b;
    trunk(c, FIRE.deep);
    skirt(c, { colors: [FIRE.main, EARTH.main], long: [0.5, 0.62, 0.72][level - 1] });
    pen.fill(disc(b.hips * 0.12, -3, level === 3 ? 11 : 7), level === 3 ? GOLD : EARTH.soft, bright);
    if (level === 1) { mantle(c, FIRE.main, EARTH.main); return; }
    if (level === 2) mantle(c, FIRE.main, EARTH.glow[1]);
    else {
      // A breastplate of ribs.
      for (const y of [0.34, 0.54, 0.74]) pen.fill(tube([[-sw * 0.36, -h * y], [0, -h * (y - 0.1)], [sw * 0.36, -h * y]], [5, 10, 5]), BONE, bright);
      pen.fill(poly([[-sw * 0.5, -h * 0.84], [0, -h * 0.92], [sw * 0.5, -h * 0.84], [sw * 0.3, -h * 1.12], [-sw * 0.3, -h * 1.12]]), GOLD);
    }
    // Shoulder guards with spikes.
    for (const side of level === 2 ? [-1] : [1, -1]) pen.at([side * sw * 0.6, -h * 0.9], side * 0.3, () => {
      const s = level === 2 ? 0.95 : 1.25;
      for (const k of [-1, 0, 1]) pen.fill(poly([[k * 9 * s - 7, -6], [k * 9 * s + 7, -6], [k * 15 * s + side * 6, -(k === 0 ? 40 : 28) * s]]), BONE, bright);
      pen.fill(blob([[-23 * s, 10], [-18 * s, -11 * s], [0, -17 * s], [18 * s, -11 * s], [23 * s, 10], [0, 4]]), level === 3 ? GOLD : HIDE);
    });
  },
  head(c) {
    const { pen, pose, level } = c;
    ears(c, [0.8, 1, 1][level - 1]);
    hood(c, FIRE.main);
    skull(pen, { gape: pose.angry ? 7 : 0, eyes: level === 3 });
    if (level === 1) return;
    // A ridge of blades along the skull.
    const ridge = level === 2 ? [[2, 18], [18, 20]] : [[-10, 30], [6, 44], [23, 36], [38, 24]];
    for (const [x, tall] of ridge) pen.fill(poly([[x - 7, -60 + Math.abs(x - 12) * 0.25], [x + 8, -60 + Math.abs(x - 12) * 0.25], [x - 8, -62 - tall]]), level === 3 ? GOLD : BONE, bright);
    if (level === 3) pen.stroke([[34, -58], [48, -52], [60, -45]], FIRE.main, 5);
  },
  weapon(c, end, turn, k) {
    const { pen, level } = c;
    if (level === 1) { club(c, end, turn, k, { length: 34, width: 27, height: 38 }); return; }
    const long = level === 2 ? 48 : 58;
    const s = level === 2 ? 0.8 : 1.3;
    const [x, y] = end;
    const lean = c.pose.action === 'attack' ? -Math.cos(turn) * 26 : -12;
    pen.flame([x + Math.cos(turn) * (long + 8 * s), y + Math.sin(turn) * (long + 8 * s) + 14], 46 * s, 64 * s, c.time + k, FIRE.glow, lean);
    // The club has become an axe with a crescent of bone, then one with two.
    pen.at(end, turn, () => {
      pen.fill(tube([[-18, 0], [long * 0.5, 0], [long + 6, 0]], [8, 9, 11]), WOOD);
      for (const side of level === 2 ? [-1] : [-1, 1]) pen.fill(crescent(long, side, s), BONE, bright);
      pen.fill(tube([[long * 0.5, 0], [long * 0.72, 0]], [14, 14]), level === 3 ? GOLD : EARTH.main);
    });
  },
};

// ---------- C. The fire takes over ----------

const flame = {
  behind({ pen, b, sway, time, level }) {
    const top = -b.torso;
    if (level === 1) {
      pen.fill(tube([[-6, top + 4], [-22 + sway(0), top * 0.45], [-32 + sway(1), 4]], [16, 18, 4]), FIRE.main);
      return;
    }
    if (level === 3) {
      // A wheel of fire turns behind it, and carries stones of the earth in its recipe.
      const [cx, cy, r] = [-8, top * 0.95, 98];
      const spin = time * Math.PI;
      for (let i = 0; i < 8; i++) {
        const a = spin + (i / 8) * TAU;
        const at = (radius, o) => [cx + Math.cos(a + o) * radius, cy + Math.sin(a + o) * radius];
        const flick = 1 + 0.12 * Math.sin(time * TAU + i * 2);
        pen.fill(blob([at(r - 14, -0.42), at(r + 9, -0.2), at(r + 15, 0.12), at((r + 42) * flick, 0.55), at(r + 1, 0.42), at(r - 15, 0.4)], 7), FIRE.glow[2], lit);
      }
      const ring = (radius, wide, color) => pen.fill(tube(Array.from({ length: 25 }, (_, i) => [cx + Math.cos((i / 24) * TAU) * radius, cy + Math.sin((i / 24) * TAU) * radius]), Array(25).fill(wide)), color, lit);
      ring(r, 24, FIRE.glow[2]);
      ring(r, 14, FIRE.glow[1]);
      ring(r - 1, 5, FIRE.glow[0]);
      for (let i = 0; i < 4; i++) {
        const a = -spin * 0.5 + (i / 4) * TAU + 0.4;
        const [x, y] = [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
        pen.fill(poly([[x - 15, y + 6], [x - 9, y - 13], [x + 8, y - 14], [x + 16, y + 2], [x + 4, y + 14]]), ROCK);
        pen.fill(poly([[x - 15, y + 6], [x - 9, y - 13], [x + 8, y - 14], [x + 16, y + 2], [x, y + 3]]), EARTH.glow[1], bright);
      }
    }
    // Scarves that have caught fire.
    const long = level === 2 ? 1 : 1.25;
    [[0, 0, 2], [1.6, 24, 1]].forEach(([k, drop, color]) => {
      const p = [[-6, top + 8], [-34 * long, top * 0.7 + drop + sway(k)], [-68 * long, top * 0.62 + drop - sway(k + 1) * 1.5], [-104 * long, top * 0.8 + drop * 1.5 + sway(k + 2) * 2]];
      pen.fill(tube(p, [18, 26, 21, 2]), FIRE.glow[2], lit);
      pen.fill(tube(p.map(([x, y]) => [x * 0.86, y + 2]), [8, 13, 9, 1]), FIRE.glow[color === 2 ? 1 : 0], lit);
    });
  },
  torso(c) {
    const { pen, b, level, time } = c;
    const { torso: h, shoulders: sw } = b;
    if (level < 3) {
      trunk(c, FIRE.deep);
      skirt(c, { colors: [FIRE.main, EARTH.main], burning: level === 2, long: level === 1 ? 0.5 : 0.6 });
      mantle(c, FIRE.main, level === 1 ? EARTH.main : FIRE.glow[1]);
      return;
    }
    // Burnt through: a black shell with the fire showing in the cracks.
    trunk(c, CHAR);
    pen.at([0, -8], Math.PI, () => pen.flame([0, 6], 48, 62, time, FIRE.glow, 14));
    skirt(c, { colors: [CHAR, EARTH.main], burning: true, long: 0.5 });
    pen.fill(blob([[-9, -h * 0.42], [0, -h * 0.66], [10, -h * 0.42], [0, -h * 0.2]]), FIRE.glow[1], lit);
    for (const p of [[[-4, -h * 0.5], [-sw * 0.2, -h * 0.62], [-sw * 0.24, -h * 0.84]], [[4, -h * 0.5], [sw * 0.2, -h * 0.66], [sw * 0.3, -h * 0.8]], [[0, -h * 0.25], [-6, -h * 0.12]]]) pen.stroke(p, FIRE.glow[2], 5);
    pen.fill(disc(0, -h * 0.43, 5), FIRE.glow[0], lit);
    for (const side of [-1, 1]) pen.flame([side * sw * 0.52, -h * 0.76], 36, 50, time + side * 0.2, FIRE.glow, -16);
  },
  head(c) {
    const { pen, pose, time, level } = c;
    if (level > 1) pen.flame([-16, -34], [0, 0, 62, 84][level], [0, 0, 88, 124][level], time, FIRE.glow, [0, 0, -32, -30][level]);
    ears(c, [0.8, 0.9, 0.72][level - 1]);
    hood(c, level === 3 ? CHAR : FIRE.main, level === 3 ? 1.25 : 1);
    skull(pen, { gape: pose.angry ? 7 : 0, eyes: level > 1 });
    if (level === 3) for (const p of [[[4, -62], [10, -54], [6, -48]], [[36, -58], [42, -49], [50, -47]]]) pen.stroke(p, FIRE.glow[2], 4);
  },
  weapon(c, end, turn, k) {
    const { pen, level, sway } = c;
    if (level === 1) { club(c, end, turn, k, { length: 34, width: 27, height: 38 }); return; }
    const long = level === 2 ? 48 : 52;
    const [x, y] = [end[0] + Math.cos(turn) * long, end[1] + Math.sin(turn) * long];
    // Ribbons of fire that follow the clubs.
    const r = level === 2 ? 0.75 : 1.15;
    const p = [[x, y], [x - 30 * r, y - 26 * r + sway(k)], [x - 62 * r, y - 12 * r - sway(k + 1) * 2], [x - 92 * r, y - 34 * r + sway(k + 2) * 2]];
    pen.fill(tube(p, [22 * r, 24 * r, 17 * r, 2]), FIRE.glow[2], lit);
    pen.fill(tube(p, [12 * r, 12 * r, 8 * r, 1]), FIRE.glow[1], lit);
    club(c, end, turn, k, { length: long, width: level === 2 ? 44 : 58, height: level === 2 ? 70 : 84, wood: level === 3 ? CHAR : WOOD });
  },
};

const LOOKS = { beast, gear, flame };
export { skull };
