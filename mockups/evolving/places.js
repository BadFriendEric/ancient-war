// The great lodge, fortified buildings, and the hint on the enemy's stronghold.
import { drawLodge, drawShrine, drawStronghold } from '../../src/render/drawings/buildings.ts';
import { at, blob, bloom, BONE, bright, burst, clamp, disc, ease, elementsOf, glowOf, HOLLOW, lit, mix, motes, PALETTES, Pen, pic, poly, ROCK, TAU, tube, WOOD } from './common.js';
import { EVOLVED } from './gatherers.js';

const ground = (g) => { g.fillStyle = '#1a162688'; g.fill(disc(0, 8, 190, 26)); };

// ---------- The great lodge ----------

/** `power`: 0 is empty and 1 is about to burst. */
function eggNest(g, kind, power, time, open) {
  const pen = new Pen(g);
  ground(g);
  for (const [x, top, tip] of [[-128, -190, -58], [-74, -262, -30], [74, -262, 30], [128, -190, 58]]) pen.fill(tube([[x, 12], [x * 1.3, top * 0.5], [x * 0.95, top * 0.94], [tip, top * 1.12]], [28, 25, 18, 3]), BONE, bright);
  const shake = power > 0.9 ? Math.sin(time * 34) * 3 : 0;
  const pulse = 1 + Math.sin(time * (2 + power * 4)) * 0.02 * (power > 0 ? 1 : 0);
  if (!open) at(g, shake, 0, pulse, () => {
    const shell = blob([[-66, -14], [-84, -98], [-46, -196], [0, -222], [46, -196], [84, -98], [66, -14], [0, 4]], 6);
    pen.fill(shell, power > 0 ? glowOf(kind)[2] : '#8a7d84', power > 0 ? lit : {});
    if (power > 0) {
      pen.fill(blob([[-48, -26], [-62, -98], [-34, -176], [0, -196], [34, -176], [62, -98], [48, -26], [0, -12]], 6), glowOf(kind)[1], lit);
      pen.fill(blob([[-28, -40], [-38, -96], [0, -160], [38, -96], [28, -40]], 6), glowOf(kind, 1)[0], lit);
      // Someone curled up inside.
      g.save(); g.globalAlpha *= 0.62;
      pen.fill(blob([[-30, -40], [-34, -84], [-16, -116], [16, -118], [36, -84], [26, -42], [0, -32]], 6), PALETTES[elementsOf(kind)[0]].deep, lit);
      for (const x of [-15, 13]) pen.fill(disc(x, -122, 10, 12), PALETTES[elementsOf(kind)[0]].deep, lit);
      g.restore();
    }
    for (const line of [[[-70, -78], [-30, -54], [18, -68], [76, -44]], [[-62, -150], [-14, -126], [30, -146], [64, -124]]]) pen.stroke(line, power > 0 ? '#fff7e0' : '#5f5560', 7);
  });
  else [[-60, 1], [-22, 0], [28, 2], [66, 1]].forEach(([x, k]) => pen.fill(poly([[x - 24, 4], [x - 20, -44 - k * 12], [x - 4, -26], [x + 8, -56 + k * 8], [x + 24, 4]]), mix('#fff3d8', glowOf(kind)[1], 0.35), bright));
  // The nest.
  for (let i = 0; i < 9; i++) pen.fill(tube([[-128 + i * 27, 14 - (i % 2) * 8], [-106 + i * 27, -14 + (i % 3) * 9], [-62 + i * 22, 6]], [12, 13, 7]), i % 2 ? WOOD : '#b98a4e');
  if (power > 0) motes(g, kind, 0, -120, 120, 190, 8, time, 1.6);
}

function beast(g, kind, power, time, open) {
  const pen = new Pen(g);
  ground(g);
  // A mossy back behind an enormous skull.
  pen.fill(blob([[-176, 10], [-182, -84], [-110, -176], [10, -206], [120, -170], [176, -80], [172, 10]], 7), '#6a5a52');
  pen.fill(blob([[-182, -84], [-110, -178], [10, -208], [120, -172], [172, -90], [100, -128], [30, -150], [-60, -132], [-120, -104]], 7), PALETTES.earth.main);
  for (const side of [-1, 1]) pen.fill(tube([[side * 74, -166], [side * 152, -190], [side * 190, -256], [side * 150, -310]], [42, 36, 22, 3]), BONE, bright);
  const shake = power > 0.9 ? Math.sin(time * 34) * 3 : 0;
  const jaw = open ? 34 : 0;
  at(g, shake, 0, 1, () => {
    pen.fill(poly([[-98, -108], [-104, 12], [104, 12], [98, -108]]), HOLLOW, lit);
    if (power > 0) {
      pen.fill(poly([[-60, 12], [-54, -62], [0, -84], [54, -62], [60, 12]]), glowOf(kind)[2], lit);
      pen.fill(poly([[-36, 12], [-32, -40], [0, -58], [32, -40], [36, 12]]), glowOf(kind, 1)[1], lit);
    }
    at(g, 0, -jaw, 1, () => {
      pen.fill(blob([[-116, -78], [-124, -150], [-72, -220], [0, -238], [72, -220], [124, -150], [116, -78], [62, -62], [0, -92], [-62, -62]], 8), BONE, bright);
      for (const x of [-96, -62, 62, 96]) pen.fill(poly([[x - 14, -76], [x + 14, -76], [x + (x < 0 ? 4 : -4), -22]]), BONE, bright);
      for (const side of [-1, 1]) {
        pen.fill(blob([[side * 24, -138], [side * 44, -172], [side * 86, -168], [side * 84, -132], [side * 52, -120]], 7), HOLLOW, lit);
        // Asleep when empty.
        if (power <= 0) pen.stroke([[side * 36, -144], [side * 56, -138], [side * 76, -146]], '#8f8478', 6);
        else { const r = 10 + power * 7 + Math.sin(time * 4) * 2; pen.fill(disc(side * 57, -146, r * 1.35), glowOf(kind)[2], lit); pen.fill(disc(side * 57, -146, r), glowOf(kind, 1)[1], lit); pen.fill(disc(side * 57, -146, r * 0.45), '#ffffff', lit); }
        pen.fill(poly([[side * 7, -112], [side * 20, -100], [side * 8, -92]]), HOLLOW, lit);
      }
      pen.stroke([[-34, -214], [0, -196], [34, -214]], power > 0 ? glowOf(kind)[2] : '#a08d70', 9);
    });
  });
  if (power > 0) motes(g, kind, 0, -60, 90, 230, 8, time, 1.6);
}

function tree(g, kind, power, time, open) {
  const pen = new Pen(g);
  ground(g);
  const bark = '#7a5a48';
  for (const side of [-1, 1]) {
    pen.fill(tube([[side * 40, -20], [side * 98, 0], [side * 148, 12]], [40, 24, 6]), bark);
    pen.fill(tube([[side * 30, -150], [side * 86, -200], [side * 128, -258]], [44, 28, 10]), bark);
  }
  pen.fill(tube([[0, 12], [0, -90], [0, -200], [6, -262]], [152, 112, 90, 34]), bark);
  const count = power > 0 ? 1 : 0;
  const crown = [[-128, -236, 52], [-72, -286, 62], [0, -312, 68], [74, -288, 62], [130, -238, 52], [-34, -240, 46], [40, -240, 46]];
  crown.forEach(([x, y, r], i) => {
    const s = Math.sin(time * 1.4 + i) * 3;
    pen.fill(disc(x + s, y, r, r * 0.8), count ? mix(PALETTES.earth.deep, glowOf(kind, i)[2], 0.35 + power * 0.5) : ['#4e6b40', '#5c7c48'][i % 2], power > 0 ? bright : {});
  });
  if (power > 0) crown.forEach(([x, y], i) => [0, 1, 2].forEach((k) => pen.fill(disc(x + Math.cos(k * 2.1 + i) * 27, y + Math.sin(k * 2.1 + i) * 19, 5 + power * 6), glowOf(kind, i + k)[k === 0 ? 0 : 1], lit)));
  const wide = open ? 1.25 : 1;
  pen.fill(blob([[-42 * wide, 10], [-46 * wide, -70], [0, -116 * wide], [46 * wide, -70], [42 * wide, 10]], 6), HOLLOW, lit);
  if (power > 0) { pen.fill(blob([[-30 * wide, 10], [-32 * wide, -62], [0, -96 * wide], [32 * wide, -62], [30 * wide, 10]], 6), glowOf(kind)[2], lit); pen.fill(blob([[-17, 10], [-18, -46], [0, -72], [18, -46], [17, 10]], 6), glowOf(kind, 1)[1], lit); }
  for (const [side, y] of [[-1, -118], [1, -118], [-1, -52], [1, -52]]) pen.stroke([[side * 54, y], [side * 66, y - 16], [side * 58, y - 32]], power > 0 ? glowOf(kind)[1] : '#a78a6e', 7);
  if (power > 0) motes(g, kind, 0, -200, 150, 160, 9, time, 1.6);
}

export const GREAT = [
  { name: 'A. The great egg', text: 'Ribs around a stone egg. You see the gatherer curled up inside, and it hatches.', draw: eggNest },
  { name: 'B. The sleeping beast', text: 'An enormous skull. Its eyes open and burn in the element, and it roars the gatherer out.', draw: beast },
  { name: 'C. The spirit tree', text: 'An old hollow tree. It blossoms in the element while someone is inside.', draw: tree },
];

/** Shaking, the burst, and the gatherer that leaps out. `t` runs from 0 to 1. */
export function comeOut(g, great, kind, t, time) {
  const B = 0.24;
  const open = t > B;
  great.draw(g, kind, open ? 0.6 * (1 - clamp((t - B) / 0.6)) + 0.01 : 0.92, time, open);
  if (!open) return;
  const p = (t - B) / (1 - B);
  const elements = elementsOf(kind);
  if (p < 0.4) {
    g.save();
    g.globalAlpha *= 1 - p / 0.4;
    for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU + 0.2; const r = 330 * ease(p / 0.35); g.fillStyle = glowOf(kind, i)[i % 2]; g.fill(poly([[Math.cos(a - 0.07) * 40, -90 + Math.sin(a - 0.07) * 40], [Math.cos(a) * r, -90 + Math.sin(a) * r], [Math.cos(a + 0.07) * 40, -90 + Math.sin(a + 0.07) * 40]])); }
    g.restore();
  }
  [-1, 1, -0.5, 0.5].forEach((k, i) => bloom(g, elements[i % elements.length], k * 130, 14, 1.9 - Math.abs(k) * 0.4, (p - Math.abs(k) * 0.07) / 0.42));
  burst(g, kind, 0, -110, 26, 260, p / 0.5);
  pic(g, `${elements[0]}-ring`, 0, 8, 4.4 * ease(p / 0.4), 0, 1 - p / 0.4, 0.34);
  const rise = clamp(p / 0.42);
  at(g, 0, 26 - Math.sin(rise * Math.PI) * 130, 0.4 + 0.5 * ease(p / 0.25), () => EVOLVED[0].draw(g, kind, time));
}

// ---------- Fortified buildings ----------

const buildings = { ranged: (g, time) => drawLodge(g, 'ranged', time), melee: (g, time) => drawLodge(g, 'melee', time), shrine: drawShrine };

export const FORTIFIED = [
  {
    name: 'A. Working on the roof',
    text: 'The gatherer climbs up and hammers, and sparks of its element fly. Busy and funny.',
    draw(g, building, kind, time) {
      buildings[building](g, time);
      const pen = new Pen(g);
      const top = building === 'shrine' ? [0, -222] : [62, -190];
      pen.fill(tube([[top[0] - 52, top[1] + 4], [top[0] + 58, top[1] + 4]], [13, 13]), WOOD);
      at(g, top[0], top[1], 0.92, () => EVOLVED[0].draw(g, kind, time, 'attack'));
      const hit = ((time % 1) - 0.46) / 0.35;
      burst(g, kind, top[0] + 62, top[1] - 10, 6, 52, hit);
    },
  },
  {
    name: 'B. Wrapped in the element',
    text: 'The element climbs over the whole building, and its gatherer stands guard at the door.',
    draw(g, building, kind, time) {
      const pen = new Pen(g);
      const flow = (x, y, k) => {
        const e = elementsOf(kind)[k % elementsOf(kind).length];
        const { glow, main } = PALETTES[e];
        if (e === 'fire') pen.flame([x, y], 54, 92, time + k * 0.3, glow, 0);
        else if (e === 'earth') { pen.fill(poly([[x - 32, y + 10], [x - 24, y - 46], [x + 2, y - 82 - (k % 2) * 16], [x + 24, y - 40], [x + 32, y + 10]]), ROCK); pen.fill(poly([[x - 24, y - 46], [x + 2, y - 82 - (k % 2) * 16], [x + 24, y - 40], [x, y - 52]]), main); pen.stroke([[x - 7, y - 36], [x + 5, y - 22], [x - 4, y - 6]], glow[1], 6); }
        else pic(g, `${e}-bloom${2 + (Math.floor(time * 5 + k) % 3)}`, x, y, 1.05);
      };
      for (const [i, [x, y]] of [[-132, -62], [-84, -128], [94, -128], [140, -62]].entries()) flow(x, y, i);
      buildings[building](g, time);
      for (const [i, x] of [-158, 158].entries()) flow(x, 14, i + 4);
      at(g, 92, 24, 1, () => EVOLVED[0].draw(g, kind, time));
    },
  },
  {
    name: 'C. Totem at the door',
    text: 'It plants a totem with a crest of its element and drums beside it. The calmest of the three.',
    draw(g, building, kind, time) {
      buildings[building](g, time);
      const pen = new Pen(g);
      const x = -168;
      const beat = Math.max(0, Math.sin(time * TAU));
      pen.fill(tube([[x, 18], [x, -70], [x, -168]], [34, 31, 27]), WOOD);
      elementsOf(kind).forEach((e, i) => { for (const y of [-28, -92]) pen.fill(tube([[x - 17, y - i * 20], [x + 17, y - i * 20]], [13, 13]), PALETTES[e].main, bright); });
      pen.fill(blob([[x - 34, -156], [x - 38, -200], [x, -224], [x + 38, -200], [x + 34, -156], [x, -142]], 7), PALETTES[elementsOf(kind)[0]].main, bright);
      for (const dx of [-15, 15]) pen.fill(disc(x + dx, -180, 8 + beat * 3), glowOf(kind)[0], lit);
      if (kind === 'fire') pen.flame([x, -212], 56, 76, time, PALETTES.fire.glow, 0);
      else for (const side of [-1, 1]) { pen.fill(tube([[x + side * 20, -210], [x + side * 44, -244]], [13, 5]), WOOD, bright); pen.fill(disc(x + side * 46, -250, 21, 16), PALETTES.earth.soft, bright); }
      g.lineWidth = 8; g.strokeStyle = glowOf(kind)[1];
      g.save(); g.globalAlpha *= 0.8 * (1 - (time % 1)); g.stroke(disc(x, 16, 40 + (time % 1) * 130, (40 + (time % 1) * 130) * 0.28)); g.restore();
      at(g, 98, 26, 1, () => EVOLVED[0].draw(g, kind, time, 'attack'));
    },
  },
];

// ---------- The enemy's hint ----------

const ORDER = ['mixed', 'earth', 'water'];
/** Marks that are already there, and the newest one at the moment it lands (`k` from 0 to 1). */
const badge = (g, kind, x, y, scale) => at(g, x, y, scale, () => {
  const pen = new Pen(g);
  if (kind === 'mixed') { pen.flame([-9, 22], 34, 54, 0.2, PALETTES.fire.glow, 0); pen.fill(tube([[0, 14], [22, 6], [18, -14], [2, -8], [8, 2]], [3, 9, 10, 7, 3]), PALETTES.air.glow[0], lit); }
  else if (kind === 'fire') pen.flame([0, 22], 40, 58, 0.2, PALETTES.fire.glow, 0);
  else if (kind === 'water') { pen.fill(blob([[0, -32], [18, 2], [10, 20], [-10, 20], [-18, 2]], 6), PALETTES.water.glow[2], lit); pen.fill(blob([[0, -14], [9, 6], [0, 14], [-9, 6]], 6), PALETTES.water.glow[1], lit); }
  else if (kind === 'earth') { pen.fill(poly([[-22, 6], [-12, -22], [12, -24], [22, 0], [12, 20], [-10, 20]]), PALETTES.earth.glow[2], lit); pen.fill(poly([[-12, 6], [0, -12], [12, 6], [0, 0]]), PALETTES.earth.glow[0], lit); }
  else { pen.fill(tube([[-20, 10], [4, 14], [20, 0], [8, -16], [-6, -8], [2, 0]], [3, 9, 11, 9, 6, 2]), PALETTES.air.glow[0], lit); }
});

export const HINT = [
  {
    name: 'A. Pennants on the towers',
    text: 'Each evolution adds a pennant to a line between the towers. They move closer together when there are more, up to eight.',
    marks(g, kinds, k, time) {
      const pen = new Pen(g);
      const [x0, y0, x1, y1] = [-172, -330, 172, -330];
      for (const x of [x0, x1]) pen.fill(tube([[x, -236], [x, -338]], [9, 7]), WOOD);
      pen.stroke([[x0, y0], [-60, y0 + 24], [60, y1 + 24], [x1, y1]], '#4a3830', 5);
      kinds.forEach((kind, i) => {
        const step = Math.min(70, 290 / (kinds.length - 1 || 1));
        const x = -138 + i * step;
        const y = y0 + 26 - Math.abs(x) * 0.13;
        const pop = i === kinds.length - 1 ? ease(k) : 1;
        at(g, x, y, Math.min(1, step / 58) * pop * (1 + (i === kinds.length - 1 ? Math.sin(clamp(k) * Math.PI) * 0.7 : 0)), () => {
          const s = Math.sin(time * 2 + i) * 4;
          pen.fill(poly([[-30, 0], [30, 0], [26 + s, 58], [s, 80], [-26 + s, 58]]), '#2a1f33', bright);
          badge(g, kind, s * 0.5, 34, 0.88);
        });
      });
    },
  },
  {
    name: 'B. Spirit fires on the horns',
    text: 'A flame of the element settles on the beast\'s horns and burns there. The most dramatic mark, but there is only room for five.',
    marks(g, kinds, k, time) {
      const spots = [[-117, -312], [117, -312], [-62, -300], [62, -300], [0, -318]];
      kinds.forEach((kind, i) => {
        const [x, y] = spots[i];
        const last = i === kinds.length - 1;
        elementsOf(kind).forEach((e, n) => new Pen(g).flame([x + n * 13, y + 24], 50 - n * 14, (last ? 74 + Math.sin(clamp(k) * Math.PI) * 70 : 74) - n * 18, time + i * 0.4, PALETTES[e].glow, 0));
      });
    },
  },
  {
    name: 'C. War paint on the skull',
    text: 'Marks painted on the skull above the gate. The easiest to miss, and there is only room for five.',
    marks(g, kinds, k) {
      const spots = [[0, -196], [-88, -122], [88, -122], [-88, -62], [88, -62]];
      kinds.forEach((kind, i) => {
        const [x, y] = spots[i];
        const pen = new Pen(g);
        const pop = i === kinds.length - 1 ? 1 + Math.sin(clamp(k) * Math.PI) * 1.1 : 1;
        if (i > 0) pen.fill(disc(x, y, 31), '#2a1f33', bright);
        badge(g, kind, x, y, 0.9 * pop);
      });
    },
  },
];

/** The stronghold flares and keeps the mark. `t` from 0 to 1. */
export function flare(g, hint, kind, t, time) {
  const elements = elementsOf(kind);
  const p = clamp((t - 0.12) / 0.4);
  const going = t > 0.12 && t < 0.52;
  if (going) {
    g.save();
    g.globalAlpha *= Math.sin(p * Math.PI) * 0.95;
    [-150, -80, 0, 80, 150].forEach((x, i) => {
      const e = elements[i % elements.length];
      new Pen(g).flame([x * 1.15, -70 + Math.abs(x) * 0.4], 210, 290 + (i % 2) * 50, time + i * 0.21, PALETTES[e].glow, 0);
    });
    g.restore();
  }
  drawStronghold(g, 1, time);
  const before = ORDER.filter((k) => k !== kind).slice(0, 2);
  hint.marks(g, t > 0.3 ? [...before, kind] : before, (t - 0.3) / 0.2, time);
  if (going) {
    elements.forEach((e, i) => bloom(g, e, (i ? 1 : -1) * 150, 18, 1.8, p));
    burst(g, kind, 0, -210, 20, 230, p);
  }
}
