// Three new versions of the fire site and of the Ember Dancer's lodge at level 1. Everything repeats every two seconds.
// Sizes and doorsteps are those of today: sites are about 230 wide, lodges about 300.
import {
  blob,
  Brush,
  curve,
  cycle,
  DARK,
  disc,
  furry,
  GLOW,
  luck,
  mix,
  poly,
  tube,
  wave,
} from './brush.js';

const FIRE = '#e4482a';
const [BONE, OLD_BONE] = ['#fdf3dc', '#d9b483'];
const both = (paint) => [-1, 1].forEach(paint);

// ---------- The fire site ----------
/** A half closed eye. */
function sleepy(brush, x, y, side, size, open, lid) {
  const at = (dx, dy) => [x + side * dx * size, y + dy * size];
  brush.halo(x, y, 30 * size, 0.5, '#ff6a18');
  brush.fill(poly([at(-16, 7), at(-8, -8), at(18, -15), at(14, 9), at(0, 14)]), DARK, {
    glow: true,
  });
  brush.fill(
    blob([at(-10, 5), at(-4, -3 - open * 2), at(13, -8 - open * 3), at(10, 6), at(0, 9)], 8),
    GLOW[2],
    { glow: true },
  );
  brush.fill(
    blob([at(-6, 5), at(-1, -2 - open * 2), at(9, -5 - open * 2), at(7, 5), at(0, 7)], 8),
    GLOW[1],
    { glow: true },
  );
  brush.fill(blob([at(-1, 4), at(4, -2 - open), at(6, 3)], 8), GLOW[0], { glow: true });
  brush.fill(
    poly([
      at(-20, 2),
      at(-12, -11),
      at(20, -21),
      at(24, -13),
      at(16, -8 - open * 4),
      at(-7, -1 - open * 2),
    ]),
    lid,
    { size: 0.5 },
  );
}
/** Lava that runs down, with pieces that float on it. */
function lava(brush, time, shapes) {
  shapes.forEach(([points, color], i) =>
    brush.fill(
      blob(
        points.map(([x, y]) => [x + (y > 10 ? wave(time, i + y) * 1.5 : 0), y]),
        7,
      ),
      color,
      { glow: true },
    ),
  );
}
function floating(brush, time, count, from, to, spread, size) {
  for (let i = 0; i < count; i++) {
    const run = cycle(time / 2, i / count);
    const side = (luck(i + 2) - 0.5) * 2;
    const s = size * Math.sin(run * Math.PI);
    brush.fill(disc(side * spread * run, from + (to - from) * run, s, s * 0.45), GLOW[0], {
      glow: true,
    });
  }
}
function embersUp(brush, time, count, wide, from, high) {
  for (let i = 0; i < count; i++) {
    const up = cycle(time / 2, i / count + luck(i) * 0.1);
    brush.fill(
      disc(
        (luck(i) - 0.5) * wide + wave(time, i * 2) * 7,
        from - up * high,
        4.6 * (1 - up),
        5.6 * (1 - up),
      ),
      up < 0.4 ? GLOW[1] : GLOW[2],
      { glow: true },
    );
  }
}
const boulder = (brush, x, y, w, h, color, top) => {
  brush.fill(
    poly([
      [x - w * 0.5, y],
      [x - w * 0.56, y - h * 0.5],
      [x - w * 0.2, y - h],
      [x + w * 0.3, y - h * 0.94],
      [x + w * 0.56, y - h * 0.4],
      [x + w * 0.5, y],
    ]),
    color,
    {
      size: 0.7,
      inside: () =>
        brush.fill(
          poly([
            [x - w * 0.56, y - h * 0.5],
            [x - w * 0.2, y - h * 1.1],
            [x + w * 0.4, y - h],
            [x + w * 0.1, y - h * 0.62],
          ]),
          top,
          { glow: true },
        ),
    },
  );
};

const sites = {
  /** Today's burning mountain, with layers of rock, light from below and a slower, thicker lava. */
  crafted(brush, time) {
    const heat = 0.5 + 0.5 * wave(time);
    brush.fill(disc(0, 6, 122, 36), '#38242e', { glow: true });
    brush.halo(0, 14, 120, 0.4, '#ff6a18');
    for (const points of [
      [
        [-106, 4],
        [-82, 12],
        [-54, 8],
      ],
      [
        [106, 2],
        [84, 15],
        [58, 10],
      ],
      [
        [-74, 27],
        [-46, 20],
      ],
      [
        [78, 26],
        [50, 21],
      ],
    ]) {
      brush.stroke(curve(points), GLOW[2], 6);
      brush.stroke(curve(points), mix(GLOW[2], GLOW[0], heat * 0.8), 2.4);
    }
    // Pillars of basalt behind it.
    for (const [x, y, w, h] of [
      [-98, 0, 22, 46],
      [-78, -6, 26, 80],
      [100, -2, 22, 56],
      [80, -8, 26, 96],
      [-58, -14, 24, 104],
      [60, -14, 24, 112],
    ]) {
      const p = w / 2;
      brush.fill(
        poly([
          [x - p, y],
          [x - p, y - h],
          [x - p * 0.3, y - h - 9],
          [x + p, y - h - 4],
          [x + p, y],
        ]),
        '#6a5265',
        {
          to: '#3c2a3c',
          axis: [0, y - h, 0, y],
          size: 0.7,
          inside: () =>
            brush.fill(
              poly([
                [x - p, y - h],
                [x - p * 0.3, y - h - 9],
                [x + p, y - h - 4],
                [x + p * 0.2, y - h + 6],
              ]),
              '#a08a98',
              { glow: true },
            ),
        },
      );
    }
    brush.fire(0, -98, 66, 78, time, wave(time, 1) * 6, { sparks: 5 });
    const slope = [
      [-86, 14],
      [-74, -40],
      [-54, -72],
      [-40, -112],
      [-34, -122],
      [-17, -108],
      [3, -114],
      [22, -106],
      [36, -124],
      [46, -100],
      [58, -68],
      [78, -38],
      [90, 14],
    ];
    brush.fill(poly(slope), '#8d6a74', {
      to: '#4a3240',
      axis: [20, -120, -10, 14],
      inside: () => {
        // Flat sides of rock, and layers.
        for (const [p, c, a] of [
          [
            [
              [-40, -112],
              [-54, -72],
              [-86, 14],
              [-60, 14],
              [-44, -40],
            ],
            '#38243a',
            0.5,
          ],
          [
            [
              [46, -100],
              [30, -84],
              [58, -30],
              [90, 14],
              [78, -38],
              [58, -68],
            ],
            '#b98e8a',
            0.55,
          ],
          [
            [
              [-17, -108],
              [-10, -84],
              [14, -84],
              [22, -106],
              [3, -114],
            ],
            '#5a3c48',
            0.8,
          ],
        ]) {
          brush.g.globalAlpha = a;
          brush.fill(poly(p), c, { glow: true });
          brush.g.globalAlpha = 1;
        }
        for (const y of [-26, -8])
          (brush.stroke(
            [
              [-90, y + 6],
              [-62, y],
              [-50, y + 5],
            ],
            '#38243a',
            3,
            0.6,
          ),
            brush.stroke(
              [
                [92, y + 6],
                [66, y - 1],
                [52, y + 5],
              ],
              '#38243a',
              3,
              0.6,
            ));
        // The rock is lit by the lava.
        brush.halo(0, 0, 74, 0.6, '#ff5a18');
      },
    });
    brush.fill(
      poly([
        [-40, -118],
        [-17, -106],
        [3, -112],
        [22, -104],
        [38, -120],
        [30, -94],
        [14, -88],
        [10, -72],
        [2, -90],
        [-12, -84],
        [-18, -96],
        [-28, -92],
      ]),
      GLOW[1],
      { to: GLOW[2], axis: [0, -114, 0, -74], glow: true },
    );
    both((side) => {
      brush.fill(
        tube(
          [
            [side * 48, -70],
            [side * 82, -90],
            [side * 86, -136],
          ],
          [25, 18, 2],
        ),
        '#54404e',
        { to: '#2f2030', axis: [0, -130, 0, -66] },
      );
      for (const q of [0.3, 0.5])
        brush.stroke(
          [
            [side * (62 + q * 26), -88 - q * 20],
            [side * (72 + q * 26), -76 - q * 20],
          ],
          '#8d7482',
          2.6,
          0.7,
        );
      sleepy(brush, side * 27, -56, side, 1.12, heat, '#5a4250');
    });
    // Its jaws.
    brush.fill(
      poly([
        [-44, 12],
        [-39, -26],
        [-18, -40],
        [18, -40],
        [39, -26],
        [46, 12],
      ]),
      DARK,
      { glow: true },
    );
    lava(brush, time, [
      [
        [
          [-30, 0],
          [-24, -24],
          [0, -31],
          [24, -24],
          [30, 0],
          [62, 20],
          [30, 36],
          [-26, 37],
          [-62, 21],
        ],
        GLOW[2],
      ],
      [
        [
          [-20, 2],
          [-15, -20],
          [15, -20],
          [20, 2],
          [44, 18],
          [16, 29],
          [-20, 29],
          [-42, 18],
        ],
        GLOW[1],
      ],
      [
        [
          [-9, 0],
          [-6, -14],
          [6, -14],
          [9, 0],
          [20, 15],
          [0, 21],
          [-20, 15],
        ],
        GLOW[0],
      ],
    ]);
    for (const [x, y, s] of [
      [-34, 22, 1],
      [30, 25, 0.8],
      [6, 30, 0.7],
    ])
      brush.fill(
        blob([
          [x - 10 * s, y + wave(time, x) * 1.5],
          [x, y - 5 * s],
          [x + 11 * s, y],
          [x + 2 * s, y + 5 * s],
        ]),
        '#4a2a34',
        { size: 0.4 },
      );
    floating(brush, time, 4, -16, 22, 26, 7);
    for (const [x, long] of [
      [-29, 23],
      [-11, 15],
      [11, 15],
      [29, 23],
    ])
      brush.fang(x, -39, 7, long, 0, '#8d7482', '#4a3240');
    boulder(brush, -94, 26, 28, 20, '#5f4958', '#8d7482');
    boulder(brush, 98, 26, 30, 24, '#5f4958', '#8d7482');
    embersUp(brush, time, 8, 110, -92, 96);
  },
  /** A beast of basalt has lain down. The mountain is its back. */
  wild(brush, time) {
    const heat = 0.5 + 0.5 * wave(time);
    const breath = wave(time, 0.6) * 1.6;
    brush.fill(disc(0, 8, 126, 36), '#38242e', { glow: true });
    brush.halo(0, 12, 124, 0.45, '#ff6a18');
    // Its back, with plates that stand up and fire between them.
    for (const [x, y, w, h, k] of [
      [-62, -88, 30, 40, 0.2],
      [-20, -112, 40, 62, 0],
      [28, -114, 38, 56, 0.5],
      [70, -86, 28, 36, 0.7],
    ])
      brush.fire(x, y - breath, w, h, time + k, 5, { sparks: 2, light: 0.3 });
    const plates = [
      [-92, -62, 26, 42, -0.5],
      [-50, -98, 32, 52, -0.24],
      [4, -112, 36, 60, 0],
      [56, -98, 32, 50, 0.24],
      [96, -60, 26, 40, 0.5],
    ];
    for (const [x, y, w, h, turn] of plates)
      brush.at([x, y - breath], turn, () =>
        brush.fill(
          poly([
            [-w / 2, 24],
            [-w * 0.42, -h * 0.4],
            [2, -h],
            [w * 0.46, -h * 0.34],
            [w / 2, 24],
          ]),
          '#7a5c6c',
          {
            to: '#3a2638',
            axis: [0, -h, 0, 16],
            size: 0.8,
            inside: () =>
              brush.stroke(
                [
                  [0, -h],
                  [-3, 20],
                ],
                '#a98c98',
                3,
                0.7,
              ),
          },
        ),
      );
    brush.fill(
      blob(
        [
          [-122, 12],
          [-118, -34],
          [-86, -76 - breath],
          [-34, -104 - breath],
          [34, -106 - breath],
          [88, -78 - breath],
          [120, -34],
          [124, 12],
        ],
        7,
      ),
      '#6d5060',
      {
        to: '#3a2638',
        axis: [20, -110, 0, 12],
        inside: () => {
          // Scales, with heat in the gaps.
          for (const p of [
            [
              [-112, -20],
              [-88, -34],
              [-84, -60],
              [-60, -72],
            ],
            [
              [-88, -34],
              [-70, -22],
              [-72, 6],
            ],
            [
              [112, -20],
              [90, -36],
              [86, -60],
              [58, -76],
            ],
            [
              [90, -36],
              [74, -22],
              [78, 8],
            ],
            [
              [-34, -104],
              [-26, -84],
              [0, -78],
              [28, -86],
              [36, -106],
            ],
          ]) {
            brush.stroke(p, GLOW[2], 6);
            brush.stroke(p, mix(GLOW[2], GLOW[0], heat * 0.8), 2.4);
          }
        },
      },
    );
    // Its front paws.
    both((side) => {
      brush.fill(
        blob(
          [
            [side * 58, 22],
            [side * 62, -8],
            [side * 86, -18],
            [side * 110, -4],
            [side * 114, 22],
            [side * 84, 30],
          ],
          7,
        ),
        '#775a68',
        { to: '#453040', axis: [0, -16, 0, 26] },
      );
      for (const x of [68, 84, 100])
        brush.fang(side * x, 18, 6, 17, side * 0.1, '#e9d6c0', '#75564e');
    });
    // Its head rests between them. Lava runs out of its mouth.
    both((side) =>
      brush.fill(
        tube(
          [
            [side * 40, -72],
            [side * 74, -84],
            [side * 92, -118],
            [side * 74, -140],
          ],
          [26, 21, 13, 2],
        ),
        OLD_BONE,
        {
          to: '#6d4e4a',
          axis: [0, -140, 0, -66],
          inside: () => {
            for (const q of [0, 1, 2])
              brush.stroke(
                [
                  [side * (58 + q * 11), -92 - q * 12],
                  [side * (66 + q * 12), -68 - q * 13],
                ],
                '#6d4e4a',
                3,
                0.6,
              );
          },
        },
      ),
    );
    brush.fill(
      poly([
        [-50, 14],
        [-60, -20],
        [-68, -56],
        [-50, -84],
        [-24, -96],
        [24, -96],
        [50, -84],
        [68, -56],
        [60, -20],
        [50, 14],
      ]),
      '#84646e',
      {
        to: '#4a3240',
        axis: [10, -96, -6, 14],
        inside: () => {
          brush.fill(
            poly([
              [-14, -96],
              [14, -96],
              [20, -52],
              [12, -34],
              [-12, -34],
              [-20, -52],
            ]),
            '#a5828a',
            { glow: true },
          );
          brush.halo(0, -2, 60, 0.7, '#ff5a18');
        },
      },
    );
    both((side) => {
      sleepy(brush, side * 36, -56, side, 1.2, heat, '#5a4250');
      brush.fill(
        blob(
          [
            [side * 5, -38],
            [side * 13, -42],
            [side * 14, -34],
          ],
          7,
        ),
        DARK,
        { glow: true },
      );
    });
    brush.fill(
      blob(
        [
          [-46, 8],
          [-42, -18],
          [-18, -28],
          [18, -28],
          [42, -18],
          [46, 8],
          [0, 16],
        ],
        7,
      ),
      DARK,
      { glow: true },
    );
    lava(brush, time, [
      [
        [
          [-34, 2],
          [-24, -12],
          [0, -17],
          [24, -12],
          [34, 2],
          [48, 22],
          [20, 38],
          [-22, 38],
          [-48, 22],
        ],
        GLOW[2],
      ],
      [
        [
          [-22, 4],
          [-15, -9],
          [15, -9],
          [22, 4],
          [33, 19],
          [12, 31],
          [-14, 31],
          [-33, 19],
        ],
        GLOW[1],
      ],
      [
        [
          [-10, 4],
          [-6, -5],
          [6, -5],
          [10, 4],
          [17, 16],
          [0, 24],
          [-17, 16],
        ],
        GLOW[0],
      ],
    ]);
    floating(brush, time, 4, -6, 28, 22, 7);
    for (const [x, long] of [
      [-35, 24],
      [-19, 14],
      [19, 14],
      [35, 24],
    ])
      brush.fang(x, -27, 6.5, long, 0, BONE, OLD_BONE);
    embersUp(brush, time, 8, 150, -90, 92);
  },
  /** Black glass that broke out of the ground. Only its light makes a face. */
  embers(brush, time) {
    const heat = 0.5 + 0.5 * wave(time);
    const [glass, side, edge] = ['#2b2140', '#1a1329', '#6a5890'];
    brush.fill(disc(0, 6, 122, 36), '#20162a', { glow: true });
    brush.halo(0, 8, 130, 0.5, '#ff6a18');
    const cracks = [
      [
        [-28, 14],
        [-58, 6],
        [-80, 14],
        [-112, 6],
      ],
      [
        [28, 14],
        [60, 4],
        [84, 14],
        [114, 4],
      ],
      [
        [-20, 22],
        [-48, 30],
        [-70, 26],
      ],
      [
        [20, 24],
        [50, 31],
        [78, 25],
      ],
    ];
    for (const p of cracks) {
      brush.stroke(p, GLOW[2], 7);
      brush.stroke(p, mix(GLOW[1], GLOW[0], heat), 3);
    }
    brush.fire(0, -78, 60, 124, time, wave(time, 1) * 5, { sparks: 6, light: 0.5 });
    const shard = (x, y, w, h, turn, mark) =>
      brush.at([x, y], turn, () => {
        const p = w / 2;
        brush.fill(
          poly([
            [-p, 0],
            [-p * 0.9, -h * 0.62],
            [-p * 0.1, -h],
            [p, -h * 0.7],
            [p, 0],
          ]),
          side,
          { glow: true },
        );
        brush.fill(
          poly([
            [-p * 0.1, -h],
            [p, -h * 0.7],
            [p, 0],
            [p * 0.05, 0],
            [p * 0.15, -h * 0.56],
          ]),
          glass,
          { to: '#4b3a6c', axis: [0, 0, 0, -h], glow: true },
        );
        brush.stroke(
          [
            [-p * 0.1, -h],
            [p * 0.15, -h * 0.56],
            [p * 0.05, 0],
          ],
          edge,
          2.2,
          0.9,
        );
        brush.stroke(
          [
            [-p * 0.1, -h],
            [p, -h * 0.7],
          ],
          '#b9a6de',
          2.4,
          0.9,
        );
        if (mark) {
          const z = [
            [-p * 0.62, -h * 0.2],
            [-p * 0.18, -h * 0.29],
            [-p * 0.62, -h * 0.38],
            [-p * 0.18, -h * 0.47],
          ];
          brush.stroke(z, mix(GLOW[2], GLOW[1], heat), 4);
        }
      });
    shard(-100, 4, 26, 62, -0.36, false);
    shard(102, 4, 26, 70, 0.36, false);
    shard(-74, 0, 36, 116, -0.24, true);
    shard(76, 0, 36, 128, 0.24, true);
    shard(-44, -2, 44, 152, -0.12, false);
    shard(46, -2, 44, 146, 0.12, false);
    // The front: two great plates, with light between them.
    brush.fill(
      poly([
        [-62, 14],
        [-70, -38],
        [-46, -84],
        [-16, -104],
        [0, -86],
        [16, -104],
        [46, -84],
        [70, -38],
        [62, 14],
      ]),
      GLOW[2],
      { glow: true },
    );
    both((s) => {
      brush.fill(
        poly([
          [s * 64, 16],
          [s * 74, -40],
          [s * 50, -90],
          [s * 20, -112],
          [s * 5, -84],
          [s * 9, -50],
          [s * 5, -30],
          [s * 24, -26],
          [s * 34, 14],
        ]),
        s < 0 ? side : glass,
        {
          to: s < 0 ? glass : '#4b3a6c',
          axis: [0, 10, 0, -110],
          shade: 0.2,
          inside: () => {
            brush.stroke(
              [
                [s * 20, -112],
                [s * 36, -76],
                [s * 74, -40],
              ],
              edge,
              2.4,
              0.8,
            );
            brush.stroke(
              [
                [s * 58, -20],
                [s * 48, -10],
                [s * 58, 0],
                [s * 48, 10],
              ],
              mix(GLOW[2], GLOW[1], heat),
              4.4,
            );
          },
        },
      );
      brush.halo(s * 32, -56, 34, 0.6, '#ff6a18');
      const eye = (k, color) =>
        brush.fill(
          poly([
            [s * (32 - 19 * k), -52 + 7 * k],
            [s * (32 - 6 * k), -52 - 5 * k - heat * 3],
            [s * (32 + 21 * k), -54 - 15 * k],
            [s * (32 + 13 * k), -52 + 7 * k],
          ]),
          color,
          { glow: true },
        );
      eye(1, GLOW[2]);
      eye(0.72, GLOW[1]);
      eye(0.4, GLOW[0]);
    });
    lava(brush, time, [
      [
        [
          [-30, 14],
          [-22, -22],
          [0, -28],
          [22, -22],
          [30, 14],
          [56, 22],
          [20, 36],
          [-20, 36],
          [-56, 22],
        ],
        GLOW[2],
      ],
      [
        [
          [-20, 14],
          [-14, -17],
          [14, -17],
          [20, 14],
          [38, 21],
          [12, 30],
          [-14, 30],
          [-38, 21],
        ],
        GLOW[1],
      ],
      [
        [
          [-10, 12],
          [-6, -12],
          [6, -12],
          [10, 12],
          [20, 19],
          [0, 25],
          [-20, 19],
        ],
        GLOW[0],
      ],
    ]);
    floating(brush, time, 4, -14, 26, 24, 6);
    for (const [x, long] of [
      [-21, 25],
      [-8, 15],
      [8, 15],
      [21, 25],
    ])
      brush.fill(
        poly([
          [x - 7, -31],
          [x + 7, -31],
          [x, -31 + long],
        ]),
        side,
        { size: 0.4, rim: 0.4 },
      );
    embersUp(brush, time, 10, 130, -70, 120);
  },
};

// ---------- The lodge ----------
function doorway(brush, w, h, time) {
  const p = (k, up) =>
    poly([
      [-w * k, 10],
      [-w * 0.88 * k, -h * 0.74 * up],
      [0, -h * up],
      [w * 0.92 * k, -h * 0.74 * up],
      [w * 1.04 * k, 10],
    ]);
  brush.fill(p(1, 1), DARK, { glow: true });
  brush.fill(p(0.7, 0.78), GLOW[2], { to: '#7c1f22', axis: [0, 10, 0, -h * 0.8], glow: true });
  brush.fill(p(0.44, 0.56), GLOW[1], { to: GLOW[2], axis: [0, 10, 0, -h * 0.6], glow: true });
  // Light falls out of the door.
  brush.g.globalAlpha = 0.5 + 0.08 * wave(time * 2);
  brush.fill(
    poly([
      [-w * 0.6, 10],
      [w * 0.62, 10],
      [w * 1.3, 25],
      [-w * 1.3, 25],
    ]),
    GLOW[1],
    { to: '#3a2028', axis: [0, 8, 0, 26], glow: true },
  );
  brush.g.globalAlpha = 1;
}
/** The fanged skull from the side, as the dancers wear it. */
function sideSkull(
  brush,
  sway,
  { marks = null, ears = [FIRE, '#a42c22'], inner = '#6e1c26' } = {},
) {
  brush.fill(
    blob(
      [
        [-28, -44],
        [-34 + sway(0) * 0.4, -92],
        [-6, -58],
      ],
      9,
    ),
    ears[1],
  );
  brush.fill(
    blob(
      [
        [-6, -58],
        [4 + sway(1) * 0.4, -106],
        [22, -62],
      ],
      9,
    ),
    ears[0],
  );
  brush.fill(
    blob(
      [
        [0, -62],
        [5 + sway(1) * 0.4, -92],
        [14, -64],
      ],
      9,
    ),
    inner,
    { glow: true },
  );
  for (const [x, y, w, long] of [
    [24, -34, 4, 10],
    [34, -33, 4.4, 14],
    [45, -33, 3.8, 10],
    [54, -33, 3.6, 9],
    [66, -34, 5, 23],
  ])
    brush.fang(x, y, w, long);
  brush.fill(
    blob(
      [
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
      ],
      7,
    ),
    BONE,
    {
      to: OLD_BONE,
      axis: [10, -70, 0, -28],
      shade: 0.3,
      inside: () => {
        for (const p of [
          [
            [-2, -70],
            [0, -62],
            [-6, -56],
            [-2, -50],
          ],
          [
            [50, -55],
            [56, -48],
            [62, -53],
            [68, -46],
          ],
        ])
          brush.stroke(p, marks ?? '#a87c52', marks ? 3 : 1.7);
      },
    },
  );
  brush.fill(
    blob(
      [
        [9, -54],
        [18, -62],
        [31, -57],
        [34, -49],
        [24, -43],
        [12, -45],
      ],
      7,
    ),
    DARK,
    { glow: true },
  );
  brush.fill(disc(23, -51, 5), GLOW[1], { glow: true });
  brush.fill(
    poly([
      [4, -58],
      [18, -67],
      [36, -58],
      [35, -53],
      [19, -60],
    ]),
    BONE,
    { size: 0.5 },
  );
  brush.fill(
    poly([
      [68, -49],
      [75, -45],
      [70, -41],
    ]),
    DARK,
    { glow: true },
  );
}
const stitches = (brush, points, color, every = 2) =>
  curve(points, 5).forEach(([x, y], i) => {
    if (i % every === 0)
      brush.stroke(
        [
          [x - 4, y - 1],
          [x + 4, y + 1],
        ],
        color,
        2.6,
        0.9,
      );
  });
function torch(brush, x, time, k, high = 62, wood = '#8f5a34') {
  brush.fill(
    tube(
      [
        [x, 14],
        [x - 1, -high],
      ],
      [9, 7],
    ),
    wood,
    { size: 0.5 },
  );
  brush.fill(
    tube(
      [
        [x - 1, -high + 14],
        [x - 1, -high - 2],
      ],
      [13, 19],
    ),
    '#6b4028',
    { size: 0.5 },
  );
  brush.fire(x - 1, -high + 2, 24, 40, time + k, 3, { light: 0.45 });
}

const lodges = {
  /** Today's tent, with sewn hides, a painted hem, and torches at the door. */
  crafted(brush, time, sway) {
    brush.fill(disc(0, 8, 156, 25), '#1a1626', { glow: true });
    for (const [x, lean] of [
      [-74, -24],
      [82, 24],
    ])
      brush.fill(
        tube(
          [
            [x, -80],
            [x * 1.05, -150],
            [x * 0.62 - lean, -206],
          ],
          [15, 13, 3],
        ),
        OLD_BONE,
      );
    brush.halo(4, -168, 46, 0.5);
    brush.fill(
      blob(
        [
          [-134, 10],
          [-122, -64],
          [-74, -132],
          [-16, -162],
          [28, -164],
          [84, -128],
          [124, -62],
          [136, 10],
        ],
        8,
      ),
      '#ee5a34',
      {
        to: '#9a2a22',
        axis: [50, -160, -40, 10],
        inside: () => {
          // Hides of different colours, sewn together.
          brush.fill(
            blob(
              [
                [-140, 14],
                [-128, -66],
                [-72, -140],
                [-56, -100],
                [-76, -40],
                [-82, 14],
              ],
              8,
            ),
            '#b5341f',
            { to: '#7c1f22', axis: [-60, -140, -110, 10], glow: true },
          );
          brush.fill(
            blob(
              [
                [72, -142],
                [130, -66],
                [142, 14],
                [92, 14],
                [84, -50],
                [60, -104],
              ],
              8,
            ),
            '#ff8a4a',
            { to: '#d5462a', axis: [80, -140, 110, 10], glow: true },
          );
          brush.fill(
            poly([
              [-40, -140],
              [-8, -152],
              [2, -118],
              [-32, -108],
            ]),
            '#c98a55',
            { glow: true },
          );
          stitches(
            brush,
            [
              [-66, -134],
              [-54, -100],
              [-76, -40],
              [-82, 10],
            ],
            '#ffd9a0',
          );
          stitches(
            brush,
            [
              [66, -136],
              [58, -104],
              [84, -50],
              [92, 10],
            ],
            '#7c1f22',
          );
          for (const p of [
            [
              [-40, -140],
              [-8, -152],
            ],
            [
              [-32, -108],
              [2, -118],
            ],
          ])
            stitches(brush, p, '#7c4a28');
          // A painted hem.
          brush.fill(
            poly([
              [-150, 14],
              [-150, -22],
              [150, -22],
              [150, 14],
            ]),
            '#7da63f',
            { to: '#4f7430', axis: [0, -22, 0, 12], glow: true },
          );
          for (let i = 0; i < 14; i++)
            brush.fill(
              poly([
                [-146 + i * 22, 12],
                [-135 + i * 22, -14],
                [-124 + i * 22, 12],
              ]),
              i % 2 ? '#fdf3dc' : FIRE,
              { glow: true },
            );
          brush.stroke(
            [
              [-150, -22],
              [150, -22],
            ],
            '#c9e86a',
            3,
          );
        },
      },
    );
    // The hole for the smoke, and ribs in front.
    brush.fill(
      blob(
        [
          [-20, -160],
          [6, -172],
          [32, -162],
          [6, -150],
        ],
        7,
      ),
      '#5c1a26',
      { glow: true },
    );
    brush.fill(disc(6, -160, 15, 5), GLOW[1], { glow: true });
    for (const [x, lean] of [
      [-126, -20],
      [130, 20],
    ]) {
      brush.fill(
        tube(
          [
            [x, 12],
            [x * 1.08, -72],
            [x * 0.88, -132],
            [x * 0.6 - lean, -172],
          ],
          [18, 17, 12, 3],
        ),
        BONE,
        { to: OLD_BONE, axis: [0, -170, 0, 10] },
      );
      for (const y of [-20, -28])
        brush.fill(
          tube(
            [
              [x * 1.05 - 9, y],
              [x * 1.05 + 9, y - 2],
            ],
            [6, 6],
          ),
          '#8a5638',
          { size: 0.3 },
        );
    }
    // An awning over the door.
    doorway(brush, 45, 80, time);
    brush.fill(
      blob(
        [
          [-68, -46],
          [-48, -84],
          [0, -100],
          [50, -84],
          [72, -44],
          [52, -58],
          [34, -48],
          [14, -62],
          [-4, -50],
          [-24, -62],
          [-42, -48],
          [-54, -60],
        ],
        9,
      ),
      '#c63a24',
      { to: '#8a2527', axis: [0, -96, 0, -46] },
    );
    torch(brush, -92, time, 0);
    torch(brush, 96, time, 0.4);
    brush.at([-18, -58], 0, () => sideSkull(brush, sway), 1.42);
  },
  /** The beast lies there itself: you walk into its jaws. */
  wild(brush, time, sway) {
    const breath = wave(time) * 1.4;
    brush.fill(disc(0, 8, 160, 26), '#1a1626', { glow: true });
    // Nothing hangs below the ground.
    const { g } = brush;
    g.save();
    g.beginPath();
    g.rect(-400, -400, 800, 411);
    g.clip();
    // Its tail, its back and its ribs.
    const tail = [
      [104, 2],
      [146, -6],
      [160, -40 + sway(0)],
      [146, -70 + sway(1)],
    ];
    brush.fill(tube(tail, [30, 28, 25, 3]), '#a8321f', {
      inside: () => brush.fill(tube(tail.slice(2), [40, 16]), '#ffb45a', { glow: true }),
    });
    for (const [x, top, lean] of [
      [-96, -150, -14],
      [-58, -186, -10],
      [70, -188, 12],
      [106, -150, 16],
    ])
      brush.fill(
        tube(
          [
            [x * 0.9, -60],
            [x * 1.02, top * 0.8],
            [x * 0.82 + lean, top - 14],
          ],
          [17, 14, 3],
        ),
        OLD_BONE,
      );
    brush.fill(
      furry(
        [
          [-136, 10],
          [-130, -60 - breath],
          [-86, -128 - breath],
          [-20, -158 - breath],
          [40, -158 - breath],
          [96, -124 - breath],
          [132, -58 - breath],
          [138, 10],
          [70, 14],
          [-70, 14],
        ],
        15,
        [0.1, 0.5],
        4,
      ),
      '#d84a28',
      {
        to: '#6e1c26',
        axis: [40, -160, -30, 14],
        inside: () => {
          for (let i = 0; i < 46; i++) {
            const [x, y] = [(luck(i) - 0.5) * 260, -luck(i + 50) * 150];
            brush.stroke(
              curve(
                [
                  [x, y],
                  [x + 2, y + 9],
                  [x - 3, y + 18],
                ],
                3,
              ),
              i % 3 ? '#8a2622' : '#ff8a4a',
              4,
              0.75,
            );
          }
          brush.stroke(
            curve([
              [-60, -150],
              [0, -134],
              [70, -148],
            ]),
            '#ffb45a',
            9,
            0.8,
          );
        },
      },
    );
    // Paws at both sides of the door.
    both((side) => {
      brush.fill(
        furry(
          [
            [side * 62, 16],
            [side * 60, -18],
            [side * 86, -32],
            [side * 112, -18],
            [side * 114, 16],
          ][side < 0 ? 'reverse' : 'slice'](),
          7,
          [0, 0.3],
          3,
        ),
        '#c63a24',
        { to: '#8a2622', axis: [0, -30, 0, 14] },
      );
      for (const x of [72, 88, 104]) brush.fang(side * x, 8, 6, 17, side * 0.12);
    });
    g.restore();
    // The skull from the front.
    both((side) => {
      const t = sway(side) * 0.6;
      brush.fill(
        blob(
          [
            [side * 26, -138],
            [side * 60 + t, -206],
            [side * 74, -124],
          ],
          9,
        ),
        side < 0 ? '#a8321f' : '#d84a28',
      );
      brush.fill(
        blob(
          [
            [side * 40, -142],
            [side * 58 + t, -188],
            [side * 66, -132],
          ],
          9,
        ),
        '#4a1420',
        { glow: true },
      );
    });
    doorway(brush, 48, 84, time);
    for (const [x, long] of [
      [-42, 25],
      [42, 25],
      [-25, 14],
      [25, 14],
    ])
      brush.fang(x, 14, 6.5, -long, 0);
    for (const [x, long] of [
      [-37, 40],
      [37, 40],
      [-20, 21],
      [20, 21],
      [-7, 15],
      [7, 15],
    ])
      brush.fang(x, -72, 7.5, long, 0);
    brush.fill(
      blob(
        [
          [-52, -66],
          [-74, -92],
          [-76, -126],
          [-50, -156],
          [0, -166],
          [50, -156],
          [76, -126],
          [74, -92],
          [52, -66],
          [26, -76],
          [0, -70],
          [-26, -76],
        ],
        7,
      ),
      BONE,
      {
        to: OLD_BONE,
        axis: [20, -160, -6, -66],
        inside: () => {
          brush.fill(
            blob(
              [
                [-15, -150],
                [0, -156],
                [15, -150],
                [20, -100],
                [0, -82],
                [-20, -100],
              ],
              7,
            ),
            '#fffaf0',
            { glow: true },
          );
          for (const p of [
            [
              [-30, -160],
              [-26, -148],
              [-34, -140],
            ],
            [
              [44, -156],
              [38, -146],
              [44, -138],
              [40, -132],
            ],
            [
              [0, -164],
              [2, -150],
            ],
          ])
            brush.stroke(p, '#a87c52', 2.2);
        },
      },
    );
    both((side) => {
      brush.fill(
        blob(
          [
            [side * 16, -106],
            [side * 26, -130],
            [side * 56, -134],
            [side * 60, -112],
            [side * 42, -98],
          ],
          7,
        ),
        DARK,
        { glow: true },
      );
      brush.halo(side * 40, -114, 24, 0.6, '#ff6a18');
      brush.fill(disc(side * 40, -114, 8, 7), GLOW[2], { glow: true });
      brush.fill(disc(side * 40, -114, 4.6), GLOW[0], { glow: true });
      brush.fill(
        poly([
          [side * 10, -112],
          [side * 22, -138],
          [side * 64, -144],
          [side * 62, -132],
          [side * 28, -126],
        ]),
        BONE,
        { size: 0.6 },
      );
      brush.fill(
        blob(
          [
            [side * 4, -84],
            [side * 9, -96],
            [side * 13, -84],
          ],
          7,
        ),
        DARK,
        { glow: true },
      );
    });
  },
  /** Dark hides around a fire. Its light comes through the seams. */
  embers(brush, time, sway) {
    const heat = mix(GLOW[2], GLOW[1], 0.5 + 0.5 * wave(time));
    brush.fill(disc(0, 8, 156, 25), '#1a1626', { glow: true });
    brush.halo(0, -150, 80, 0.45);
    // Tusks that cross above the roof.
    for (const s of [1, -1])
      brush.fill(
        tube(
          [
            [s * 96, -40],
            [s * 62, -128],
            [s * 8, -186],
            [s * -34, -222],
          ],
          [17, 16, 12, 2],
        ),
        OLD_BONE,
        { to: BONE, axis: [0, -60, 0, -220] },
      );
    brush.fire(0, -168, 30, 44, time, 4, { sparks: 4 });
    brush.fill(
      blob(
        [
          [-134, 10],
          [-116, -54],
          [-62, -126],
          [-20, -182],
          [20, -182],
          [66, -126],
          [118, -54],
          [136, 10],
        ],
        9,
      ),
      '#6a2c3c',
      {
        to: '#2b1828',
        axis: [50, -180, -40, 12],
        inside: () => {
          const seams = [
            [
              [-12, -184],
              [-46, -110],
              [-84, -40],
              [-96, 12],
            ],
            [
              [12, -184],
              [48, -110],
              [86, -40],
              [98, 12],
            ],
          ];
          for (const p of seams) {
            brush.stroke(curve(p), '#ff5410', 7, 0.45);
            brush.stroke(curve(p), heat, 3);
          }
          brush.halo(0, -20, 118, 0.42, '#ff5a18');
          // Bands of teeth and dots that glow.
          const band = (y, n, wide, h) => {
            for (let i = 0; i < n; i++) {
              const x = (i / (n - 1) - 0.5) * wide;
              brush.stroke(
                [
                  [x - 9, y + h],
                  [x, y],
                  [x + 9, y + h],
                ],
                heat,
                4,
              );
              brush.fill(disc(x, y + h + 3, 2.6), GLOW[1], { glow: true });
            }
          };
          band(-24, 13, 276, 15);
          band(-120, 5, 100, 12);
          brush.fill(
            poly([
              [-150, 4],
              [150, 4],
              [150, 14],
              [-150, 14],
            ]),
            GLOW[2],
            { glow: true },
          );
        },
      },
    );
    for (const [x, lean] of [
      [-130, -22],
      [134, 22],
    ])
      brush.fill(
        tube(
          [
            [x, 12],
            [x * 1.08, -62],
            [x * 0.9, -112],
            [x * 0.66 - lean, -140],
          ],
          [17, 16, 11, 3],
        ),
        BONE,
        {
          to: OLD_BONE,
          axis: [0, -140, 0, 10],
          inside: () => {
            for (const y of [-30, -44, -58])
              brush.stroke(
                [
                  [x * 1.05 - 10, y],
                  [x * 1.05, y + 6],
                  [x * 1.05 + 10, y],
                ],
                heat,
                2.8,
              );
          },
        },
      );
    doorway(brush, 45, 82, time);
    brush.fill(
      blob(
        [
          [-64, -40],
          [-46, -84],
          [0, -104],
          [48, -84],
          [68, -38],
          [44, -66],
          [0, -84],
          [-42, -66],
        ],
        9,
      ),
      '#7a2c36',
      { to: '#3a1c2c', axis: [0, -100, 0, -40] },
    );
    // Bowls of coal.
    for (const [x, k] of [
      [-92, 0],
      [96, 0.4],
    ]) {
      brush.fill(
        tube(
          [
            [x - 12, 16],
            [x, -10],
            [x + 12, 16],
          ],
          [5, 7, 5],
        ),
        OLD_BONE,
        { size: 0.4 },
      );
      brush.fire(x, -12, 28, 40, time + k, 3, { light: 0.45 });
      brush.fill(
        blob(
          [
            [x - 20, -20],
            [x + 20, -20],
            [x + 11, -4],
            [x - 11, -4],
          ],
          9,
        ),
        '#2b1828',
        {
          size: 0.5,
          inside: () =>
            brush.stroke(
              [
                [x - 14, -13],
                [x - 6, -8],
                [x + 2, -13],
                [x + 10, -8],
              ],
              heat,
              2.8,
            ),
        },
      );
    }
    brush.at(
      [-18, -60],
      0,
      () =>
        sideSkull(brush, sway, { marks: '#ff5a18', ears: ['#4a2436', '#291728'], inner: GLOW[1] }),
      1.42,
    );
  },
};

export function drawSite2(g, version, time) {
  sites[version](new Brush(g), time);
}
export function drawLodge2(g, version, time) {
  lodges[version](new Brush(g), time, (k) => wave(time, k) * 4);
}
