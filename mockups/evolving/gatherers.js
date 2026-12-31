// Gatherers that are ready to evolve, and what they become.
import { at, blob, bright, burst, disc, elementsOf, gatherer, glowOf, GOLD, HOLLOW, lit, mix, motes, PALETTES, Pen, poly, ROCK, TAU, tube, WOOD } from './common.js';

const spiral = (pen, r, turns, width, color, turn) => {
  const points = Array.from({ length: 22 }, (_, i) => { const k = i / 21; const a = turn + k * turns * TAU; return [Math.cos(a) * r * (0.16 + k * 0.84), Math.sin(a) * r * (0.16 + k * 0.84)]; });
  pen.fill(tube(points, points.map((_, i) => width * (0.35 + Math.sin((i / 21) * Math.PI * 0.8)))), color, lit);
};

// ---------- Ready to evolve ----------

export const READY = [
  {
    name: 'A. Stirring',
    text: 'A slow ring of light breathes at its feet and motes rise from it. Always visible, never sudden.',
    draw(g, kind, time) {
      const breath = 0.5 + 0.5 * Math.sin((time / 2.6) * TAU);
      elementsOf(kind).forEach((e, i) => {
        const { glow } = PALETTES[e];
        const r = 50 + i * 15 + breath * 10;
        g.save();
        g.globalAlpha *= 0.4 + breath * 0.5;
        g.fillStyle = `${glow[1]}66`;
        g.fill(disc(0, 0, r, r * 0.32));
        g.lineWidth = 7;
        g.strokeStyle = glow[i === 0 ? 2 : 0];
        g.stroke(disc(0, 0, r, r * 0.32));
        g.restore();
      });
      gatherer(g, elementsOf(kind)[0], time, { action: 'attack' });
      motes(g, kind, 0, -10, 46, 150, 7, time, 1.2);
    },
  },
  {
    name: 'B. Restless',
    text: 'It stops working every four seconds, hops and throws up a spark. Its ears stay lit in between.',
    draw(g, kind, time) {
      const t = (time % 4) / 4;
      const hop = t < 0.3 ? Math.abs(Math.sin((t / 0.3) * TAU)) * 34 : 0;
      at(g, 0, -hop, 1, () => {
        gatherer(g, elementsOf(kind)[0], time, {
          action: t < 0.3 ? 'idle' : 'attack',
          onHead: (pen) => [[-14, -56], [14, -60]].forEach(([x, y], i) => pen.fill(disc(x, y, 6.5, 8), glowOf(kind, i)[1], lit)),
        });
      });
      burst(g, kind, 0, -165, 9, 70, (t - 0.05) / 0.28);
    },
  },
  {
    name: 'C. Hatching seed',
    text: 'A seed of its element floats above its head. With two elements the seed is split in two colours.',
    draw(g, kind, time) {
      gatherer(g, elementsOf(kind)[0], time, { action: 'attack' });
      const pen = new Pen(g);
      const y = -182 + Math.sin((time / 2.4) * TAU) * 6;
      const seed = (k) => blob([[0, y - 32 * k], [21 * k, y - 4 * k], [15 * k, y + 21 * k], [-15 * k, y + 21 * k], [-21 * k, y - 4 * k]], 5);
      pen.fill(seed(1.28), '#fff7e0', lit);
      pen.fill(seed(1.05), glowOf(kind)[2], lit);
      if (kind === 'mixed') { g.save(); g.clip(seed(1.05)); g.fillStyle = PALETTES.air.glow[2]; g.fillRect(0, y - 60, 60, 120); g.restore(); }
      pen.fill(seed(0.6), glowOf(kind)[1], lit);
      pen.fill(disc(-4, y - 6, 4, 6), '#ffffff', lit);
    },
  },
];

// ---------- Evolved ----------

const collar = (pen) => { pen.fill(tube([[-26, -74], [0, -68], [25, -76]], [9, 11, 9]), GOLD[2], bright); pen.fill(disc(3, -66, 8), GOLD[1], bright); };

const flameFeathers = (pen, time) => [0, 1, 2, 3].forEach((i) => {
  const s = Math.sin(time * TAU * 0.5 + i) * 4;
  const tip = [-58 + i * 26 + s, -118 - (i % 3) * 13];
  pen.fill(tube([[-10 + i * 7, -48], [-34 + i * 17, -88], tip], [14, 19, 8]), PALETTES.air.main);
  pen.flame([tip[0], tip[1] + 14], 24, 40, time + i * 0.3, PALETTES.fire.glow, -8 + i * 4);
});

const CREST = {
  fire: { behindHead: (pen, t) => { pen.flame([-6, -36], 78, 100, t, PALETTES.fire.glow, -14); } , front: (pen, t) => pen.flame([-34, -22], 24, 40, t + 0.4, PALETTES.fire.glow, -12) },
  water: {
    behindHead: (pen, t) => {
      const s = Math.sin(t * Math.PI) * 5;
      pen.fill(blob([[-24, -18], [-70, -50 + s], [-46, -66], [-52, -108 - s], [-14, -92], [6, -128 + s], [22, -84], [28, -50]], 8), PALETTES.water.main, bright);
      for (const [a, b, c, d] of [[-10, -48, -42, -92], [2, -54, 4, -108], [-16, -36, -56, -54]]) pen.stroke([[a, b], [c, d + s * 0.5]], PALETTES.water.glow[1], 5);
    },
    front: (pen, t) => [0, 1, 2].forEach((i) => { const a = t * 1.6 + (i * TAU) / 3; pen.fill(disc(Math.cos(a) * 58, -62 + Math.sin(a) * 16, 9), PALETTES.water.glow[2], lit); pen.fill(disc(Math.cos(a) * 58 - 2, -64 + Math.sin(a) * 16, 4), PALETTES.water.glow[0], lit); }),
  },
  earth: {
    behindHead: (pen, t) => [-1, 1].forEach((side) => {
      const s = Math.sin(t * Math.PI + side) * 2;
      pen.fill(tube([[side * 12, -48], [side * 34, -80], [side * 30 + s, -112]], [15, 12, 5]), WOOD, bright);
      pen.fill(tube([[side * 30, -78], [side * 58, -90 + s]], [10, 4]), WOOD, bright);
      for (const [x, y, r] of [[30, -114, 19], [62, -94, 16], [44, -104, 13]]) pen.fill(disc(side * x + s, y + s, r, r * 0.82), x === 44 ? PALETTES.earth.soft : PALETTES.earth.main, bright);
    }),
    front: (pen) => { pen.fill(poly([[-46, -62], [-42, -84], [-22, -90], [-12, -72], [-20, -56]]), ROCK); pen.fill(poly([[-42, -84], [-22, -90], [-12, -72], [-28, -78]]), PALETTES.earth.soft); },
  },
  air: {
    back: (pen, t) => [0, 1].forEach((i) => pen.fill(tube([[-6, -72], [-48, -84 + i * 20 + Math.sin(t * 3 + i) * 6], [-84, -66 + i * 22 - Math.sin(t * 3 + i) * 7], [-116, -88 + i * 26]], [9, 13, 11, 2]), i ? PALETTES.air.main : PALETTES.air.soft)),
    behindHead: (pen, t) => [0, 1, 2, 3, 4].forEach((i) => { const s = Math.sin(t * Math.PI + i) * 4; pen.fill(tube([[-10 + i * 5, -48], [-46 + i * 19, -92 + (i === 2 ? -8 : 0)], [-66 + i * 27 + s, -126 - Math.sin((i / 4) * Math.PI) * 16]], [13, 20, 2]), i % 2 ? PALETTES.air.deep : PALETTES.air.main, bright); }),
  },
  mixed: { behindHead: flameFeathers, back: (pen, t) => pen.fill(tube([[-6, -72], [-48, -78 + Math.sin(t * 3) * 6], [-84, -58], [-112, -78]], [9, 14, 11, 2]), PALETTES.fire.soft) },
};

const eyes = (pen, x, y, gap = 13, size = 1) => [0, gap].forEach((dx) => { pen.fill(disc(x + dx, y, 4.6 * size, 6 * size), HOLLOW, lit); pen.fill(disc(x + dx + 1.2, y - 2, 1.7 * size), '#ffffff', lit); });
const SPIRIT = {
  fire(pen, t) {
    pen.flame([-26, 12], 28, 48, t + 0.3, PALETTES.fire.glow, -24);
    for (const x of [-9, 17]) pen.fill(poly([[x - 9, -16], [x + (x < 0 ? -5 : 5), -44], [x + 10, -14]]), PALETTES.fire.glow[2], lit);
    pen.fill(blob([[-28, 8], [-18, -20], [6, -28], [30, -16], [32, 8], [6, 22]], 7), PALETTES.fire.glow[2], lit);
    pen.fill(blob([[-14, 8], [-6, -10], [10, -14], [25, -6], [24, 9], [6, 16]], 7), PALETTES.fire.glow[1], lit);
    eyes(pen, 4, -3);
  },
  water(pen, t) {
    const s = Math.sin(t * TAU) * 7;
    pen.fill(blob([[-22, 0], [-56, -22 + s], [-46, 0], [-58, 20 + s]], 8), PALETTES.water.glow[1], lit);
    pen.fill(blob([[-2, -14], [-6, -44], [16, -20]], 7), PALETTES.water.glow[1], lit);
    pen.fill(blob([[-32, 0], [-6, -22], [24, -18], [36, 2], [20, 18], [-8, 18]], 7), PALETTES.water.glow[2], lit);
    pen.fill(blob([[-14, 6], [8, 2], [30, 8], [14, 16], [-6, 15]], 7), PALETTES.water.glow[0], lit);
    eyes(pen, 10, -3, 14);
  },
  earth(pen) {
    for (const x of [-22, 0, 20]) pen.fill(tube([[x, 8], [x - 1, 22]], [13, 12]), mix(ROCK, '#3a3430', 0.35));
    pen.fill(blob([[24, 10], [28, -10], [48, -12], [52, 4], [40, 14]], 7), mix(ROCK, '#ffffff', 0.2));
    pen.fill(poly([[-38, 10], [-34, -14], [-12, -34], [16, -32], [34, -12], [34, 10]]), ROCK);
    pen.fill(blob([[-34, -14], [-12, -36], [16, -34], [33, -12], [14, -16], [-4, -10], [-18, -18]], 7), PALETTES.earth.main, bright);
    pen.stroke([[-18, 4], [-6, -5], [6, 3], [18, -5]], PALETTES.earth.glow[1], 5);
    eyes(pen, 37, -1, 9, 0.8);
  },
  air(pen, t) { bird(pen, t, PALETTES.air.main, PALETTES.air.soft, PALETTES.air.deep); },
  mixed(pen, t) {
    pen.flame([-34, 18], 26, 52, t, PALETTES.fire.glow, -30);
    bird(pen, t, PALETTES.air.main, PALETTES.fire.soft, PALETTES.fire.main);
    pen.flame([8, -18], 22, 32, t + 0.5, PALETTES.fire.glow, -8);
  },
};
function bird(pen, t, main, soft, deep) {
  const f = Math.sin(t * TAU * 1.5) * 16;
  pen.fill(blob([[2, -4], [-22, -44 - f], [-54, -46 - f], [-26, -6]], 7), deep, bright);
  for (const k of [-8, 4]) pen.fill(tube([[-18, 6], [-44, 10 + k], [-60, 6 + k * 2]], [9, 8, 2]), main, bright);
  pen.fill(blob([[-28, 4], [-6, -16], [20, -20], [32, -6], [16, 14], [-10, 16]], 7), main, bright);
  pen.fill(poly([[29, -12], [50, -3], [28, 2]]), '#ffb347', bright);
  pen.fill(blob([[8, 0], [-14, -38 - f], [-46, -32 - f], [-20, 8]], 7), soft, bright);
  pen.fill(disc(18, -8, 5, 6.5), HOLLOW, lit); pen.fill(disc(19.5, -10, 2), '#ffffff', lit);
}

const CARRIED = {
  fire(pen, t) {
    const sun = (r, inner, n, turn) => poly(Array.from({ length: n * 2 }, (_, i) => { const a = turn + (i / n) * Math.PI; const k = i % 2 ? inner : r; return [Math.cos(a) * k, Math.sin(a) * k]; }));
    pen.fill(sun(74, 48, 9, t * 0.35), PALETTES.fire.glow[2], lit); pen.fill(sun(57, 40, 9, t * 0.35), PALETTES.fire.glow[1], lit); pen.fill(disc(0, 0, 31), PALETTES.fire.main, lit);
  },
  water(pen, t) {
    const s = Math.sin(t * Math.PI) * 4;
    pen.fill(blob([[-60, 44], [-76, -8], [-46, -62], [12, -76 + s], [60, -48], [54, -18 + s], [30, -34], [2, -30], [-10, 2], [0, 44]], 7), PALETTES.water.glow[2], lit);
    pen.fill(blob([[-46, 36], [-56, -6], [-32, -46], [12, -58 + s], [42, -42], [10, -44], [-20, -20], [-22, 20]], 7), PALETTES.water.glow[1], lit);
    for (const [x, y, r] of [[56, -66, 8], [72, -46, 6], [34, -82, 6]]) pen.fill(disc(x, y + s, r), PALETTES.water.glow[0], lit);
  },
  earth(pen) {
    pen.fill(poly([[-48, 56], [-56, -30], [-30, -78], [12, -88], [46, -60], [54, 0], [44, 56]]), ROCK);
    pen.fill(poly([[-56, -30], [-30, -78], [12, -88], [46, -60], [10, -66], [-22, -54]]), PALETTES.earth.main, bright);
    pen.stroke([[-34, 10], [-34, -26], [0, -52], [32, -26], [32, 10]], PALETTES.earth.glow[1], 8);
  },
  air(pen, t) { pen.fill(disc(0, 0, 62), '#4f8f90', lit); spiral(pen, 74, 1.7, 17, PALETTES.air.glow[0], t * 1.2); },
  mixed(pen, t) { CARRIED.fire(pen, t); pen.fill(disc(0, 0, 40), PALETTES.fire.deep, lit); spiral(pen, 58, 1.5, 15, PALETTES.air.glow[0], t * 1.2); },
};

export const EVOLVED = [
  {
    name: 'A. Grown crests',
    text: 'The element grows out of the hood: a burning mane, a fin, leafy boughs, a fan of feathers.',
    draw(g, kind, time, action = 'idle') {
      const c = CREST[kind];
      gatherer(g, elementsOf(kind)[0], time, { action, back: c.back, behindHead: c.behindHead, front: (pen, t) => { collar(pen); c.front?.(pen, t); } });
    },
  },
  {
    name: 'B. Spirit friends',
    text: 'A small spirit joins it: an ember cub, a fish, a stone tortoise, a wind bird, a fire bird.',
    draw(g, kind, time, action = 'idle') {
      gatherer(g, elementsOf(kind)[0], time, { action, front: collar });
      at(g, -56, -150 + Math.sin(time * 2.2) * 7, 1.15, () => SPIRIT[kind](new Pen(g), time));
    },
  },
  {
    name: 'C. Carried signs',
    text: 'A great sign of the element on its back: a sun, a wave, a standing stone, a spiral.',
    draw(g, kind, time, action = 'idle') {
      gatherer(g, elementsOf(kind)[0], time, { action, back: (pen, t) => at(g, -10, -98, 1.12, () => CARRIED[kind](pen, t)), front: collar });
    },
  },
];

