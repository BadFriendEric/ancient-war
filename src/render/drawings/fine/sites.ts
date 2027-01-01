// Where gatherers work, in version 2: a sleeping giant of each element, with half closed eyes. As wide as in version 1,
// with the faces high up, because gatherers stand in front. Everything repeats every two seconds.
import type { ElementType } from '../../../sim';
import { blob, both, Brush, type Cloth, CLOTHS, type Color, curve, cycle, DARK, disc, luck, mix, type Point, poly, TAU, tube, wave } from './brush';
import { boulder, funnel, motes } from './parts';

const { fire: FIRE, water: WATER, earth: EARTH, air: AIR } = CLOTHS;

/** A half closed eye, because it sleeps. `side` is -1 for the left one. */
export function sleepy(brush: Brush, x: number, y: number, side: number, size: number, open: number, lid: Color, { glow, halo }: Pick<Cloth, 'glow' | 'halo'>): void {
  const at = (dx: number, dy: number): Point => [x + side * dx * size, y + dy * size];
  brush.halo(x, y, 30 * size, 0.5, halo);
  brush.light(poly([at(-16, 7), at(-8, -8), at(18, -15), at(14, 9), at(0, 14)]), DARK);
  brush.light(blob([at(-10, 5), at(-4, -3 - open * 2), at(13, -8 - open * 3), at(10, 6), at(0, 9)], 8), glow[2]);
  brush.light(blob([at(-6, 5), at(-1, -2 - open * 2), at(9, -5 - open * 2), at(7, 5), at(0, 7)], 8), glow[1]);
  brush.light(blob([at(-1, 4), at(4, -2 - open), at(6, 3)], 8), glow[0]);
  brush.fill(poly([at(-20, 2), at(-12, -11), at(20, -21), at(24, -13), at(16, -8 - open * 4), at(-7, -1 - open * 2)]), lid, { size: 0.5 });
}

/** A column of rock with a light top. */
function pillar(brush: Brush, x: number, y: number, w: number, h: number, [top, main, low]: readonly [Color, Color, Color]): void {
  const p = w / 2;
  brush.fill(poly([[x - p, y], [x - p, y - h], [x - p * 0.3, y - h - 9], [x + p, y - h - 4], [x + p, y]]), main, {
    to: low, axis: [0, y - h, 0, y], size: 0.7,
    inside: () => { brush.light(poly([[x - p, y - h], [x - p * 0.3, y - h - 9], [x + p, y - h - 4], [x + p * 0.2, y - h + 6]]), top); },
  });
}
const rock = (brush: Brush, x: number, y: number, w: number, h: number, color: Color, top: Color) => {
  brush.fill(poly([[x - w * 0.5, y], [x - w * 0.56, y - h * 0.5], [x - w * 0.2, y - h], [x + w * 0.3, y - h * 0.94], [x + w * 0.56, y - h * 0.4], [x + w * 0.5, y]]), color, {
    size: 0.7, inside: () => { brush.light(poly([[x - w * 0.56, y - h * 0.5], [x - w * 0.2, y - h * 1.1], [x + w * 0.4, y - h], [x + w * 0.1, y - h * 0.62]]), top); },
  });
};

/** A burning mountain. Lava runs from its jaws. */
function fire(brush: Brush, time: number): void {
  const heat = 0.5 + 0.5 * wave(time);
  const [hot, warm, deep] = FIRE.glow;
  brush.light(disc(0, 6, 122, 36), '#38242e');
  brush.halo(0, 14, 120, 0.4, '#ff6a18');
  for (const points of [[[-106, 4], [-82, 12], [-54, 8]], [[106, 2], [84, 15], [58, 10]], [[-74, 27], [-46, 20]], [[78, 26], [50, 21]]] as Point[][]) {
    brush.stroke(curve(points), deep, 6);
    brush.stroke(curve(points), mix(deep, hot, heat * 0.8), 2.4);
  }
  for (const [x, y, w, h] of [[-98, 0, 22, 46], [-78, -6, 26, 80], [100, -2, 22, 56], [80, -8, 26, 96], [-58, -14, 24, 104], [60, -14, 24, 112]] as const) pillar(brush, x, y, w, h, ['#a08a98', '#6a5265', '#3c2a3c']);
  brush.fire(0, -98, 66, 78, time, wave(time, 1) * 6, { sparks: 5 });
  brush.fill(poly([[-86, 14], [-74, -40], [-54, -72], [-40, -112], [-34, -122], [-17, -108], [3, -114], [22, -106], [36, -124], [46, -100], [58, -68], [78, -38], [90, 14]]), '#8d6a74', {
    to: '#4a3240', axis: [20, -120, -10, 14],
    inside: () => {
      // Flat sides of rock, and layers.
      const side = (points: readonly Point[], color: string, alpha: number) => { brush.faint(alpha, () => { brush.light(poly(points), color); }); };
      side([[-40, -112], [-54, -72], [-86, 14], [-60, 14], [-44, -40]], '#38243a', 0.5);
      side([[46, -100], [30, -84], [58, -30], [90, 14], [78, -38], [58, -68]], '#b98e8a', 0.55);
      side([[-17, -108], [-10, -84], [14, -84], [22, -106], [3, -114]], '#5a3c48', 0.8);
      for (const y of [-26, -8]) {
        brush.stroke([[-90, y + 6], [-62, y], [-50, y + 5]], '#38243a', 3, 0.6);
        brush.stroke([[92, y + 6], [66, y - 1], [52, y + 5]], '#38243a', 3, 0.6);
      }
      // The rock is lit by the lava.
      brush.halo(0, 0, 74, 0.6, '#ff5a18');
    },
  });
  brush.light(poly([[-40, -118], [-17, -106], [3, -112], [22, -104], [38, -120], [30, -94], [14, -88], [10, -72], [2, -90], [-12, -84], [-18, -96], [-28, -92]]), warm, deep, [0, -114, 0, -74]);
  both((side) => {
    brush.fill(tube([[side * 48, -70], [side * 82, -90], [side * 86, -136]], [25, 18, 2]), '#54404e', { to: '#2f2030', axis: [0, -130, 0, -66] });
    for (const q of [0.3, 0.5]) brush.stroke([[side * (62 + q * 26), -88 - q * 20], [side * (72 + q * 26), -76 - q * 20]], '#8d7482', 2.6, 0.7);
    sleepy(brush, side * 27, -56, side, 1.12, heat, '#5a4250', FIRE);
  });
  // Its jaws.
  brush.light(poly([[-44, 12], [-39, -26], [-18, -40], [18, -40], [39, -26], [46, 12]]), DARK);
  const lava = (points: readonly Point[], color: string, i: number) => { brush.light(blob(points.map(([x, y]): Point => [x + (y > 10 ? wave(time, i + y) * 1.5 : 0), y]), 7), color); };
  lava([[-30, 0], [-24, -24], [0, -31], [24, -24], [30, 0], [62, 20], [30, 36], [-26, 37], [-62, 21]], deep, 0);
  lava([[-20, 2], [-15, -20], [15, -20], [20, 2], [44, 18], [16, 29], [-20, 29], [-42, 18]], warm, 1);
  lava([[-9, 0], [-6, -14], [6, -14], [9, 0], [20, 15], [0, 21], [-20, 15]], hot, 2);
  for (const [x, y, s] of [[-34, 22, 1], [30, 25, 0.8], [6, 30, 0.7]] as const) brush.fill(blob([[x - 10 * s, y + wave(time, x) * 1.5], [x, y - 5 * s], [x + 11 * s, y], [x + 2 * s, y + 5 * s]]), '#4a2a34', { size: 0.4 });
  for (let i = 0; i < 4; i++) {
    const run = cycle(time / 2, i / 4);
    const s = 7 * Math.sin(run * Math.PI);
    brush.light(disc((luck(i + 2) - 0.5) * 52 * run, -16 + 38 * run, s, s * 0.45), hot);
  }
  for (const [x, long] of [[-29, 23], [-11, 15], [11, 15], [29, 23]] as const) brush.fang(x, -39, 7, long, 0, '#8d7482', '#4a3240');
  rock(brush, -94, 26, 28, 20, '#5f4958', '#8d7482');
  rock(brush, 98, 26, 30, 24, '#5f4958', '#8d7482');
  motes(brush, time, 8, 110, -92, 96, [warm, deep]);
}

/** A beast of stone with fins. The spring pours from its open mouth. */
function water(brush: Brush, time: number): void {
  const [hot, warm, bright] = WATER.glow;
  const beat = 0.5 + 0.5 * wave(time);
  brush.light(blob([[-122, 6], [-86, -22], [0, -30], [90, -22], [124, 6], [76, 40], [-72, 40]], 6), '#4d5468');
  brush.halo(0, 14, 118, 0.45, WATER.halo);
  // Fins of crystal, that glow in turn.
  for (const [x, top, base, k] of [[-64, -118, 26, 2], [64, -118, 26, 2], [-35, -156, 28, 1], [35, -156, 28, 1], [0, -184, 32, 0]] as const) {
    const lit = 0.5 + 0.5 * wave(time, -k);
    const tip: Point = [x * 1.3, top];
    brush.halo(x * 1.2, top + 30, 34, 0.25 + lit * 0.3, WATER.halo);
    brush.fill(poly([[x - base / 2, -74], [x * 1.22 - base * 0.3, top + 26], tip, [x * 1.22 + base * 0.34, top + 34], [x + base / 2, -74]]), mix(warm, hot, lit * 0.5), {
      to: '#1c62c8', axis: [...tip, x, -70], shade: 0.2, size: 0.5,
      inside: () => {
        brush.light(poly([[x - base / 2, -74], [x * 1.22 - base * 0.3, top + 26], tip, [x * 1.12, -74]]), mix(warm, hot, 0.35 + lit * 0.5), bright, [...tip, x, -70]);
        brush.stroke([tip, [x * 1.12, -74]], hot, 2.4, 0.8);
      },
    });
  }
  const [STONE, LIT, LOW] = ['#8f93a4', '#c0c6d2', '#565b70'];
  brush.fill(poly([[-84, 8], [-90, -46], [-72, -92], [-30, -116], [30, -116], [72, -92], [90, -46], [84, 8]]), STONE, {
    to: LOW, axis: [0, -116, 0, 8],
    inside: () => {
      brush.light(poly([[-30, -118], [30, -118], [17, -78], [0, -64], [-17, -78]]), LIT, STONE, [0, -118, 0, -64]);
      brush.light(poly([[-92, -46], [-72, -94], [-46, -108], [-58, -66], [-74, -30], [-76, 10], [-90, 10]]), '#a6abba', '#6a6f84', [-60, -100, -84, 8]);
      // Lines that the water cut into it.
      both((side) => { for (const k of [0, 1, 2]) brush.stroke(curve([[side * (58 + k * 9), 8], [side * (62 + k * 8), -14], [side * (54 + k * 9), -34]]), '#474c62', 3, 0.7); });
      brush.halo(0, 0, 76, 0.6, WATER.halo);
    },
  });
  both((side) => {
    // Moss, and drops that fall from it.
    brush.fill(blob([[side * 94, -30], [side * 80, -92], [side * 50, -112], [side * 34, -110], [side * 52, -94], [side * 60, -80], [side * 68, -78], [side * 74, -56], [side * 82, -54]], 6), EARTH.main, { to: EARTH.dark, axis: [0, -110, 0, -30], size: 0.7 });
    const drop = cycle(time / 2, side * 0.2);
    brush.light(disc(side * 85, -46 + drop * 44, 2.6, 4.4), mix(warm, hot, 0.5));
    brush.fill(poly([[side * 80, -34], [side * 114, -50], [side * 122, -30], [side * 104, -26], [side * 116, -12], [side * 82, -14]]), '#54a8e8', { to: '#1d4888', axis: [side * 120, 0, side * 80, 0], size: 0.5, inside: () => { brush.stroke([[side * 82, -24], [side * 118, -34]], hot, 2, 0.7); } });
    sleepy(brush, side * 42, -70, side, 1.08, beat, '#6a7086', WATER);
  });
  // Marks of light on its brow.
  brush.crack([[-12, -104], [0, -92], [12, -104]], 6, WATER.glow);
  brush.light(disc(0, -80, 4.4), mix(bright, hot, beat));
  brush.light(blob([[-48, 6], [-44, -42], [0, -58], [44, -42], [48, 6]], 7), DARK);
  // The spring.
  const run = (k: number) => wave(time * 2, k) * 1.6;
  brush.light(poly([[-30, -44], [30, -44], [40 + run(0), 10], [-40 + run(1), 10]]), '#1c62d8');
  brush.light(poly([[-24, -46], [24, -46], [32 + run(2), 10], [-32 + run(3), 10]]), bright);
  for (const [x, w] of [[-17, 8], [-3, 10], [13, 8], [23, 4]] as const) brush.light(poly([[x - w / 2, -47], [x + w / 2, -47], [x * 1.4 + w * 0.7 + run(x), 10], [x * 1.4 - w * 0.7 + run(x), 10]]), warm);
  for (let i = 0; i < 7; i++) {
    const fall = cycle(time, i / 7);
    const x = -22 + ((i * 19) % 45);
    brush.stroke([[x, -44 + fall * 36], [x * 1.08, -30 + fall * 38]], '#ffffff', 4 * Math.sin(fall * Math.PI));
  }
  for (const [x, long] of [[-36, 24], [-16, 15], [16, 15], [36, 24]] as const) brush.fang(x, -52, 8, long, 0, '#eef2f4', '#9aa2b4');
  // The pool, with rings and foam where the water lands.
  brush.light(disc(0, 14, 100, 25), '#17458f');
  brush.light(disc(0, 13, 94, 21), '#2f86dc', '#1c62c8', [0, -8, 0, 34]);
  const { g } = brush;
  for (let i = 0; i < 3; i++) {
    const grow = cycle(time / 2, i / 3);
    g.lineWidth = 5 * (1 - grow) + 0.5;
    g.strokeStyle = i % 2 ? hot : warm;
    g.stroke(disc(0, 12, 26 + grow * 62, (26 + grow * 62) * 0.22));
  }
  brush.foam(Array.from({ length: 9 }, (_, i) => { const hop = cycle(time, i / 9); return [(i - 4) * 10.5, 8 - Math.sin(hop * Math.PI) * 9, 7.5 - hop * 2.5] as const; }));
  for (const [x, y] of [[-66, 18], [62, 20]] as const) {
    brush.fill(disc(x, y + wave(time, x) * 1.5, 11, 5), EARTH.light, { to: EARTH.mid, axis: [x - 8, y, x + 10, y], size: 0.3 });
    brush.light(disc(x + 2, y - 3 + wave(time, x) * 1.5, 4, 3), '#ffd6e8');
  }
  for (const [x, y, r] of [[-98, 16, 16], [-78, 30, 12], [84, 28, 14], [106, 13, 13]] as const) boulder(brush, [x, y], r, { moss: r > 13, tint: '#b8c4d8' });
}

/** A head of mossy stone, crowned with crystals. */
function earth(brush: Brush, time: number): void {
  const [hot, warm, deep] = EARTH.glow;
  brush.light(disc(0, 6, 122, 36), '#3e4a32');
  brush.halo(0, 8, 116, 0.35, EARTH.halo);
  const crystal = (x: number, y: number, w: number, h: number, lean: number, k: number) => {
    const lit = 0.5 + 0.5 * wave(time, k);
    const p = w / 2;
    brush.at([x, y], lean, () => {
      brush.halo(0, -h * 0.6, h * 0.6, 0.16 + lit * 0.28, EARTH.halo);
      brush.fill(poly([[-p * 0.8, 0], [-p, -h * 0.72], [0, -h], [p, -h * 0.66], [p * 0.8, 0]]), deep, {
        to: '#2c5a2a', axis: [0, -h, 0, 0], shade: 0.2, size: 0.4,
        inside: () => {
          brush.light(poly([[-p * 0.8, 0], [-p, -h * 0.72], [0, -h], [-p * 0.1, -h * 0.6], [-p * 0.1, 0]]), mix(warm, hot, lit * 0.6), deep, [0, -h, 0, 0]);
          brush.light(poly([[-p, -h * 0.72], [0, -h], [p * 0.35, -h * 0.76], [-p * 0.1, -h * 0.6]]), mix(warm, hot, 0.3 + lit * 0.7));
          brush.stroke([[-p * 0.1, -h * 0.6], [-p * 0.1, 0]], hot, 1.6, 0.7);
        },
      });
    });
  };
  crystal(-56, -74, 28, 66, -0.66, 2.4);
  crystal(56, -74, 28, 70, 0.66, 3.6);
  crystal(-28, -90, 33, 78, -0.28, 1.2);
  crystal(30, -90, 31, 74, 0.32, 4.8);
  crystal(0, -90, 40, 94, 0.02, 0);
  const [STONE, LIT, LOW] = ['#959386', '#c3c0ae', '#5a5b58'];
  brush.fill(poly([[-78, 14], [-90, -38], [-78, -82], [-36, -106], [36, -106], [78, -82], [92, -38], [80, 14]]), STONE, {
    to: LOW, axis: [0, -100, 0, 14],
    inside: () => {
      brush.light(poly([[-92, -38], [-80, -84], [-56, -80], [-66, -38], [-62, 16], [-80, 16]]), LIT, STONE, [-80, -84, -70, 14]);
      for (const y of [-10, 4]) { brush.stroke([[-84, y], [-60, y - 3], [-48, y + 4]], '#4a4c4c', 3, 0.6); brush.stroke([[86, y], [62, y - 4], [50, y + 3]], '#4a4c4c', 3, 0.6); }
      brush.stroke([[34, -30], [42, -16], [36, -4], [44, 8]], '#4a4c4c', 3, 0.7);
    },
  });
  // Hair of moss, with small flowers.
  brush.fill(blob([[-92, -40], [-86, -84], [-40, -117], [38, -117], [84, -86], [94, -40], [80, -58], [74, -74], [58, -62], [42, -86], [16, -74], [-6, -93], [-28, -74], [-46, -90], [-62, -58], [-76, -72], [-82, -52]], 8), EARTH.light, { to: EARTH.dark, axis: [0, -116, 0, -50], size: 0.9 });
  for (const [x, y, c] of [[-70, -86, 0], [-44, -102, 1], [-14, -104, 2], [22, -104, 0], [52, -96, 1], [76, -78, 2]] as const) {
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; brush.light(disc(x + Math.cos(a) * 3.4, y + Math.sin(a) * 3, 2.6), ['#fff3c4', '#ffb35c', '#ffd6e8'][c] ?? '#ffffff'); }
    brush.light(disc(x, y, 2), '#d5562a');
  }
  both((side) => {
    sleepy(brush, side * 34, -44, side, 1.2, 0.5 + 0.5 * wave(time), '#6c6d66', EARTH);
    // Marks of light on its cheeks.
    brush.crack([[side * 76, -36], [side * 62, -24], [side * 74, -12], [side * 60, 0]], 6.5, EARTH.glow);
    // Ferns at its feet.
    for (const [x, turn] of [[-0.8, -0.6], [0, 0], [0.8, 0.6]] as const) brush.fill(blob([[side * 92 + x * 8, 22], [side * 92 + x * 18 - 5, 4], [side * 92 + x * 26, -14 + Math.abs(turn) * 10 + wave(time, x) * 1.5], [side * 92 + x * 18 + 5, 6]], 7), x === 0 ? EARTH.light : EARTH.main, { size: 0.35 });
  });
  brush.fill(poly([[-14, -50], [13, -50], [20, -14], [0, -6], [-20, -14]]), '#aeaca0', { to: '#77776f', axis: [0, -50, 0, -6], size: 0.6 });
  brush.light(poly([[-14, -16], [-4, -13], [-8, -9]]), DARK);
  brush.light(poly([[14, -16], [4, -13], [8, -9]]), DARK);
  brush.light(poly([[-40, 8], [-32, -5], [32, -5], [40, 8], [28, 15], [-28, 15]]), DARK);
  for (const [x, long] of [[-22, 20], [22, 20], [-7, 11], [7, 11]] as const) brush.at([x, 14], Math.PI, () => { brush.fang(0, 0, 8, long, 0, '#eae6d2', '#a8a28c'); });
  crystal(-100, 14, 22, 46, -0.24, 1);
  crystal(-82, 24, 18, 30, 0.2, 2);
  crystal(102, 12, 22, 50, 0.22, 3);
  // Mushrooms.
  for (const [x, y, s] of [[-54, 32, 1], [58, 32, 1.1], [74, 26, 0.7]] as const) {
    brush.fill(tube([[x, y], [x, y - 9 * s]], [5 * s, 4 * s]), '#fdf3dc', { size: 0.3 });
    brush.fill(blob([[x - 10 * s, y - 8 * s], [x - 6 * s, y - 17 * s], [x + 6 * s, y - 17 * s], [x + 10 * s, y - 8 * s]], 6), '#e4602f', { size: 0.35 });
    brush.light(disc(x - 3 * s, y - 13 * s, 1.8 * s), '#fff3c4');
    brush.light(disc(x + 4 * s, y - 11 * s, 1.4 * s), '#fff3c4');
  }
  motes(brush, time, 6, 170, -20, 100, [hot, warm], 3.6);
}

/** A spirit of the wind, caught between two horns of stone. Its streamers show where it blows. */
function air(brush: Brush, time: number): void {
  brush.light(blob([[-122, 10], [-88, -16], [-30, -28], [34, -30], [92, -16], [122, 10], [46, 38], [-56, 38]], 6), '#8b9c92', '#6a7a76', [0, -30, 0, 38]);
  // Rings that the wind drew into the sand.
  const { g } = brush;
  g.strokeStyle = '#b9cbbf';
  g.lineWidth = 3;
  for (const r of [56, 82, 106]) g.stroke(disc(0, 8, r, r * 0.27));
  both((side) => {
    brush.horn([[side * 56, 14], [side * 104, -52], [side * 100, -124], [side * 50, -182]], [44, 37, 23, 2], { color: '#a9adb8', dark: '#6c7080', rings: 2 });
    for (const [x, y, turn] of [[90, -34, 0.6], [102, -72, 0.1], [94, -112, -0.35]] as const) brush.at([side * x, y], side * turn, () => {
      brush.crack([[-14, 0], [-5, -4], [5, 4], [14, 0]], 6.5, ['#ffffff', '#d6fff5', '#4fa9a6']);
    });
    boulder(brush, [side * 82, 14], 15, { tint: '#c4d4d0' });
    // A streamer on each horn.
    const s = (n: number) => wave(time, n + side) * 7;
    const [x, y] = [side * 98, -128];
    const c = side < 0 ? FIRE : AIR;
    const p: Point[] = [[x, y], [x + 14, y + 16 + s(0)], [x + 26, y + 38 + s(1.3)], [x + 22, y + 68 + s(2.6)]];
    brush.fill(tube(p, [15, 18, 14, 2]), c.light, { to: c.mid, axis: [x, y, x + 20, y + 66], size: 0.5, inside: () => { brush.stroke(curve(p), c.dark, 2, 0.5); } });
    brush.fill(tube([[x - 15, y + 4], [x + 15, y - 4]], [9, 9]), '#8a5638', { size: 0.3 });
  });
  brush.light(disc(0, -2, 44, 12), '#4f6466');
  brush.halo(0, -90, 90, 0.4, AIR.halo);
  funnel(brush, 134, 17, 62, time, 7, 21);
  // Its face, in the widest part.
  const x = wave(time, 4.4) * 6;
  both((side) => { sleepy(brush, side * 22 + x, -100, side, 1.2, 0.5 + 0.5 * wave(time), '#5f9ea4', { glow: ['#ffffff', '#ffe0a0', '#ffb35c'], halo: '#ffd98a' }); });
  brush.stroke(curve([[-12 + x, -76], [-4 + x, -71], [6 + x, -72], [13 + x, -78]]), '#2f5f68', 4.5);
  // Stones and leaves that it carries around.
  for (let i = 0; i < 6; i++) {
    const a = time * Math.PI + (i / 6) * TAU;
    if (Math.sin(a) < -0.55) continue;
    const at: Point = [Math.cos(a) * (58 + (i % 3) * 9), -30 - i * 24 + Math.sin(a) * 13];
    if (i % 2 === 0) boulder(brush, at, 7 + (i % 3) * 2.4, { moss: false });
    else brush.at(at, a, () => { brush.fill(blob([[-10, 0], [0, -5], [11, 0], [0, 5]]), i % 3 ? EARTH.light : FIRE.light, { size: 0.3 }); });
  }
  for (const [gx, y] of [[-96, 26], [-88, 28], [74, 28], [100, 20], [107, 21]] as const) brush.stroke(curve([[gx, y], [gx + 3, y - 12], [gx + 9 + wave(time, gx) * 4, y - 22]]), '#c9a463', 4);
}

const SITES: Record<ElementType, (brush: Brush, time: number) => void> = { fire, water, earth, air };

export function drawFineSite(g: CanvasRenderingContext2D, element: ElementType, time: number): void {
  SITES[element](new Brush(g), time);
}
