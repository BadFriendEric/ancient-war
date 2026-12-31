// Three new versions of the Ember Dancer at level 1. They use the poses of the game, so they move the same way, but
// cloth, ears and jaws follow a little later.
import { clamp, reach } from '../../src/render/drawings/draw.ts';
import { BUILDS } from '../../src/render/drawings/drawFigure.ts';
import { poseOf } from '../../src/render/drawings/poses.ts';
import {
  blob,
  Brush,
  curve,
  DARK,
  disc,
  furry,
  GLOW,
  luck,
  mix,
  poly,
  TAU,
  tube,
} from './brush.js';

const SECONDS = { idle: 2, walk: 1, attack: 1 };
const FIRE = '#e4482a';
const [BONE, OLD_BONE] = ['#fdf3dc', '#d9b483'];

/** Where everything is at one moment. */
function skeleton(action, phase, build) {
  const time = phase * SECONDS[action];
  const pose = poseOf('melee', action, phase, time);
  const b = { ...BUILDS.melee, scale: 0.9, ...build };
  const lean = pose.lean + (b.hunch ?? 0);
  const hip = [pose.x * b.leg * 0.9, -b.leg * pose.crouch * (b.low ?? 1) - b.foot * 0.35];
  const local = (x, y) => [
    hip[0] + x * Math.cos(lean) - y * Math.sin(lean),
    hip[1] + x * Math.sin(lean) + y * Math.cos(lean),
  ];
  const chest = local(0, -b.torso * 0.84);
  const arm = (side, [x, y], bend) =>
    reach(
      local(side * b.shoulders * 0.42, -b.torso * 0.84),
      [chest[0] + x * b.arm, chest[1] + y * b.arm],
      b.arm * 0.5,
      bend,
    );
  const leg = (side, foot, lift) =>
    reach(
      local(side * b.hips * 0.26, -2),
      [hip[0] * 0.55 + foot * b.leg * 0.72, lift * b.leg - b.foot * 0.35],
      b.leg * 0.52,
      -1,
    );
  return {
    action,
    phase,
    time,
    pose,
    b,
    lean,
    hip,
    local,
    chest,
    near: arm(-1, pose.near, pose.near[1] < -0.3 ? -1 : 1),
    far: arm(1, pose.far, pose.far[1] < -0.5 ? -1 : 1),
    legs: [leg(-1, pose.feet[0], pose.lift[0]), leg(1, pose.feet[1], pose.lift[1])],
  };
}

/** Everything a version needs to draw itself. `drag` is how far cloth hangs behind. */
function moment(g, action, phase, build) {
  const now = skeleton(action, phase, build);
  const before = (ago) =>
    skeleton(action, action === 'attack' ? Math.max(0, phase - ago) : (phase - ago + 1) % 1, build);
  const old = before(0.09);
  const neck = now.local(0, -now.b.torso);
  const was = old.local(0, -now.b.torso);
  const walking = action === 'walk' ? -13 : 0;
  const drag = [
    clamp((was[0] - neck[0]) * 1.1 + walking, -46, 30),
    clamp((was[1] - neck[1]) * 0.9, -26, 22),
  ];
  const sway = (k) => Math.sin(now.time * TAU * (action === 'idle' ? 0.5 : 1) + k) * 4;
  return { ...now, g, brush: new Brush(g), before, drag, sway };
}

function draw(c, parts) {
  const { g, brush, b, hip, lean, local, pose, near, far, legs } = c;
  g.save();
  g.scale(b.scale, b.scale);
  brush.at(hip, lean, () => parts.behind(c));
  if (c.action === 'attack') trail(c, parts.trail);
  parts.weapon(c, far.end, pose.farTurn, 0.4, true);
  parts.limb(c, far, true, true);
  parts.limb(c, legs[1], true, false);
  parts.limb(c, legs[0], false, false);
  brush.at(hip, lean, () => parts.body(c));
  brush.at(
    local(b.shoulders * 0.05, -b.torso * 0.95),
    lean * 0.45 + pose.head,
    () => parts.head(c),
    b.head ?? 1.26,
  );
  parts.weapon(c, near.end, pose.nearTurn, 0, false);
  parts.limb(c, near, false, true);
  g.restore();
}

/** The path of the fire during a blow: where the clubs really were a moment ago. */
function trail({ brush, before, pose }, { long = 58, size = 1 } = {}) {
  const p = clamp((pose.phase - 0.36) / 0.3);
  if (p <= 0 || p >= 1) return;
  const power = Math.sin(p * Math.PI) ** 0.7;
  for (const [hand, turn] of [
    ['near', 'nearTurn'],
    ['far', 'farTurn'],
  ]) {
    const path = Array.from({ length: 10 }, (_, i) => {
      const old = before((i / 9) * 0.15);
      const [x, y] = old[hand].end;
      const a = old.pose[turn];
      return [x + Math.cos(a) * long, y + Math.sin(a) * long];
    });
    [
      [36, GLOW[2]],
      [22, GLOW[1]],
      [9, GLOW[0]],
    ].forEach(([w, color]) => {
      brush.fill(
        tube(
          path,
          path.map((_, i) =>
            Math.max(0.5, w * size * power * Math.sin(Math.PI * (0.1 + 0.9 * (i / 9)) ** 0.6)),
          ),
        ),
        color,
        { glow: true },
      );
    });
  }
}

const between = ([ax, ay], [bx, by], k) => [ax + (bx - ax) * k, ay + (by - ay) * k];
const shaded = (isFar, color) => (isFar ? mix(color, '#241035', 0.38) : color);

/** Skull seen from the side, in the space of the head. `gape` lifts its nose. */
function skull(brush, { gape = 0, crack = '#a87c52', marks = null, socket = null }) {
  const up = (x) => (gape * Math.max(0, x)) / 60;
  const at = (list) => list.map(([x, y]) => [x, y - up(x)]);
  const teeth = [
    [24, -34, 4, 10],
    [34, -33, 4.4, 14],
    [45, -33, 3.8, 10],
    [54, -33, 3.6, 9],
    [66, -34, 5, 23],
  ];
  for (const [x, y, w, long] of teeth) brush.fang(x, y - up(x), w, long);
  brush.fill(
    blob(
      at([
        [-18, -42],
        [-15, -60],
        [2, -73],
        [24, -72],
        [38, -62],
        [52, -56],
        [68, -53],
        [78, -46],
        [77, -36],
        [66, -31],
        [46, -32],
        [30, -29],
        [18, -33],
        [2, -35],
      ]),
      7,
    ),
    BONE,
    {
      to: OLD_BONE,
      axis: [10, -70, 0, -28],
      shade: 0.3,
      inside: () => {
        // The cheek, a line where the plates of the skull meet, and cracks.
        brush.fill(
          blob(
            at([
              [-10, -38],
              [14, -43],
              [38, -40],
              [60, -39],
              [44, -32],
              [10, -30],
            ]),
            7,
          ),
          OLD_BONE,
          { glow: true },
        );
        for (const p of [
          [
            [-2, -70],
            [0, -62],
            [-6, -56],
            [-2, -50],
          ],
          [
            [40, -60],
            [44, -54],
            [41, -50],
          ],
          [
            [0, -62],
            [5, -59],
          ],
        ])
          brush.stroke(at(p), marks ?? crack, marks ? 2.6 : 1.7, marks ? 1 : 0.8);
        if (marks)
          for (const p of [
            [
              [50, -55],
              [56, -48],
              [62, -53],
              [68, -46],
            ],
            [
              [8, -71],
              [14, -64],
              [20, -71],
            ],
          ])
            brush.stroke(at(p), marks, 2.6);
      },
    },
  );
  brush.fill(
    blob(
      at([
        [9, -54],
        [18, -62],
        [31, -57],
        [34, -49],
        [24, -43],
        [12, -45],
      ]),
      7,
    ),
    DARK,
    { glow: true },
  );
  if (socket) brush.fill(disc(23, -51 - up(23), 4), socket, { glow: true });
  // A heavy brow over the eye, and the nose.
  brush.fill(
    poly(
      at([
        [4, -58],
        [18, -67],
        [36, -58],
        [35, -53],
        [19, -60],
      ]),
    ),
    BONE,
    { shade: 0.2, size: 0.5 },
  );
  brush.fill(
    poly(
      at([
        [68, -49],
        [75, -45],
        [70, -41],
      ]),
    ),
    DARK,
    { glow: true },
  );
}

function ear(brush, [x, y], [tx, ty], w, color, inner, bend) {
  const mid = [(x + tx) / 2 + bend, (y + ty) / 2];
  brush.fill(
    blob(
      [
        [x - w, y + 6],
        [mid[0] - w * 0.75, mid[1]],
        [tx, ty],
        [mid[0] + w * 0.7, mid[1]],
        [x + w, y],
      ],
      9,
    ),
    color,
  );
  brush.fill(
    blob(
      [
        [x - w * 0.35, y],
        [mid[0] - w * 0.15, mid[1] + 2],
        [tx, ty + 9],
        [mid[0] + w * 0.45, mid[1] + 3],
        [x + w * 0.6, y - 2],
      ],
      9,
    ),
    inner,
    { glow: true },
  );
}

const FACE = [
  [-16, -4],
  [-14, -30],
  [6, -40],
  [28, -34],
  [30, -12],
  [14, 4],
];
const face = (gape) =>
  blob(
    FACE.map(([x, y]) => [x, y > -15 ? y + gape * 0.5 : y]),
    7,
  );

/** A club with a burning end. */
function club(
  { brush, pose, time },
  [x, y],
  turn,
  k,
  { long = 36, w = 30, h = 46, wood = '#8f5a34', wrap = '#8fb94a', studs = false, coal = false },
) {
  brush.at([x, y], turn, () => {
    brush.fill(
      tube(
        [
          [-15, 0],
          [long * 0.4, 0],
          [long, 0],
        ],
        [7, 8.5, 17],
      ),
      wood,
      { size: 0.5 },
    );
    for (const q of [0.42, 0.54, 0.66])
      brush.fill(
        tube(
          [
            [long * q, -6 - q * 3],
            [long * q + 2.5, 6 + q * 3],
          ],
          [4.4, 4.4],
        ),
        wrap,
        { size: 0.3 },
      );
    if (studs)
      for (const [q, s] of [
        [0.78, -1],
        [0.98, -1],
        [0.78, 1],
        [0.98, 1],
      ])
        brush.fill(
          poly([
            [long * q - 4, s * 6],
            [long * q + 4, s * 7],
            [long * q + 5, s * 17],
          ]),
          BONE,
          { size: 0.3 },
        );
    if (coal)
      brush.fill(disc(long, 0, 11, 10), '#3a1a22', {
        size: 0.4,
        inside: () =>
          brush.stroke(
            [
              [long - 8, -3],
              [long, 2],
              [long + 6, -5],
            ],
            GLOW[1],
            3,
          ),
      });
  });
  const lean = pose.action === 'attack' ? -Math.cos(turn) * 26 : pose.action === 'walk' ? -20 : -8;
  brush.fire(x + Math.cos(turn) * long, y + Math.sin(turn) * long + 12, w, h, time + k, lean);
}

// ---------- A: the same hunter, made with more care ----------
const crafted = {
  trail: {},
  behind({ brush, b, drag: [dx, dy], sway }) {
    const h = b.torso;
    // The hide of the beast, torn at the bottom.
    const at = (x, y, k) => [x + dx * k + sway(k * 3) * k, y + dy * k];
    brush.fill(
      blob(
        [
          [8, -h],
          [-16, -h * 1.02],
          [-34, -h * 0.72],
          at(-42, -14, 0.5),
          at(-56, 22, 1),
          at(-42, 15, 0.95),
          at(-36, 34, 1.05),
          at(-25, 18, 0.9),
          at(-14, 32, 0.95),
          at(-6, 14, 0.7),
          [8, -10],
        ],
        9,
      ),
      '#c63a24',
      {
        to: '#6e1c26',
        axis: [0, -h, -14, 34],
        inside: () => {
          brush.stroke([[-14, -h], at(-24, -12, 0.5), at(-30, 24, 1)], '#4f1520', 3, 0.6);
          brush.stroke([[-2, -h], at(-8, -10, 0.5), at(-13, 24, 0.95)], '#4f1520', 3, 0.6);
        },
      },
    );
  },
  limb({ brush, b }, { from, joint, end }, isFar, isArm) {
    const w = b.limb;
    const on = (k) => between(joint, end, k);
    if (isArm) {
      brush.fill(
        tube([from, joint, end], [w * 1.25, w * 1.05, w * 0.85]),
        shaded(isFar, '#8a2527'),
        { size: 0.6 },
      );
      brush.fill(
        tube([on(0.22), on(0.5), on(0.84)], [w * 1.2, w * 1.4, w * 1.1]),
        shaded(isFar, FIRE),
        { size: 0.6 },
      );
      for (const k of [0.34, 0.68])
        brush.fill(tube([on(k), on(k + 0.05)], [w * 1.45, w * 1.4]), shaded(isFar, '#8fb94a'), {
          size: 0.3,
        });
      brush.fill(disc(...end, b.hand * 1.05), shaded(isFar, '#6e1d25'), { size: 0.5 });
      return;
    }
    const [f, [x, y]] = [b.foot, end];
    brush.fill(tube([from, joint, end], [w * 1.55, w * 1.15, w * 0.85]), shaded(isFar, '#5a4460'), {
      size: 0.6,
    });
    brush.fill(
      blob([
        [x - f * 0.5, y + f * 0.35],
        [x - f * 0.55, y - f * 0.4],
        [x + f * 0.1, y - f * 0.48],
        [x + f * 0.9, y - f * 0.05],
        [x + f * 0.95, y + f * 0.35],
      ]),
      shaded(isFar, '#9a6240'),
      { size: 0.5 },
    );
    // Wrapped up to the knee.
    for (const [k, color] of [
      [0.42, '#c99a63'],
      [0.6, '#c99a63'],
      [0.78, isFar ? FIRE : '#a9d45a'],
    ])
      brush.fill(tube([on(k), on(k + 0.07)], [w * 1.25, w * 1.15]), shaded(isFar, color), {
        size: 0.3,
      });
  },
  body({ brush, b, drag: [dx], sway, pose }) {
    const { torso: h, shoulders: sw, hips: hw } = b;
    brush.fill(
      blob(
        [
          [-hw * 0.5, 2],
          [-hw * 0.46, -h * 0.34],
          [-sw * 0.46, -h * 0.8],
          [-sw * 0.24, -h],
          [sw * 0.26, -h],
          [sw * 0.48, -h * 0.8],
          [hw * 0.5, -h * 0.34],
          [hw * 0.55, 2],
        ],
        7,
      ),
      '#8a2527',
      { to: '#5c1a26', axis: [0, -h, 0, 0] },
    );
    // Strips of hide and leaf around the hips.
    [
      [-13, '#b5341f', 33],
      [13, '#b5341f', 31],
      [-6.5, '#7da63f', 27],
      [7, '#7da63f', 26],
      [0, FIRE, 38],
    ].forEach(([x, color, long], i) => {
      const s = dx * 0.35 + sway(i) * 0.7 - pose.lean * 12;
      brush.fill(
        blob(
          [
            [x - 5, -4],
            [x + 5, -4],
            [x + 6.5 + s * 0.7, long * 0.6],
            [x + s * 1.2, long],
            [x - 6 + s * 0.7, long * 0.62],
          ],
          8,
        ),
        color,
        { size: 0.5 },
      );
    });
    brush.fill(
      tube(
        [
          [-hw * 0.6, -5],
          [0, -1],
          [hw * 0.62, -5],
        ],
        [10, 11, 10],
      ),
      '#8a5638',
      { size: 0.5 },
    );
    brush.fill(disc(3, -1, 6.5, 6), BONE, { size: 0.4 });
    // Two rows of pointed hides on the shoulders, and a string of teeth.
    const row = (count, wide, top, long, colors) => {
      for (let i = 0; i < count; i++) {
        const q = i / (count - 1) - 0.5;
        const [x, y] = [q * wide, top + Math.abs(q) * 14];
        const s = dx * 0.14 + sway(i) * 0.35 + q * 9;
        brush.fill(
          blob(
            [
              [x - 7, y - 5],
              [x + 7, y - 5],
              [x + 7 + s * 0.4, y + long * 0.5],
              [x + s, y + long],
              [x - 7 + s * 0.4, y + long * 0.5],
            ],
            8,
          ),
          colors[i % colors.length],
          { size: 0.45 },
        );
      }
    };
    row(6, sw * 1.34, -h * 0.84, 27, ['#a42c22', '#b5341f']);
    row(5, sw * 1.02, -h * 0.98, 21, [FIRE, '#f0603a']);
    brush.stroke(
      curve([
        [-sw * 0.4, -h * 0.98],
        [0, -h * 0.78],
        [sw * 0.42, -h * 0.98],
      ]),
      '#a9d45a',
      3.4,
    );
    for (const q of [-0.22, 0, 0.22])
      brush.fang(q * sw + 1, -h * (0.8 + Math.abs(q) * 0.35), 3, 9, 0);
  },
  head({ brush, pose, drag: [dx, dy], sway }) {
    const gape = pose.angry ? 8 : 0;
    ear(
      brush,
      [-15, -50],
      [-33 + dx * 0.3 + sway(0) * 0.4, -92 + dy * 0.2],
      12,
      '#a42c22',
      '#4f1520',
      -3,
    );
    ear(brush, [9, -58], [5 + dx * 0.3 + sway(1) * 0.4, -103 + dy * 0.2], 13, FIRE, '#6e1c26', 2);
    brush.fill(
      blob(
        [
          [-24, 6],
          [-36, -28],
          [-26, -56],
          [4, -66],
          [30, -50],
          [26, -30],
          [30, -8],
          [10, 7],
        ],
        7,
      ),
      FIRE,
      {
        to: '#a42c22',
        axis: [8, -60, -22, 4],
        inside: () => {
          for (const p of [
            [
              [-10, -60],
              [-24, -34],
              [-18, 4],
            ],
            [
              [-2, -56],
              [-15, -34],
              [-13, 2],
            ],
          ])
            brush.stroke(curve(p), '#7c1f22', 2.6, 0.7);
        },
      },
    );
    brush.fill(face(gape), DARK, { glow: true });
    brush.eyes(
      [
        [2, -17, 10],
        [21, -17, -9],
      ],
      pose.angry ? 10 : 8.5,
    );
    skull(brush, { gape });
  },
  weapon: (c, end, turn, k) => club(c, end, turn, k, {}),
};

// ---------- B: it wears the whole beast ----------
const wild = {
  trail: { size: 1.15 },
  behind({ brush, b, drag: [dx, dy], sway }) {
    const h = b.torso;
    const at = (x, y, k) => [x + dx * k + sway(k * 3) * k, y + dy * k];
    // Its tail.
    const tail = [[-14, -8], at(-40, 10, 0.5), at(-66, 0, 1), at(-84, -24, 1.35)];
    brush.fill(tube(tail, [16, 19, 21, 3]), '#a8321f', {
      inside: () => brush.fill(tube(tail.slice(2), [30, 14]), '#ffb45a', { glow: true }),
    });
    // The pelt.
    brush.fill(
      furry(
        [
          [14, -h * 1.05],
          [-6, -4],
          at(-12, 18, 0.7),
          at(-34, 26, 1),
          at(-50, 10, 0.9),
          at(-46, -22, 0.5),
          [-36, -h * 0.9],
          [-12, -h * 1.2],
        ].reverse(),
        11,
        [-0.4, 0.5],
      ),
      '#c13c22',
      { to: '#5e1a26', axis: [0, -h, -20, 34] },
    );
  },
  limb({ brush, b }, { from, joint, end }, isFar, isArm) {
    const w = b.limb;
    const on = (k) => between(joint, end, k);
    const [x, y] = end;
    if (isArm) {
      brush.fill(tube([from, joint, end], [w * 1.35, w * 1.15, w]), shaded(isFar, '#5c2230'), {
        size: 0.6,
      });
      // Fur on the forearm, and claws.
      const [a, m, z] = [on(0.05), on(0.45), on(0.86)];
      const [dx, dy] = [(z[1] - a[1]) * 0.28, -(z[0] - a[0]) * 0.28];
      brush.fill(
        furry(
          [
            [a[0] + dx, a[1] + dy],
            [m[0] + dx, m[1] + dy],
            [z[0] + dx * 0.7, z[1] + dy * 0.7],
            [z[0] - dx * 0.7, z[1] - dy * 0.7],
            [m[0] - dx, m[1] - dy],
            [a[0] - dx, a[1] - dy],
          ].reverse(),
          5,
          [0, 0],
          2,
        ),
        shaded(isFar, '#cf4526'),
        { size: 0.5 },
      );
      brush.fill(disc(x, y, b.hand * 1.2), shaded(isFar, '#4a1c2a'), { size: 0.5 });
      return;
    }
    const f = b.foot * 1.15;
    brush.fill(tube([from, joint, end], [w * 1.7, w * 1.25, w * 0.9]), shaded(isFar, '#4c3450'), {
      size: 0.6,
    });
    brush.fill(
      blob([
        [x - f * 0.55, y + f * 0.3],
        [x - f * 0.55, y - f * 0.4],
        [x + f * 0.1, y - f * 0.5],
        [x + f * 0.85, y - f * 0.1],
        [x + f * 0.9, y + f * 0.3],
      ]),
      shaded(isFar, '#a8371f'),
      { size: 0.5 },
    );
    for (const k of [0.45, 0.72, 0.96])
      brush.fill(
        poly([
          [x + f * k - 3, y],
          [x + f * k + 3, y],
          [x + f * k + 5, y + f * 0.36],
        ]),
        shaded(isFar, BONE),
        { size: 0.3 },
      );
    const [a, z] = [on(0.4), on(0.8)];
    brush.fill(
      furry(
        [
          [a[0] + 8, a[1]],
          [z[0] + 7, z[1]],
          [z[0] - 7, z[1]],
          [a[0] - 8, a[1]],
        ],
        5,
        [0, 0.8],
        2,
      ),
      shaded(isFar, '#cf4526'),
      { size: 0.5 },
    );
  },
  body({ brush, b, drag: [dx], sway, pose }) {
    const { torso: h, shoulders: sw, hips: hw } = b;
    brush.fill(
      blob(
        [
          [-hw * 0.55, 2],
          [-hw * 0.5, -h * 0.34],
          [-sw * 0.5, -h * 0.8],
          [-sw * 0.24, -h],
          [sw * 0.26, -h],
          [sw * 0.5, -h * 0.8],
          [hw * 0.52, -h * 0.34],
          [hw * 0.6, 2],
        ],
        7,
      ),
      '#5c2230',
      { to: '#3c1a2c', axis: [0, -h, 0, 0] },
    );
    for (const y of [0.3, 0.44, 0.58])
      brush.stroke(
        [
          [-7, -h * y],
          [2, -h * (y - 0.05)],
          [11, -h * y],
        ],
        '#f0c48c',
        3.4,
        0.85,
      );
    [
      [-12, '#a8321f', 29],
      [12, '#a8321f', 28],
      [0, '#7da63f', 34],
    ].forEach(([x, color, long], i) => {
      const s = dx * 0.35 + sway(i) * 0.7 - pose.lean * 12;
      brush.fill(
        blob(
          [
            [x - 8, -5],
            [x + 8, -5],
            [x + 9 + s * 0.7, long * 0.6],
            [x + s * 1.2, long],
            [x - 9 + s * 0.7, long * 0.6],
          ],
          8,
        ),
        color,
        { size: 0.6 },
      );
    });
    brush.fill(
      tube(
        [
          [-hw * 0.6, -5],
          [0, -1],
          [hw * 0.62, -5],
        ],
        [9, 10, 9],
      ),
      '#f0c48c',
      { size: 0.5 },
    );
    // A thick ruff of fur.
    const s = dx * 0.12 + sway(1) * 0.3;
    brush.fill(
      furry(
        [
          [-sw * 0.78 + s, -h * 0.62],
          [-sw * 0.5, -h * 1.02],
          [0, -h * 1.16],
          [sw * 0.5, -h * 1.02],
          [sw * 0.76 + s, -h * 0.66],
          [sw * 0.34, -h * 0.5],
          [0, -h * 0.4],
          [-sw * 0.4, -h * 0.46],
        ],
        13,
        [-0.1, 0.55],
      ),
      '#d84a28',
      {
        to: '#8a2622',
        axis: [6, -h * 1.1, -8, -h * 0.4],
        inside: () => {
          for (let i = 0; i < 9; i++) {
            const x = (i / 8 - 0.5) * sw * 1.3;
            brush.stroke(
              [
                [x, -h * (0.92 - luck(i) * 0.2)],
                [x + x * 0.14 - 2, -h * (0.66 - luck(i) * 0.16)],
              ],
              i % 2 ? '#ff9a4a' : '#7c1f22',
              3,
              0.8,
            );
          }
        },
      },
    );
  },
  head({ brush, pose, drag: [dx, dy], sway }) {
    const gape = pose.angry ? 13 : 0;
    ear(
      brush,
      [-20, -50],
      [-46 + dx * 0.35 + sway(0) * 0.4, -86 + dy * 0.2],
      14,
      '#a8321f',
      '#4a1420',
      -4,
    );
    ear(
      brush,
      [2, -62],
      [-9 + dx * 0.35 + sway(1) * 0.4, -106 + dy * 0.2],
      15,
      '#d84a28',
      '#ffb45a',
      2,
    );
    brush.fill(
      furry(
        [
          [-22, 10],
          [-40, -20],
          [-36, -52],
          [-6, -70],
          [26, -56],
          [26, -30],
          [24, 0],
          [4, 12],
        ],
        9,
        [-0.6, 0.2],
      ),
      '#d84a28',
      { to: '#8a2622', axis: [8, -60, -24, 6] },
    );
    brush.fill(
      blob(
        [
          [-17, 0],
          [-15, -32],
          [6, -42],
          [32, -36],
          [38, -14 + gape * 0.3],
          [22, 8 + gape * 0.4],
          [0, 8],
        ],
        7,
      ),
      DARK,
      { glow: true },
    );
    brush.eyes(
      [
        [4, -18, 11],
        [25, -18, -10],
      ],
      pose.angry ? 11 : 9.5,
    );
    // It looks out between the jaws. The lower one hangs open.
    brush.at([-8, 0], gape * 0.018 + 0.06, () => {
      for (const [x, long] of [
        [56, 21],
        [44, 11],
        [33, 13],
      ])
        brush.fang(x, 3, 4.2, -long, 0.2);
      brush.fill(
        blob(
          [
            [-12, -8],
            [2, 3],
            [30, 4],
            [54, -1],
            [68, -3],
            [68, 8],
            [50, 16],
            [22, 18],
            [-6, 12],
          ],
          7,
        ),
        BONE,
        { to: OLD_BONE, axis: [0, 0, 0, 18], shade: 0.35 },
      );
    });
    brush.at([4, -4], 0, () => skull(brush, { gape: gape * 0.9 }), 1.1);
  },
  weapon: (c, end, turn, k) =>
    club(c, end, turn, k, {
      studs: true,
      long: 40,
      w: 33,
      h: 50,
      wood: '#75442f',
      wrap: '#f0c48c',
    }),
};

// ---------- C: the cloak is burnt, and its patterns glow ----------
const EMBER = { hide: '#4a2436', deep: '#291728', edge: '#7a2c36' };
/** Teeth of light along a line. */
function pattern(brush, points, size, color, width) {
  const p = curve(points, 4);
  brush.stroke(
    p.map(([x, y], i) => [x, y + (i % 2 ? -size : size)]),
    color,
    width,
  );
}
const embers = {
  trail: { size: 0.95 },
  behind({ brush, b, drag: [dx, dy], sway, time }) {
    const h = b.torso;
    const at = (x, y, k) => [x + dx * k + sway(k * 3) * k, y + dy * k];
    const edge = [
      at(-60, 30, 1.05),
      at(-47, 22, 0.95),
      at(-40, 44, 1.05),
      at(-28, 25, 0.9),
      at(-17, 42, 0.95),
      at(-6, 20, 0.7),
    ];
    const cape = (list) =>
      blob(
        [[10, -h], [-16, -h * 1.05], [-34, -h * 0.74], at(-45, -10, 0.5), ...list, [8, -10]],
        10,
      );
    brush.halo(...at(-34, 30, 1), 44, 0.35);
    // The hem glows, as if it were still burning.
    brush.fill(cape(edge), GLOW[2], { to: GLOW[1], axis: [0, 10, 0, 40], glow: true });
    brush.fill(cape(edge.map(([x, y]) => [x + 2.5, y - 8])), EMBER.hide, {
      to: EMBER.deep,
      axis: [0, -h, -14, 30],
      inside: () =>
        pattern(
          brush,
          [at(-54, 4, 0.8), at(-30, 6, 0.8), at(-4, 0, 0.6)],
          5,
          mix(GLOW[2], GLOW[1], 0.5 + 0.5 * Math.sin(time * Math.PI * 2)),
          3.4,
        ),
    });
  },
  limb({ brush, b }, { from, joint, end }, isFar, isArm) {
    const w = b.limb;
    const on = (k) => between(joint, end, k);
    if (isArm) {
      brush.fill(tube([from, joint, end], [w * 1.2, w, w * 0.85]), shaded(isFar, '#93302e'), {
        size: 0.6,
      });
      brush.fill(
        tube([on(0.2), on(0.55), on(0.88)], [w * 1.25, w * 1.35, w * 1.05]),
        shaded(isFar, EMBER.hide),
        { size: 0.6 },
      );
      for (const k of [0.38, 0.62])
        brush.stroke([on(k), on(k + 0.03)], isFar ? GLOW[2] : GLOW[1], w * 0.62);
      brush.fill(disc(...end, b.hand), shaded(isFar, EMBER.deep), { size: 0.5 });
      return;
    }
    const [f, [x, y]] = [b.foot, end];
    brush.fill(tube([from, joint, end], [w * 1.5, w * 1.1, w * 0.8]), shaded(isFar, '#5b4664'), {
      size: 0.6,
    });
    brush.fill(
      blob([
        [x - f * 0.5, y + f * 0.35],
        [x - f * 0.55, y - f * 0.4],
        [x + f * 0.1, y - f * 0.46],
        [x + f * 0.95, y],
        [x + f, y + f * 0.35],
      ]),
      shaded(isFar, EMBER.hide),
      { size: 0.5 },
    );
    brush.fill(tube([on(0.35), on(0.85)], [w * 1.15, w * 1.1]), shaded(isFar, EMBER.hide), {
      size: 0.4,
    });
    brush.stroke([on(0.6), on(0.63)], isFar ? GLOW[2] : GLOW[1], w * 0.6);
  },
  body({ brush, b, drag: [dx], sway, pose, time }) {
    const { torso: h, shoulders: sw, hips: hw } = b;
    const heat = mix(GLOW[2], GLOW[1], 0.5 + 0.5 * Math.sin(time * Math.PI * 2 + 1));
    brush.fill(
      blob(
        [
          [-hw * 0.5, 2],
          [-hw * 0.44, -h * 0.34],
          [-sw * 0.46, -h * 0.8],
          [-sw * 0.24, -h],
          [sw * 0.26, -h],
          [sw * 0.48, -h * 0.8],
          [hw * 0.48, -h * 0.34],
          [hw * 0.55, 2],
        ],
        7,
      ),
      '#93302e',
      { to: '#5a1c2c', axis: [0, -h, 0, 0] },
    );
    [
      [-12, EMBER.edge, 36],
      [12, EMBER.edge, 34],
      [0, EMBER.hide, 45],
    ].forEach(([x, color, long], i) => {
      const s = dx * 0.35 + sway(i) * 0.7 - pose.lean * 12;
      brush.fill(
        blob(
          [
            [x - 7, -4],
            [x + 7, -4],
            [x + 7.5 + s * 0.8, long * 0.72],
            [x + s * 1.2, long],
            [x - 7.5 + s * 0.8, long * 0.72],
          ],
          9,
        ),
        color,
        {
          size: 0.5,
          inside: () =>
            brush.stroke(
              [
                [x - 9 + s, long * 0.74],
                [x + s, long * 0.6],
                [x + 9 + s, long * 0.74],
              ],
              heat,
              3.4,
            ),
        },
      );
    });
    brush.fill(
      tube(
        [
          [-hw * 0.6, -5],
          [0, -1],
          [hw * 0.62, -5],
        ],
        [9, 10, 9],
      ),
      '#7da63f',
      { size: 0.5 },
    );
    const s = dx * 0.14 + sway(2) * 0.3;
    brush.fill(
      blob(
        [
          [-sw * 0.8 + s, -h * 0.4],
          [-sw * 0.72, -h * 0.86],
          [-sw * 0.24, -h * 1.14],
          [sw * 0.26, -h * 1.14],
          [sw * 0.72, -h * 0.86],
          [sw * 0.78 + s, -h * 0.46],
          [sw * 0.4 + s, -h * 0.58],
          [s, -h * 0.26],
          [-sw * 0.42 + s, -h * 0.56],
        ],
        9,
      ),
      EMBER.edge,
      {
        to: EMBER.hide,
        axis: [10, -h * 1.1, -6, -h * 0.4],
        inside: () => {
          pattern(
            brush,
            [
              [-sw * 0.8, -h * 0.68],
              [-sw * 0.3, -h * 0.64],
              [s, -h * 0.5],
              [sw * 0.34, -h * 0.66],
              [sw * 0.8, -h * 0.7],
            ],
            3.6,
            heat,
            3.6,
          );
          brush.stroke(
            curve([
              [-sw * 0.66, -h * 0.86],
              [0, -h * 0.74],
              [sw * 0.66, -h * 0.88],
            ]),
            GLOW[2],
            2.6,
          );
        },
      },
    );
  },
  head({ brush, pose, drag: [dx, dy], sway, time }) {
    const gape = pose.angry ? 8 : 0;
    const heat = mix(GLOW[2], GLOW[1], 0.5 + 0.5 * Math.sin(time * Math.PI * 2 + 2));
    ear(
      brush,
      [-16, -50],
      [-42 + dx * 0.35 + sway(0) * 0.4, -98 + dy * 0.2],
      11,
      EMBER.deep,
      GLOW[2],
      -2,
    );
    ear(
      brush,
      [8, -58],
      [-4 + dx * 0.35 + sway(1) * 0.4, -112 + dy * 0.2],
      12,
      EMBER.hide,
      GLOW[1],
      3,
    );
    brush.fill(
      blob(
        [
          [-24, 6],
          [-38, -26],
          [-30, -56],
          [2, -67],
          [30, -50],
          [26, -30],
          [30, -8],
          [10, 7],
        ],
        7,
      ),
      EMBER.edge,
      {
        to: EMBER.deep,
        axis: [14, -60, -24, 2],
        inside: () =>
          pattern(
            brush,
            [
              [-34, -16],
              [-26, -40],
              [-8, -60],
            ],
            3.4,
            heat,
            3.2,
          ),
      },
    );
    brush.fill(face(gape), DARK, { glow: true });
    brush.eyes(
      [
        [2, -17, 11],
        [21, -17, -10],
      ],
      pose.angry ? 11 : 9.5,
    );
    skull(brush, { gape, marks: '#ff5a18', socket: GLOW[1] });
  },
  weapon: (c, end, turn, k) =>
    club(c, end, turn, k, { wood: '#5a3436', wrap: '#ff8a2a', coal: true, h: 48 }),
};

const VERSIONS = {
  crafted: [crafted, { head: 1.15 }],
  wild: [wild, { hunch: 0.1, low: 0.95, head: 1.14, limb: 13, hand: 10, scale: 0.88 }],
  embers: [embers, { head: 1.15 }],
};
/** Feet at 0,0, facing right, about 200 units tall like everyone. */
export function drawDancer2(g, version, action, phase) {
  const [parts, build] = VERSIONS[version];
  draw(moment(g, action, phase, build), parts);
}
