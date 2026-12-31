// The characters. Feet stand at 0,0 and everyone faces right.
import { blob, clamp, disc, line, mix, Pen, poly, reach, tube } from './draw.js';
import { baseOf, ELEMENTS, LIGHTS, STYLES, UNITS } from './styles.js';

const WOOD = '#8f5a34';
const BONE = '#f2e3c2';
const HIDE = '#9a6240';
const ROCK = '#8d8c78';
const DARK = '#1a1220';
const FOUR = ['fire', 'air', 'earth', 'water'];

// leg, torso, shoulders, hips, limb thickness, arm, hand, foot, scale
const shape = (leg, torso, sw, hw, limb, arm, hand, foot, scale = 1) => ({
  leg,
  torso,
  sw,
  hw,
  limb,
  arm,
  hand,
  foot,
  scale,
});
const BUILDS = {
  carved: {
    dancer: shape(38, 44, 46, 38, 15, 50, 10, 17),
    slinger: shape(46, 44, 38, 30, 12, 50, 9, 15),
    bearer: shape(32, 58, 88, 72, 25, 62, 21, 24),
    spear: shape(44, 46, 44, 36, 14, 52, 10, 17),
    champion: shape(50, 56, 60, 44, 17, 60, 12, 20, 1.24),
    gatherer: shape(30, 38, 38, 36, 13, 42, 9, 15, 0.86),
  },
  wild: {
    dancer: shape(62, 54, 48, 27, 14, 58, 10, 17),
    slinger: shape(70, 52, 38, 23, 10.5, 60, 9, 15),
    bearer: shape(48, 72, 98, 62, 26, 80, 19, 25),
    spear: shape(64, 54, 50, 28, 14, 60, 10, 17),
    champion: shape(70, 64, 66, 36, 18, 68, 12, 20, 1.2),
    gatherer: shape(42, 46, 38, 34, 13, 46, 9, 15, 0.88),
  },
  beast: {
    dancer: shape(70, 54, 46, 24, 11, 64, 8, 16),
    slinger: shape(80, 52, 38, 20, 8.5, 64, 7, 14),
    bearer: shape(48, 76, 104, 60, 24, 84, 19, 24),
    spear: shape(74, 54, 46, 24, 11, 64, 8, 16),
    champion: shape(80, 64, 64, 32, 14, 74, 10, 18, 1.18),
    gatherer: shape(46, 46, 36, 30, 11, 48, 8, 14, 0.86),
  },
};
/** An invented people, whose skin takes on the element they live with. */
const SKIN = { dancer: '#e08455', slinger: '#dcc8cc', bearer: '#9aab6c', spear: '#79aec6', champion: '#d1935c', gatherer: '#e9a86e' };

// The same hunters with short legs and heavy paws.
const squash = (leg, torso, thick) => Object.fromEntries(Object.entries(BUILDS.beast).map(([type, b]) => [type, { ...b, leg: b.leg * leg, torso: b.torso * torso, arm: b.arm * 0.88, limb: b.limb * thick, hand: b.hand * thick, foot: b.foot * 1.15 }]));
BUILDS.cubs = squash(0.5, 0.76, 1.35);
BUILDS.stocky = squash(0.7, 0.88, 1.2);

export function drawFigure(g, look, type, pose, lightName, small = false) {
  const style = STYLES[look];
  const styleName = baseOf(look);
  const pen = new Pen(g, style.look, LIGHTS[lightName], small);
  const b = BUILDS[style.build ?? styleName][type];
  const [main, second, share] = UNITS[type].recipe;
  const [M, S] = [ELEMENTS[main], ELEMENTS[second]];
  const t = pose.time;
  const c = { pen, style, styleName, type, b, M, S, share, pose, t, small, skin: SKIN[type] };
  pen.fang = style.fang ?? 1;
  g.save();
  g.scale(b.scale, b.scale);

  const hip = [pose.x * b.leg * 0.9, -b.leg * pose.crouch - b.foot * 0.35];
  const local = (x, y) => [hip[0] + x * Math.cos(pose.lean) - y * Math.sin(pose.lean), hip[1] + x * Math.sin(pose.lean) + y * Math.cos(pose.lean)];
  const chest = local(0, -b.torso * 0.84);
  const arm = (side, hand, bend) => {
    const from = local(side * b.sw * 0.42, -b.torso * 0.84);
    const target = [chest[0] + hand[0] * b.arm, chest[1] + hand[1] * b.arm];
    return { from, ...reach(from, target, b.arm * 0.5, b.arm * 0.5, bend) };
  };
  const near = arm(-1, pose.near, pose.near[1] < -0.3 ? -1 : 1);
  const far = arm(1, pose.far, type === 'bearer' ? (pose.far[1] < -0.5 ? 1 : -1) : pose.far[1] < -0.5 ? -1 : 1);
  const leg = (i, side) => {
    const from = local(side * b.hw * 0.26, -2);
    const target = [hip[0] * 0.55 + pose.feet[i] * b.leg * 0.72, pose.lift[i] * b.leg - b.foot * 0.35];
    return { from, ...reach(from, target, b.leg * 0.52, b.leg * 0.52, -1) };
  };
  Object.assign(c, { hip, local, chest, near, far });

  if (pose.action === 'attack') smear(c);
  c.inTorso = (paint) => pen.at(hip[0], hip[1], pose.lean, paint);
  c.inTorso(() => behind(c));
  weapon(c, 'far', far);
  if (type !== 'bearer') drawArm(c, far, true);
  drawLeg(c, leg(1, 1), true);
  drawLeg(c, leg(0, -1), false);
  c.inTorso(() => torso(c));
  const neck = local(b.sw * 0.05, -b.torso * 0.97);
  pen.at(neck[0], neck[1], pose.lean * 0.45 + pose.head, () => pen.at(0, 0, 0, () => HEADS[styleName](c), style.head ?? 1));
  if (style.spikes && type !== 'gatherer') c.inTorso(() => spikes(c));
  weapon(c, 'near', near);
  if (type === 'bearer') drawArm(c, far, true);
  drawArm(c, near, false);
  if (type === 'spear')
    pen.fill(disc(...far.end, b.hand * 0.95), c.styleName === 'beast' ? M.deep : c.skin);
  g.restore();
}

// ---------- Body ----------

function drawLeg({ pen, b, styleName, skin, M, S, type }, { from, joint, end }, isFar) {
  const cloth = styleName === 'beast' ? '#4a3a4c' : skin;
  const color = isFar ? mix(cloth, '#201028', 0.28) : cloth;
  pen.fill(tube([from, joint, end], [b.limb * 1.35, b.limb * 1.1, b.limb * 0.85]), color);
  if (styleName === 'wild' && type !== 'bearer') pen.fill(tube([from, [(from[0] + joint[0]) / 2, (from[1] + joint[1]) / 2], joint], [b.limb * 1.7, b.limb * 1.6, b.limb * 1.3]), isFar ? mix(M.deep, '#201028', 0.4) : M.deep);
  // Wrapped feet, larger than life.
  const { foot } = b;
  const [x, y] = end;
  const wrap = type === 'bearer' ? ROCK : styleName === 'carved' ? WOOD : HIDE;
  pen.fill(blob([[x - foot * 0.5, y + foot * 0.35], [x - foot * 0.52, y - foot * 0.35], [x + foot * 0.1, y - foot * 0.42], [x + foot * 0.85, y], [x + foot * 0.85, y + foot * 0.35]]), isFar ? mix(wrap, '#201028', 0.28) : wrap);
  if (!pen.small) {
    const shin = [(joint[0] + end[0] * 2) / 3, (joint[1] + end[1] * 2) / 3];
    pen.stroke(line([[shin[0] - b.limb * 0.42, shin[1] - 1], [shin[0] + b.limb * 0.42, shin[1] + 1]]), S.soft, 3);
    if (styleName !== 'carved')
      pen.stroke(line([[shin[0] - b.limb * 0.42, shin[1] - 7], [shin[0] + b.limb * 0.42, shin[1] - 5]]), M.main, 3);
  }
}

function drawArm({ pen, b, styleName, skin, M, S, type }, { from, joint, end }, isFar) {
  const bare = styleName === 'beast' ? M.deep : skin;
  const color = isFar ? mix(bare, '#201028', 0.25) : bare;
  pen.fill(tube([from, joint, end], [b.limb * 1.2, b.limb * 1.05, b.limb * 0.8]), color);
  if (type === 'bearer') {
    rockFist({ pen, S, styleName, b }, end, joint);
    if (!isFar) boulder(pen, from[0] - b.sw * 0.02, from[1] - 4, b.sw * (styleName === 'carved' ? 0.24 : 0.3), S, styleName, M);
    return;
  }
  const at = (k) => [joint[0] + (end[0] - joint[0]) * k, joint[1] + (end[1] - joint[1]) * k];
  pen.fill(tube([at(0.35), at(0.55), at(0.82)], [b.limb * 1.12, b.limb * 1.15, b.limb * 1.05]), isFar ? M.deep : M.main);
  if (!pen.small) pen.stroke(line([at(0.55), at(0.62)]), S.soft, b.limb * 0.95);
  pen.fill(disc(...end, b.hand), color);
  if (!isFar && styleName !== 'beast') {
    // A leaf-shaped shoulder guard.
    const r = b.limb;
    pen.fill(blob([[from[0] - r * 1.1, from[1] - r * 0.3], [from[0] - r * 0.1, from[1] - r * 1.05], [from[0] + r * 0.95, from[1] - r * 0.1], [from[0] + r * 0.3, from[1] + r * 1.3], [from[0] - r * 0.9, from[1] + r * 0.9]]), type === 'gatherer' ? HIDE : M.main);
    if (!pen.small)
      pen.stroke(line([[from[0] - r * 0.7, from[1] + r * 0.45], [from[0], from[1] + r * 0.7], [from[0] + r * 0.45, from[1] + r * 0.35]]), S.soft, 3);
  }
}

function rockFist({ pen, S, b }, [x, y], joint) {
  const r = b.hand;
  const turn = Math.atan2(y - joint[1], x - joint[0]);
  pen.at(x, y, turn, () => {
    pen.fill(poly([[-r * 1.15, -r * 0.7], [-r * 0.4, -r * 1.1], [r * 0.7, -r * 0.95], [r * 1.2, -r * 0.15], [r * 0.95, r * 0.8], [-r * 0.1, r * 1.1], [-r * 1.05, r * 0.7]]), ROCK);
    if (!pen.small)
      pen.fill(poly([[-r * 0.4, -r * 1.05], [r * 0.7, -r * 0.92], [r * 0.4, -r * 0.35], [-r * 0.5, -r * 0.45]]), '#aeac92', { line: false, shade: 0, rim: 0 });
    // Water runs through the cracks: the second element.
    pen.stroke(line([[-r * 0.7, r * 0.25], [-r * 0.05, -r * 0.1], [r * 0.25, r * 0.4], [r * 0.85, r * 0.05]]), S.glow[1], r * 0.24, { glow: true });
  });
}

function boulder(pen, x, y, r, S, styleName, M) {
  pen.fill(poly([[x - r, y + r * 0.45], [x - r * 0.9, y - r * 0.55], [x - r * 0.15, y - r], [x + r * 0.75, y - r * 0.65], [x + r, y + r * 0.3], [x + r * 0.2, y + r * 0.85]]), ROCK);
  // Moss on top.
  pen.fill(blob([[x - r * 0.95, y - r * 0.4], [x - r * 0.45, y - r * 1.05], [x + r * 0.4, y - r], [x + r * 0.9, y - r * 0.4], [x + r * 0.35, y - r * 0.45], [x, y - r * 0.15], [x - r * 0.45, y - r * 0.4]]), M.main, { line: 0.7 });
  pen.stroke(line([[x - r * 0.5, y + r * 0.35], [x - r * 0.05, y + r * 0.1], [x + r * 0.3, y + r * 0.5]]), S.glow[1], r * 0.17, { glow: true });
}

/** Cloaks, slabs and baskets, drawn before the body. Origin at the hips. */
function behind(c) {
  const { pen, b, M, S, type, t, styleName, small } = c;
  const sway = (k) => Math.sin(t * 3 + k) * 4;
  const top = -b.torso;
  if (type === 'slinger') {
    // Long scarves that always find a wind.
    [[M.soft, 0, 0], [S.main, 1.4, 12], [M.main, 2.6, 22]].forEach(([color, k, drop]) => {
      pen.fill(tube([[-4, top + 6], [-34, top + 2 + drop + sway(k)], [-66, top + 14 + drop - sway(k + 1)], [-98 + drop, top + 4 + drop * 1.4 + sway(k + 2) * 1.6]], [10, 13, 11, 3]), color);
    });
  } else if (type === 'champion') {
    // A cape in four strips, one for each element.
    FOUR.forEach((name, i) => {
      const x = -b.sw * 0.42 + i * b.sw * 0.2;
      pen.fill(tube([[x * 0.6, top + 8], [x - 22 + sway(i), top * 0.35], [x - 34 + i * 3 + sway(i + 1), b.leg * 0.35], [x - 48 + i * 6 + sway(i + 2) * 1.8, b.leg * 0.72 + (i % 2) * 8]], [15, 20, 21, 5]), ELEMENTS[name].main);
    });
  } else if (type === 'bearer') {
    // It carries a whole hillside.
    const w = b.sw * 0.62;
    pen.fill(poly([[-w, 4], [-w * 1.18, top * 0.7], [-w * 0.75, top * 1.34], [-w * 0.1, top * 1.5], [w * 0.5, top * 1.2], [w * 0.5, 0]]), mix(ROCK, '#3c3a38', 0.35));
    pen.fill(blob([[-w * 1.12, top * 0.78], [-w * 0.78, top * 1.38], [-w * 0.1, top * 1.55], [w * 0.5, top * 1.22], [w * 0.05, top * 1.2], [-w * 0.4, top * 1.12], [-w * 0.75, top * 0.8]]), M.main);
    if (!small) {
      [[-w * 0.7, top * 1.36], [-w * 0.35, top * 1.5]].forEach(([x, y], i) => {
        pen.fill(tube([[x, y + 4], [x - 3, y - 8], [x + sway(i) * 0.7, y - 20 - i * 6]], [6, 4, 2]), WOOD);
        pen.fill(blob([[x - 11, y - 20 - i * 6], [x, y - 34 - i * 6], [x + 12, y - 20 - i * 6], [x, y - 14 - i * 6]]), M.soft);
      });
    }
  } else if (type === 'gatherer') {
    pen.fill(blob([[-b.sw * 0.95, top * 0.95], [-b.sw * 0.35, top * 1.02], [-b.sw * 0.25, -2], [-b.sw * 0.78, 2]], 7), '#b98a4e');
    if (!small)
      for (const y of [0.3, 0.6])
        pen.stroke(line([[-b.sw * 0.88, top * y], [-b.sw * 0.28, top * (y + 0.04)]]), '#6b4a2a', 3);
    [[-0.8, 1], [-0.6, 1.12], [-0.42, 1.03]].forEach(([x, y], i) => pen.fill(disc(b.sw * x, top * y, 7 - (i % 2)), M.glow[1], { glow: true }));
    pen.flame(-b.sw * 0.6, top * 1.02, 17, 24, t, M.glow, -4);
  } else if (type === 'spear') {
    [[M.main, 0], [S.main, 1.5]].forEach(([color, k], i) => {
      pen.fill(tube([[-8, top + 6], [-24 + sway(k), top * 0.5], [-28 - i * 9 + sway(k + 1), 14 - i * 12]], [15, 17, 4]), color);
    });
  } else if (styleName === 'beast') {
    pen.fill(tube([[-6, top + 4], [-26 + sway(0), top * 0.45], [-40 + sway(1), 10]], [20, 22, 4]), M.main);
  } else {
    pen.fill(tube([[-6, -4], [-24 + sway(0), 12], [-34 + sway(1), 30]], [9, 9, 3]), M.main);
    pen.fill(tube([[-4, -4], [-14 + sway(2), 16], [-18 + sway(3), 36]], [8, 8, 3]), S.main);
  }
}

/** Origin at the hips, so everything leans together. */
function torso(c) {
  const { pen, b, M, S, type, t, styleName, share, small, skin, pose } = c;
  const { torso: h, sw, hw } = b;
  const round = styleName === 'carved' ? 0.56 : 0.5;
  const bare = styleName === 'beast' || type === 'bearer' ? M.deep : skin;
  pen.fill(blob([[-hw * 0.5, 2], [-hw * round - (styleName === 'carved' ? 3 : 0), -h * 0.32], [-sw * 0.5, -h * 0.8], [-sw * 0.26, -h * 1.02], [sw * 0.26, -h * 1.02], [sw * 0.5, -h * 0.8], [hw * round + (styleName === 'carved' ? 3 : 0), -h * 0.32], [hw * 0.5, 2]], 7), bare);

  // The vest is in the main element, open at the front.
  if (type !== 'bearer') {
    const vest = type === 'gatherer' ? HIDE : M.main;
    pen.fill(blob([[-hw * 0.55, 0], [-sw * 0.49, -h * 0.78], [-sw * 0.24, -h * 1], [sw * 0.05, -h * 0.94], [-sw * 0.02, -h * 0.5], [hw * 0.1, -2]], 8), vest);
    pen.fill(blob([[hw * 0.55, 0], [sw * 0.5, -h * 0.76], [sw * 0.3, -h * 0.98], [sw * 0.2, -h * 0.55], [hw * 0.3, -2]], 8), mix(vest, M.deep, 0.35), { line: 0.8 });
    if (!small) {
      // Stitched marks. Their colours are shared out like the recipe.
      for (let i = 0; i < 4; i++) {
        const y = -h * (0.2 + i * 0.18);
        const x = -hw * 0.42 - (sw - hw) * 0.42 * (0.2 + i * 0.18) + 4;
        const color = i < Math.round(share * 4) ? M.soft : S.soft;
        pen.stroke(line([[x, y - 3], [x + 6, y + 2], [x + 12, y - 3]]), color, 3, { bright: true, glow: styleName === 'beast' });
      }
    }
  } else {
    // Slabs roped across a broad chest.
    pen.fill(poly([[-sw * 0.36, -h * 0.9], [sw * 0.02, -h * 0.96], [sw * 0.06, -h * 0.5], [-sw * 0.3, -h * 0.44]]), ROCK);
    pen.fill(poly([[sw * 0.09, -h * 0.95], [sw * 0.42, -h * 0.86], [sw * 0.36, -h * 0.46], [sw * 0.12, -h * 0.5]]), mix(ROCK, '#ffffff', 0.14));
    pen.stroke(line([[-sw * 0.24, -h * 0.76], [-sw * 0.12, -h * 0.66], [-sw * 0.17, -h * 0.56]]), S.glow[1], 4, { glow: true });
    pen.stroke(line([[sw * 0.3, -h * 0.76], [sw * 0.2, -h * 0.68], [sw * 0.25, -h * 0.58]]), S.glow[1], 4, { glow: true });
  }

  // The skirt: five strips, shared out like the recipe.
  const count = 5;
  const long = b.leg * (type === 'bearer' ? 0.62 : 0.58);
  for (const i of [0, 4, 1, 3, 2]) {
    const x = hw * (-0.46 + (i / (count - 1)) * 0.92);
    const w = (hw / count) * 1.55;
    const swing =
      Math.sin(t * 3.4 + i * 0.9) * 2.5 +
      (pose.action === 'walk' ? Math.sin(pose.phase * 6.28 + i) * 5 : 0) -
      pose.lean * 14;
    const isMain = i % 2 === 0 ? true : share < 0.7 || i === 1 ? false : true;
    const reachDown = long * (i === 2 ? 1.12 : 0.9);
    pen.fill(poly([[x - w * 0.42, -3], [x + w * 0.42, -3], [x + w * 0.52 + swing, reachDown * 0.72], [x + swing * 1.2, reachDown], [x - w * 0.52 + swing, reachDown * 0.72]]), type === 'champion' ? ELEMENTS[FOUR[i % 4]].main : isMain ? M.main : S.main, { line: 0.85 });
    if (!small)
      pen.stroke(line([[x - w * 0.26 + swing * 0.8, reachDown * 0.52], [x + swing * 0.8, reachDown * 0.64], [x + w * 0.26 + swing * 0.8, reachDown * 0.52]]), isMain ? M.soft : S.soft, 2.6, { bright: true });
  }
  // Belt with a clasp in the second element.
  pen.fill(tube([[-hw * 0.52, -4], [0, -1], [hw * 0.52, -4]], [9, 10, 9]), styleName === 'carved' ? WOOD : HIDE);
  pen.fill(disc(hw * 0.12, -3, type === 'bearer' ? 10 : 7), type === 'champion' ? '#f2c14a' : S.soft, { bright: true });
  if (styleName === 'beast' && type !== 'bearer') {
    // The mantle that gives this style its shape.
    const spread = sw * 0.72;
    const tuft = (k) => Math.sin(t * 2.6 + k) * 2;
    pen.fill(poly([[-spread, -h * 0.5 + tuft(0)], [-spread * 0.98, -h * 0.86], [-sw * 0.3, -h * 1.12], [sw * 0.3, -h * 1.12], [spread * 0.9, -h * 0.86], [spread * 0.86, -h * 0.56 + tuft(1)], [spread * 0.5, -h * 0.68], [spread * 0.3, -h * 0.42 + tuft(2)], [0, -h * 0.62], [-spread * 0.3, -h * 0.34 + tuft(3)], [-spread * 0.55, -h * 0.62]]), type === 'gatherer' ? HIDE : M.main);
    if (!small)
      pen.stroke(line([[-spread * 0.75, -h * 0.78], [-spread * 0.3, -h * 0.68], [spread * 0.1, -h * 0.8], [spread * 0.5, -h * 0.76]]), S.glow[1], 3, { glow: true });
  }
}

// ---------- Weapons ----------

/** Larger weapons grow from the hand that holds them. */
function weapon(c, which, arm) {
  const [x, y] = arm.end;
  c.pen.at(x, y, 0, () => {
    c.pen.g.translate(-x, -y);
    drawWeapon(c, which, arm);
  }, c.type === 'gatherer' ? 1 : (c.style.weapon ?? 1));
}

/** Bones lashed to the shoulder. */
function spikes({ pen, b }) {
  const [x, y] = [-b.sw * 0.42, -b.torso * 0.86];
  [[-24, -9], [-15, -25], [2, -31]].forEach(([dx, dy], i) => pen.fill(tube([[x + i * 5 - 3, y + 5 - i * 3], [x + dx * 0.6 + i * 3, y + dy * 0.55], [x + dx, y + dy]], [12, 8, 1.5]), BONE));
}

function drawWeapon(c, which, { end }) {
  const { pen, b, M, S, type, t, pose, near, far, small } = c;
  const [x, y] = end;
  const turn = which === 'near' ? pose.nearTurn : pose.farTurn;
  if (type === 'dancer') {
    pen.at(x, y, turn, () => {
      pen.fill(tube([[-12, 0], [18, 0], [44, 0]], [6, 7, 14]), WOOD);
      pen.fill(tube([[16, 0], [22, 0], [27, 0]], [11, 12, 12]), S.main);
      if (!small)
        pen.fill(poly([[34, -7], [42, -15], [46, -6]]), BONE);
    });
    const [fx, fy] = [x + Math.cos(turn) * 44, y + Math.sin(turn) * 44];
    pen.flame(fx, fy + 11, 33, 52, t + (which === 'near' ? 0 : 3), M.glow, pose.action === 'attack' ? -Math.cos(turn) * 24 : -10);
  } else if (type === 'slinger' && which === 'near') {
    // Two blades of air and one of fire. It is out flying just after the throw.
    if (pose.action === 'attack' && pose.phase > 0.45 && pose.phase < 0.86) return;
    const r = small ? 34 : 31;
    const spin = t * (pose.action === 'attack' ? 26 : 7);
    [M.glow[1], S.glow[1], M.glow[1]].forEach((color, i) => {
      pen.at(x - 3, y - 6, spin + (i * Math.PI * 2) / 3, () => {
        pen.fill(blob([[4, -5], [r * 0.7, -r * 0.62], [r * 1.2, 0], [r * 1.1, r * 0.55], [r * 0.72, -r * 0.08]], 6), color, { glow: true, ink: i === 1 ? '#8a2f0c' : '#27595c' });
      });
    });
    pen.fill(disc(x - 3, y - 6, 6), WOOD);
  } else if (type === 'spear' && which === 'near') {
    const angle = Math.atan2(far.end[1] - near.end[1], far.end[0] - near.end[0]);
    pen.at(near.end[0], near.end[1], angle, () => {
      const tip = b.arm * 1.75;
      pen.fill(tube([[-52, 0], [20, 0], [tip, 0]], [6, 6.5, 6]), WOOD);
      // Ribbons of air, then a blade of rushing water.
      [0, 1].forEach((k) => pen.fill(tube([[tip - 8, 0], [tip - 26, 10 + Math.sin(t * 5 + k) * 5], [tip - 46, 14 + k * 9 + Math.sin(t * 5 + k + 1) * 7]], [6, 7, 2]), S.soft));
      const w = Math.sin(t * 9) * 2.5;
      pen.fill(blob([[tip - 7, -2], [tip + 3, -15 + w], [tip + 22, -14 - w], [tip + 56, -3 + w], [tip + 26, 5], [tip + 14, 14 - w], [tip - 2, 9]]), M.glow[2], { glow: true });
      pen.fill(blob([[tip + 2, -2], [tip + 10, -9 + w], [tip + 42, -3 + w], [tip + 14, 4]]), M.glow[1], { glow: true, line: false });
      pen.stroke(line([[tip + 8, -5], [tip + 26, -5 + w]]), M.glow[0], 3, { glow: true });
      pen.fill(tube([[tip - 12, 0], [tip - 7, 0], [tip - 3, 0]], [11, 13, 11]), BONE);
    });
  } else if (type === 'champion' && which === 'near') {
    pen.at(x, y, turn, () => {
      pen.fill(tube([[-62, 0], [0, 0], [66, 0]], [7, 8, 8]), WOOD);
      pen.fill(blob([[60, -5], [74, -30], [106, -36], [90, -18], [84, 0], [90, 18], [106, 36], [74, 30], [60, 5]]), BONE);
      FOUR.forEach((name, i) => {
        const a = t * 2.2 + (i * Math.PI) / 2;
        pen.fill(disc(102 + Math.cos(a) * 11, Math.sin(a) * 13, small ? 8 : 7), ELEMENTS[name].glow[1], { glow: true, line: 0.8 });
      });
    });
  } else if (type === 'champion') {
    // One small flame of each element circles the open hand.
    if (pose.action !== 'walk')
      FOUR.forEach((name, i) => {
        const a = -t * 3 + (i * Math.PI) / 2;
        pen.fill(disc(x + 4 + Math.cos(a) * 17, y - 20 + Math.sin(a) * 8, 5.5), ELEMENTS[name].glow[1], { glow: true, line: 0.7 });
      });
  } else if (type === 'gatherer' && which === 'near') {
    pen.at(x, y, turn, () => {
      pen.fill(tube([[-22, 0], [14, 0], [46, 0]], [5.5, 6, 6]), WOOD);
      if (pose.power > 0.3) {
        pen.fill(disc(57, -8, 9), M.glow[1], { glow: true });
        pen.flame(57, -8, 16, 22, t, M.glow);
      }
      pen.fill(blob([[42, -5], [72, -7], [66, 9], [50, 10]]), '#6a5a52');
    });
  }
}

/** The cartoon streak that a fast weapon leaves behind. */
function smear({ pen, type, pose, chest, b, M, S }) {
  const p = clamp((pose.phase - 0.38) / 0.24);
  if (p <= 0 || p >= 1) return;
  const [x, y] = chest;
  const fade = Math.sin(p * Math.PI);
  const arc = (r, from, to, width, color) => {
    const n = 9;
    const outer = [];
    const inner = [];
    for (let i = 0; i <= n; i++) {
      const a = from + ((to - from) * i) / n;
      const w = width * Math.sin((i / n) * Math.PI * 0.86 + 0.42) * fade;
      outer.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
      inner.unshift([x + Math.cos(a) * (r - w), y + Math.sin(a) * (r - w)]);
    }
    pen.fill(blob([...outer, ...inner], 7), color, { glow: true, line: 0.7 });
  };
  if (type === 'dancer') {
    arc(b.arm * 1.95, -2.3, 0.55, 34, M.glow[2]);
    arc(b.arm * 1.85, -2, 0.5, 19, M.glow[1]);
    arc(b.arm * 1.45, -1.8, 0.4, 9, S.glow[1]);
  } else if (type === 'bearer') {
    arc(b.arm * 1.35, -1.7, 0.9, 26, M.glow[2]);
    arc(b.arm * 1.28, -1.5, 0.85, 10, S.glow[1]);
  } else if (type === 'slinger') {
    arc(b.arm * 1.3, -2.6, -0.1, 20, M.glow[1]);
    arc(b.arm * 1.1, -2.3, -0.1, 8, S.glow[1]);
  } else if (type === 'champion') {
    FOUR.forEach((name, i) => arc(b.arm * (2 - i * 0.17), -2.2 + i * 0.1, 0.15, 13, ELEMENTS[name].glow[1]));
  } else if (type === 'spear') {
    for (const k of [-1, 0, 1])
      pen.fill(tube([[x - 30, y + 16 + k * 13], [x + 60, y + 8 + k * 12], [x + 60 + 125 * p, y + 4 + k * 7]], [2, 9 * fade + 1, 2]), k ? S.glow[1] : M.glow[1], { glow: true, line: 0.6 });
  }
}

// ---------- Heads: this is where the styles differ most ----------

const HEADS = { carved: maskHead, wild: openHead, beast: hoodHead };

/** A pair of glowing eyes. They widen with anger. */
function glowEyes(c, eyes, colors, round = false) {
  const { pen, pose } = c;
  if (pose.blink) return;
  eyes.forEach(([x, y, w, h, tilt = 0]) => {
    const tall = h * (pose.angry ? 1.25 : 1);
    pen.at(x, y, tilt, () => {
      const outline = (k) =>
        round
          ? disc(0, 0, w * k, tall * k)
          : poly([[-w * k, -tall * 0.55 * k], [w * k, tall * 0.1 * k], [w * 0.5 * k, tall * 0.8 * k], [-w * 0.75 * k, tall * 0.6 * k]]);
      pen.fill(outline(1), colors[2], { glow: true, line: false });
      pen.fill(outline(0.68), colors[1], { glow: true, line: false });
      pen.fill(outline(0.32), colors[0], { glow: true, line: false });
    });
  });
}

function teeth(pen, points, size, up = -1) {
  size *= pen.fang ?? 1;
  points.forEach(([x, y]) => pen.fill(poly([[x - size * 0.5, y], [x + size * 0.5, y], [x, y - up * size * 1.25]]), BONE, { line: 0.45, bright: true }));
}

/** 1: everyone hides behind an enormous carved mask. */
function maskHead(c) {
  const { pen, type, M, S, t, pose, small } = c;
  const sway = (k) => Math.sin(t * 3 + k) * 2.5;
  const jaw = pose.angry * 5;
  if (type === 'dancer') {
    pen.flame(-6, -78, 74, 58, t, M.glow, -12);
    pen.fill(blob([[-36, -20], [-44, -56], [-30, -86], [0, -94], [30, -86], [44, -54], [38, -18], [6, 6]], 7), M.main);
    pen.fill(poly([[-34, -82], [-6, -58], [2, -44], [10, -58], [34, -82], [12, -72], [2, -92], [-8, -72]]), M.soft, { bright: true });
    [[-17, -46], [20, -46]].forEach(([x, y], i) => pen.fill(poly(i ? [[x - 13, y + 6], [x + 16, y - 12], [x + 14, y + 7], [x - 2, y + 13]] : [[x + 13, y + 6], [x - 16, y - 12], [x - 14, y + 7], [x + 2, y + 13]]), DARK));
    glowEyes(c, [[-17, -42, -9, 9], [21, -42, 9, 9, -0.1]], M.glow);
    pen.fill(blob([[-22, -23], [2, -17], [28, -23], [22, -6 + jaw], [4, 1 + jaw], [-16, -6 + jaw]], 8), DARK);
    teeth(pen, [[-14, -21], [-4, -18.5], [7, -18.5], [18, -21]], 9);
    if (!small)
      teeth(pen, [[-6, -2 + jaw], [12, -2 + jaw]], 8, 1);
    // Clay studs and leaves: a quarter earth.
    [[-37, -30], [40, -30]].forEach(([x, y], i) => pen.fill(blob([[x, y - 10], [x + (i ? 15 : -15), y - 2 + sway(i)], [x + (i ? 18 : -18), y + 14 + sway(i)], [x, y + 9]]), S.main));
  } else if (type === 'slinger') {
    [[M.soft, 0], [S.main, 1], [M.main, 2]].forEach(([color, i]) => pen.fill(tube([[-22, -66 + i * 15], [-54, -86 + i * 18 + sway(i)], [-88 + i * 8, -90 + i * 24 + sway(i + 1) * 1.6]], [18, 16, 3]), color));
    pen.fill(blob([[-32, -12], [-40, -50], [-22, -84], [8, -88], [32, -68], [48, -46], [64, -26], [36, -17], [8, 4]], 7), M.main);
    pen.fill(blob([[24, -46], [44, -46], [66, -25], [38, -20], [26, -26]], 7), S.soft, { bright: true });
    pen.fill(tube([[-34, -62], [-6, -70], [22, -66]], [7, 10, 5]), S.main);
    pen.fill(disc(4, -44, 18), DARK);
    glowEyes(c, [[6, -43, 10, 10]], S.glow, true);
    pen.fill(poly([[-16, -60], [28, -48], [27, -56], [-12, -68]]), M.deep);
    if (!small)
      for (const k of [0, 1, 2])
        pen.stroke(line([[-28 + k * 5, -30 + k * 8], [-12 + k * 6, -26 + k * 8]]), M.deep, 4);
  } else if (type === 'bearer') {
    pen.fill(poly([[-44, -2], [-54, -44], [-42, -74], [-4, -82], [38, -74], [52, -44], [46, -2], [4, 8]]), ROCK);
    pen.fill(blob([[-54, -48], [-44, -80], [-4, -92], [40, -80], [52, -50], [38, -62], [22, -56], [4, -66], [-14, -56], [-34, -64]], 7), M.main);
    if (!small)
      [[-24, -86], [14, -88]].forEach(([x, y], i) => pen.fill(blob([[x, y], [x - 9, y - 13 + sway(i)], [x + 2, y - 24 + sway(i)], [x + 11, y - 11]]), M.soft));
    pen.fill(poly([[-40, -46], [-4, -40], [-6, -26], [-36, -28]]), DARK);
    pen.fill(poly([[44, -46], [12, -40], [14, -26], [40, -28]]), DARK);
    glowEyes(c, [[-20, -36, 11, 6, 0.12], [28, -36, -10, 6, -0.12]], S.glow);
    pen.fill(poly([[-26, -15], [32, -15], [26, -2 + jaw], [-20, -2 + jaw]]), DARK);
    for (const [x, up] of [[-22, -1], [28, 1]])
      pen.fill(tube([[x, -2], [x + 5 * up, -14], [x + 2 * up, -27]], [12, 10, 3]), BONE);
    pen.stroke(line([[-46, -20], [-36, -10], [-42, 0]]), S.glow[1], 4, { glow: true });
  } else if (type === 'spear') {
    [[S.soft, 0], [S.main, 1]].forEach(([color, i]) => pen.fill(tube([[-24, -60 + i * 16], [-44, -66 + i * 20 + sway(i)], [-62, -52 + i * 24 + sway(i + 1)]], [14, 13, 3]), color));
    pen.fill(blob([[-30, -8], [-42, -46], [-34, -86], [-4, -114], [34, -112], [52, -90], [34, -92], [26, -78], [42, -50], [36, -14], [6, 6]], 7), M.main);
    pen.fill(blob([[-14, -84], [4, -104], [34, -108], [46, -94], [24, -97], [12, -82]], 7), S.soft, { bright: true });
    pen.fill(blob([[-28, -52], [-6, -44], [-4, -30], [-22, -30]], 7), DARK);
    pen.fill(blob([[36, -52], [16, -44], [14, -30], [30, -30]], 7), DARK);
    glowEyes(c, [[-15, -39, 8, 8, 0.35], [25, -39, -7, 8, -0.35]], M.glow);
    pen.fill(blob([[-12, -18], [6, -22], [26, -18], [18, -5 + jaw], [2, -4 + jaw]], 7), DARK);
    teeth(pen, [[-4, -18], [6, -20], [16, -18]], 7);
    if (!small)
      for (const y of [-66, -58])
        pen.stroke(line([[-26, y], [6, y + 7], [32, y]]), S.soft, 3.5);
  } else if (type === 'champion') {
    // Four horns, one for each element, around a split face.
    [[-1, 'earth', 'fire'], [1, 'water', 'air']].forEach(([side, low, high]) => {
      pen.fill(tube([[side * 28, -70], [side * 58, -84], [side * 66, -116], [side * 54, -136]], [22, 18, 11, 3]), ELEMENTS[high].main);
      pen.fill(tube([[side * 36, -46], [side * 66, -48], [side * 82, -70]], [18, 13, 3]), ELEMENTS[low].main);
    });
    pen.fill(blob([[-40, -14], [-48, -56], [-32, -90], [2, -100], [34, -90], [48, -54], [40, -12], [4, 12]], 7), '#4a2c30');
    pen.fill(blob([[-34, -30], [-42, -58], [-28, -86], [-2, -94], [-3, -50]], 7), ELEMENTS.fire.main, { line: 0.6 });
    pen.fill(blob([[36, -30], [42, -58], [30, -86], [6, -94], [7, -50]], 7), ELEMENTS.air.main, { line: 0.6 });
    pen.fill(blob([[-34, -26], [-3, -42], [-2, 4], [-24, -4]], 7), ELEMENTS.earth.main, { line: 0.6 });
    pen.fill(blob([[36, -26], [7, -42], [6, 4], [26, -4]], 7), ELEMENTS.water.main, { line: 0.6 });
    pen.fill(poly([[2, -100], [12, -62], [5, -30], [-5, -30], [-8, -62]]), '#f2c14a', { bright: true });
    pen.fill(poly([[-34, -58], [-6, -44], [-8, -34], [-30, -42]]), DARK);
    pen.fill(poly([[38, -58], [12, -44], [14, -34], [34, -42]]), DARK);
    glowEyes(c, [[-20, -45, 10, 7, 0.42], [26, -45, -9, 7, -0.42]], ['#ffffff', '#ffe9a0', '#ffb52c']);
    pen.fill(blob([[-20, -20], [2, -16], [26, -20], [18, -4 + jaw], [2, 2 + jaw], [-14, -4 + jaw]], 7), DARK);
    teeth(pen, [[-11, -18], [0, -16], [11, -16], [20, -18]], 8);
  } else {
    pen.fill(blob([[4, -78], [-14, -94 + sway(0)], [-4, -112 + sway(0)], [10, -94]]), S.main);
    pen.fill(blob([[4, -78], [18, -98 + sway(1)], [32, -100 + sway(1)], [20, -82]]), S.soft);
    pen.fill(blob([[-32, -16], [-38, -46], [-20, -70], [4, -82], [26, -70], [42, -46], [36, -16], [4, 4]], 7), '#f0c68a');
    pen.fill(blob([[-38, -46], [-20, -70], [4, -82], [26, -70], [42, -46], [22, -54], [4, -44], [-16, -54]], 7), M.main);
    for (const x of [-13, 22]) pen.fill(disc(x, -34, 11, 12), DARK);
    glowEyes(c, [[-12, -34, 6, 7], [23, -34, 6, 7]], ['#ffffff', '#ffe9a0', '#ffb52c'], true);
    pen.fill(blob([[-8, -15], [5, -12], [18, -15], [5, -4]], 7), DARK);
    if (!small) for (const x of [-25, 34]) pen.fill(disc(x, -20, 4.5), M.main, { line: false, rim: 0 });
  }
}

/** 2: open, lively faces, hair made of the element, and an invented people with leaf-shaped ears. */
function openHead(c) {
  const { pen, type, M, S, t, skin, small } = c;
  const sway = (k) => Math.sin(t * 3.2 + k) * 3;
  const k = { bearer: 1.14, champion: 1.2, gatherer: 1.2 }[type] ?? 1.26;
  const j = type === 'bearer' ? 1.14 : 1;
  /** A lock of hair that a wind has curled over at the end. */
  const gust = (x, y, length, lift, width, color, i) => {
    const s = sway(i);
    pen.fill(tube([[x, y], [x - length * 0.45, y - lift * 0.35 + s], [x - length, y - lift + s * 1.5], [x - length * 1.06, y - lift - 15 + s * 1.5], [x - length * 0.84, y - lift - 17 + s * 1.5]], [width, width * 0.92, width * 0.55, width * 0.4, 2]), color);
  };
  const hair = {
    dancer: () => pen.flame(-8, -46, 62, 72, t, [M.glow[1], M.soft, M.main], -32),
    slinger: () => {
      gust(-8, -16, 34, 4, 17, M.main, 3);
      gust(-6, -30, 50, 10, 21, M.soft, 2);
      gust(-4, -42, 58, 20, 13, S.main, 1);
      gust(0, -50, 56, 30, 24, M.soft, 0);
    },
    bearer: () => pen.fill(blob([[-28, -44], [-22, -68], [-2, -78 + sway(0) * 0.4], [18, -70], [28, -46]], 7), M.main),
    spear: () => {
      pen.fill(blob([[-26, -24], [-36, -52], [-20, -80], [10, -96], [40, -88], [46, -72], [26, -78], [20, -58], [0, -50]], 7), M.main);
      pen.fill(tube([[-22, -40], [-38, -20 + sway(0)], [-42, 10 + sway(1)]], [16, 14, 5]), M.main);
      pen.fill(tube([[-40, -4 + sway(1)], [-42, 0 + sway(1)], [-43, 4 + sway(1)]], [12, 13, 11]), S.soft);
    },
    champion: () => FOUR.forEach((name, i) => pen.fill(tube([[6 - i * 7, -56 + i * 6], [-22 - i * 8, -88 + i * 18 + sway(i)], [-56 - i * 5, -88 + i * 30 + sway(i + 1) * 1.6]], [28, 26, 3]), ELEMENTS[name].main)),
    gatherer: () => pen.fill(blob([[-22, -28], [-30, -50], [-46, -56 + sway(0)], [-50, -42 + sway(0)], [-36, -30]], 7), '#7a2a26'),
  }[type];
  pen.at(0, 2, 0, () => {
    hair();
    pen.fill(tube([[0, 6], [2, -4], [3, -10]], [15, 15, 15]), mix(skin, '#301838', 0.3));
    pen.fill(blob([[-23, -34], [-19, -54], [2, -61], [22, -54], [27, -36], [23 * j, -16], [11 * j, 0], [0, 0], [-17 * j, -13]], 6.5), skin);
    if (type === 'spear') pen.fill(blob([[-16, -36], [-30, -48 + sway(1) * 0.4], [-27, -36], [-37, -30 + sway(1) * 0.4], [-27, -26], [-28, -16], [-15, -22]], 9), M.soft);
    else pen.fill(blob([[-15, -34], [-27, -44], [-41, -49], [-34, -33], [-17, -20]], 8), mix(skin, '#8a3040', 0.12));
    if (!small) pen.fill(disc(-22, -20, 4), type === 'champion' ? '#f2c14a' : S.soft, { bright: true, line: 0.7 });

    // Paint is in the main element, with dots in the second.
    const paint = {
      dancer: [[-17, -22], [-8, -17], [-9, -5], [-13, -10]],
      slinger: [[-19, -20], [-7, -17], [-9, -11], [-17, -13]],
      spear: [[-18, -21], [-7, -18], [-12, -13], [-8, -8], [-15, -9]],
    }[type];
    if (paint) {
      pen.fill(blob(paint, 8), M.main, { line: false, bright: true, rim: 0, shade: 0 });
      if (!small) [[21, -16], [16, -13]].forEach(([x, y]) => pen.fill(disc(x, y, 1.9), S.main, { line: false, shade: 0, rim: 0, bright: true }));
    }
    face(c);

    if (type === 'dancer') {
      // The front of the flame, and a leaf band for the quarter of earth.
      pen.fill(tube([[-23, -44], [2, -53], [26, -47]], [8, 9, 7]), S.main);
      pen.flame(2, -51, 32, 30, t + 2, [M.glow[1], M.soft, M.main], -14);
      pen.fill(blob([[-20, -45], [-34, -57 + sway(0)], [-45, -56 + sway(0)], [-36, -45]]), S.soft);
    } else if (type === 'slinger') {
      // A fringe that the wind has pushed aside, and an orange scarf.
      pen.fill(blob([[-24, -34], [-22, -58], [4, -70], [26, -62], [36, -66 + sway(2) * 0.4], [32, -50], [18, -47], [8, -52], [-6, -48], [-15, -36]], 7), M.soft);
      if (!small) pen.stroke(line([[-14, -52], [2, -61], [18, -60]]), M.main, 3.5);
    } else if (type === 'bearer') {
      // A brow of rock and a beard of moss.
      pen.fill(poly([[-27, -41], [-24, -57], [2, -63], [28, -56], [31, -42], [6, -45]]), ROCK);
      pen.stroke(line([[-14, -48], [-4, -55], [6, -50], [16, -55]]), S.glow[1], 4, { glow: true });
      pen.fill(blob([[-23, -22], [-13, -11], [4, -9], [20, -11], [29, -22], [29, 2], [17, 13 + sway(0) * 0.5], [6, 23 + sway(1) * 0.5], [-7, 13], [-21, 2]], 7), M.main);
      pen.fill(tube([[-7, -13], [5, -16], [19, -13]], [4, 8, 4]), M.soft, { line: 0.6 });
      pen.fill(disc(6, 11, 5), S.soft, { bright: true });
    } else if (type === 'spear') {
      pen.fill(blob([[-25, -36], [-24, -58], [0, -68], [26, -58], [30, -47], [18, -51], [4, -50], [-10, -46], [-17, -36]], 7), M.main);
      if (!small) pen.stroke(line([[-16, -54], [0, -62], [18, -58]]), M.soft, 4);
      // A curl of white air.
      pen.fill(tube([[-16, -52], [-34, -62 + sway(2)], [-54, -58 + sway(3)], [-58, -70 + sway(3)], [-47, -72 + sway(3)]], [10, 11, 7, 5, 2]), S.soft);
    } else if (type === 'champion') {
      // A half mask leaves the grin.
      pen.fill(poly([[-27, -26], [-30, -56], [-14, -70], [3, -58], [20, -70], [33, -56], [31, -28], [18, -20], [8, -27], [-6, -20]]), '#f2c14a', { bright: true });
      pen.fill(poly([[-22, -44], [-2, -36], [-4, -27], [-18, -32]]), DARK, { line: 0.6 });
      pen.fill(poly([[29, -44], [12, -36], [13, -27], [26, -32]]), DARK, { line: 0.6 });
      glowEyes(c, [[-11, -35, 8, 6, 0.4], [21, -35, -7, 6, -0.4]], ['#ffffff', '#fff0b8', '#ffa928']);
      [['earth', -1], ['water', 1]].forEach(([name, side]) => pen.fill(tube([[3 + side * 21, -58], [3 + side * 38, -76], [3 + side * 33, -100]], [14, 11, 2]), ELEMENTS[name].soft));
      pen.fill(poly([[3, -58], [-4, -72], [3, -92], [10, -72]]), ELEMENTS.fire.soft);
    } else {
      pen.fill(blob([[-26, -40], [-20, -62], [4, -68], [26, -58], [29, -44], [2, -51]], 7), M.main);
      if (!small) [[-10, -56], [4, -59], [17, -55]].forEach(([x, y]) => pen.fill(disc(x, y, 2.6), S.soft, { line: false, bright: true }));
    }
    if (type === 'slinger') {
      pen.fill(tube([[-12, 2], [-32, 4 + sway(2)], [-52, -4 + sway(3) * 1.4]], [10, 10, 2]), S.main);
      pen.fill(tube([[-13, 1], [3, 6], [17, 0]], [9, 12, 9]), S.main);
    }
  }, k);
}

function face(c) {
  const { pen, type, M, S, pose, skin, small } = c;
  const mean = type !== 'gatherer';
  const flat = { line: false, rim: 0, shade: 0, bright: true };
  const lid = '#2a1426';
  if (type !== 'champion') {
    const iris = { dancer: '#f0641e', slinger: '#e08a2a', bearer: S.main, spear: '#1f8fd6', gatherer: '#c4622a' }[type];
    [[-4, -31, 9.5, 1], [19, -31, 7.4, -1]].forEach(([x, y, w, inward]) => {
      const at = (points) => points.map(([px, py]) => [x + px * w * inward, y + py * 10]);
      if (pose.blink) return pen.stroke(line(at([[-1, 0], [0, 0.45], [0.95, 0.2]])), lid, 3.4);
      const white = blob(at(mean ? [[-1, -0.35], [-0.2, -0.62], [0.95, -0.02], [0.72, 0.68], [-0.2, 0.85], [-0.92, 0.4]] : [[-0.9, -0.2], [-0.1, -1], [0.85, -0.2], [0.7, 0.65], [-0.1, 0.95], [-0.85, 0.5]]), 7);
      pen.fill(white, '#fffaf2', flat);
      pen.g.save();
      pen.g.clip(white);
      pen.fill(disc(x + 2.4, y + 1.4, w * 0.6, 7), mix(iris, lid, 0.3), flat);
      pen.fill(disc(x + 2.6, y + 2.4, w * 0.5, 5.6), iris, flat);
      pen.fill(disc(x + 2.8, y + 1.2, w * 0.27, 3.6), lid, flat);
      pen.g.restore();
      if (!small) pen.fill(disc(x + 0.6, y - 1.4, 1.7), '#ffffff', { line: false, glow: true });
      pen.stroke(line(at(mean ? [[-1.12, -0.42], [-0.2, -0.68], [1, -0.02]] : [[-1, -0.3], [-0.5, -0.85], [0.1, -1], [0.85, -0.4]])), lid, 3);
      // Brows do most of the acting.
      const drop = mean ? (pose.angry ? 0.32 : 0.12) : -0.3;
      pen.fill(tube(at([[-1.25, -1.15 + drop * 0.3], [-0.1, -1.32 + drop], [1.05, -0.72 + drop]]), [3, 6.5, 5]), type === 'gatherer' ? '#7a2a26' : type === 'dancer' ? '#a5281c' : M.deep, { line: 0.3, rim: 0, shade: 0 });
    });
  }
  pen.stroke(line([[13, -23], [15.5, -19.5], [11.5, -18]]), mix(skin, '#5a1c30', 0.5), 2.4);
  if (type === 'bearer') return;
  if (pose.angry) {
    // A battle cry.
    pen.fill(blob([[0, -13], [9, -14], [20, -13], [16, -3], [8, -1], [3, -4]], 7), '#4a0f22', { line: 0.7, rim: 0, shade: 0 });
    pen.fill(poly([[2, -12.5], [18, -12.5], [16, -9.6], [4, -9.6]]), '#fff6e2', flat);
    pen.fill(blob([[5, -4.5], [9, -6.5], [14, -4.5], [9, -2.2]], 7), '#d9566a', flat);
  } else if (mean) {
    // A smirk, with one sharp tooth showing.
    pen.stroke(line([[3, -9.5], [9, -8], [15, -9.4], [19, -12.5]]), lid, 2.6);
    pen.fill(poly([[13.4, -9.4], [17, -10.8], [16, -5.8]]), '#fff6e2', { ...flat, line: 0.3 });
  } else {
    pen.fill(blob([[3, -12], [10, -11], [18, -13], [14, -6], [8, -5]], 7), '#4a0f22', { line: 0.5, rim: 0, shade: 0 });
    pen.fill(poly([[5, -11.4], [16, -11.8], [14.5, -9.4], [6, -9]]), '#fff6e2', flat);
  }
}

/** Big round eyes under a heavy brow. They narrow to slits for the blow. */
function roundEyes(c, colors) {
  const { pen, pose, style } = c;
  const k = style.eyes ?? 1;
  const eyes = [[2, -19, 7.4 * k, 8 * k], [21, -19, 6 * k, 7.6 * k]];
  if (pose.blink) return;
  if (pose.angry) return glowEyes(c, [[2, -19, 9 * k, 5.5 * k, 0.32], [21, -19, -8 * k, 5.5 * k, -0.32]], colors);
  glowEyes(c, eyes, colors, true);
  // The brow cuts off the top at a slant, and a glint keeps them lively.
  pen.fill(poly([[-11, -37], [35, -37], [32, -29], [12, -20], [-9, -29]]), '#08060f', { glow: true, line: false });
  if (!pen.small) eyes.forEach(([x, y]) => pen.fill(disc(x + 2.6, y - 1, 1.7), '#ffffff', { glow: true, line: false }));
}

/** A fierce face under the hood: eyes still glow, but you can see the scowl. */
function hoodedFace(c) {
  const { pen, type, M, S, skin, pose } = c;
  const plain = { line: false, rim: 0, shade: 0 };
  const face = blob([[-15, -4], [-14, -30], [6, -40], [28, -32], [28, -14], [15, 3], [4, 4]], 7);
  pen.fill(face, skin);
  pen.g.save();
  pen.g.clip(face);
  // The hood's shadow falls across the brow.
  pen.fill(blob([[-20, -44], [36, -44], [34, -19], [10, -15], [-18, -18]], 7), mix(skin, '#1a0f26', 0.72), plain);
  pen.fill(poly([[-14, -12], [0, -9], [-3, 4], [-10, 2]]), M.main, plain);
  pen.g.restore();
  roundEyes(c, type === 'slinger' || type === 'bearer' ? S.glow : M.glow);
  if (pose.angry) {
    pen.fill(blob([[5, -10], [13, -11], [22, -10], [18, -1], [9, -1]], 7), '#3d0f1a', { ...plain, line: 0.6 });
    pen.fill(poly([[7, -9.5], [20, -9.5], [18, -6.5], [9, -6.5]]), '#fff6e2', { ...plain, bright: true });
  } else {
    pen.stroke(line([[6, -5], [12, -6.5], [20, -4.5]]), '#2a1426', 2.6);
    pen.fill(poly([[15, -6], [18.5, -5.4], [17, -1]]), '#fff6e2', { ...plain, bright: true });
  }
}

/** 3: a hunter under the hide of an invented beast. Only the eyes show. */
function hoodHead(c) {
  const { pen, style, type, M, S, t, pose, small } = c;
  const bone = style.hood === 'bone';
  const big = style.eyes ?? 1;
  const sway = (k) => Math.sin(t * 2.8 + k) * 3;
  const gape = pose.angry * 7;
  const hood = (points, color = M.main) => pen.fill(blob(points, 7), bone ? mix(BONE, color, 0.14) : color);
  const shadow = () => {
    if (style.face) return hoodedFace(c);
    pen.fill(blob([[-16, -4], [-14, -30], [6, -40], [28, -32], [30, -12 + gape * 0.5], [14, 4]], 7), '#08060f', { shade: 0, rim: 0, glow: true, line: false });
    const colors = type === 'slinger' || type === 'bearer' ? S.glow : type === 'champion' ? ['#ffffff', '#fff0b8', '#ffa928'] : M.glow;
    if (style.trails && !pose.blink) {
      // Light streams from the eyes, further when it strikes.
      const far = pose.angry ? 1.7 : 1;
      [[0, -21, 5], [20, -22, 4]].forEach(([x, y, w], i) => pen.fill(tube([[x, y], [x - 24 * far, y - 9 + sway(i)], [x - 50 * far, y - 13 + sway(i + 1) * 2]], [w, w * 0.8, 0.8]), colors[1], { glow: true, line: false }));
    }
    if (style.round) return roundEyes(c, colors);
    glowEyes(c, [[3, -20, 7.5 * big, 5.5 * big, 0.32], [21, -20, -6.5 * big, 5.5 * big, -0.32]], type === 'slinger' ? S.glow : type === 'bearer' ? S.glow : type === 'champion' ? ['#ffffff', '#fff0b8', '#ffa928'] : M.glow);
  };
  if (type === 'dancer') {
    pen.flame(-22, -40, 46, 52, t, M.glow, -26);
    hood([[-26, 2], [-34, -34], [-22, -58], [6, -66], [34, -54], [50, -38 - gape], [36, -30 - gape * 0.6], [24, -34], [-6, -36], [-10, 2]]);
    [[-16, -56, -26, -92], [10, -62, 10, -96]].forEach(([x, y, tx, ty], i) => pen.fill(poly([[x - 10, y + 5], [tx + sway(i) * 0.5, ty], [x + 12, y - 2]]), i ? M.main : M.deep));
    shadow();
    teeth(pen, [[24, -34 - gape * 0.4], [33, -34 - gape * 0.6], [41, -36 - gape * 0.8]], 9);
    pen.stroke(line([[20, -50], [32, -46]]), S.glow[1], 4, { glow: true });
  } else if (type === 'slinger') {
    [0, 1, 2, 3].forEach((i) => pen.fill(tube([[-14, -54 + i * 6], [-42, -78 + i * 14 + sway(i)], [-74 + i * 6, -88 + i * 22 + sway(i + 1) * 1.6]], [12, 13, 2]), i === 1 ? S.main : M.main));
    hood([[-24, 2], [-32, -34], [-18, -60], [8, -64], [30, -52], [28, -36], [-6, -36], [-10, 2]]);
    shadow();
    pen.fill(poly([[16, -60], [38, -54], [92, -30 - gape], [40, -36], [20, -38]]), S.soft);
    if (pose.angry)
      pen.fill(poly([[26, -30], [70, -20], [30, -20]]), S.main);
    pen.stroke(line([[22, -50], [32, -49]]), S.glow[0], 5, { glow: true });
  } else if (type === 'bearer') {
    [[-1], [1]].forEach(([side]) => pen.fill(tube([[4 + side * 24, -54], [4 + side * 58, -58], [4 + side * 64, -92]], [20, 16, 3]), BONE));
    hood([[-38, 4], [-42, -36], [-26, -64], [4, -70], [36, -62], [50, -38 - gape * 0.6], [34, -30], [-10, -36], [-20, 4]], ROCK);
    hood([[-44, -28], [-28, -68], [4, -76], [38, -66], [22, -58], [4, -62], [-16, -52], [-26, -32]]);
    shadow();
    teeth(pen, [[8, -36], [22, -35], [36, -32]], 11);
    pen.stroke(line([[14, -56], [26, -50], [38, -52]]), S.glow[1], 4, { glow: true });
  } else if (type === 'spear') {
    pen.fill(blob([[-22, -30], [-46, -62 + sway(0)], [-26, -74], [-20, -104 + sway(1)], [2, -84], [26, -98 + sway(2)], [24, -60]], 9), S.main);
    hood([[-24, 2], [-32, -34], [-18, -60], [8, -68], [34, -58], [52, -42 - gape], [34, -32], [-6, -36], [-10, 2]]);
    shadow();
    [0, 1].forEach((i) => pen.fill(tube([[44, -42 - gape], [58, -30 + i * 8 + sway(i)], [66 - i * 10, -8 + sway(i + 1)]], [5, 4, 1.5]), S.soft));
    teeth(pen, [[24, -34], [32, -35 - gape * 0.4], [40, -38 - gape * 0.7]], 7);
    pen.stroke(line([[18, -52], [30, -50]]), M.glow[1], 4, { glow: true });
  } else if (type === 'champion') {
    [[-1, 'earth', 'fire'], [1, 'water', 'air']].forEach(([side, low, high]) => {
      const points = (a) => a.map(([x, y]) => [4 + side * x, y]);
      pen.fill(tube(points([[16, -58], [40, -88], [32, -124], [48, -144]]), [16, 13, 9, 2]), BONE);
      pen.fill(tube(points([[38, -94], [62, -102], [70, -124]]), [10, 8, 2]), BONE);
      pen.fill(disc(4 + side * 48, -145, 7), ELEMENTS[high].glow[1], { glow: true });
      pen.fill(disc(4 + side * 70, -125, 6), ELEMENTS[low].glow[1], { glow: true });
    });
    hood([[-28, 4], [-36, -34], [-24, -62], [6, -72], [38, -60], [56, -40 - gape], [36, -31], [-6, -37], [-12, 4]], '#a8485e');
    shadow();
    teeth(pen, [[22, -34], [32, -34 - gape * 0.3], [42, -36 - gape * 0.7]], 10);
    FOUR.forEach((name, i) => pen.stroke(line([[-20 + i * 14, -54 - i * 2], [-12 + i * 14, -60 - (i % 2) * 2]]), ELEMENTS[name].glow[1], 4.5, { glow: true }));
  } else {
    hood([[-22, 2], [-28, -30], [-14, -52], [8, -56], [32, -44], [38, -32], [24, -30], [-4, -34], [-8, 2]], HIDE);
    [[-12, -50], [14, -53]].forEach(([x, y], i) => pen.fill(disc(x + sway(i) * 0.3, y - 5, 9, 11), i ? HIDE : '#6b4030'));
    shadow();
    if (!small)
      pen.stroke(line([[-18, -20], [-12, -34]]), M.glow[1], 3.5, { glow: true });
  }
  if (bone && type !== 'gatherer') {
    const y = type === 'champion' ? -53 : type === 'bearer' ? -52 : -49;
    pen.fill(poly([[17, y - 6], [33, y + 1], [28, y + 8], [18, y + 6]]), '#0b0713', { line: false, glow: true });
    pen.fill(disc(24, y + 2.5, 3.2), type === 'champion' ? '#ffb52c' : M.glow[1], { line: false, glow: true });
  }
}
