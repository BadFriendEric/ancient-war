// The symbol beside the champion's house: the element your gatherers have brought in most.
import { drawChampionLodge } from '../../src/render/drawings/buildings.ts';
import { drawIcon } from '../../src/render/drawings/icons.ts';
import { PLACES } from '../../src/render/map.ts';
import { at, bloom, blob, BONE, clamp, disc, ease, label, lit, PALETTES, Pen, pic, poly, ROCK, tube, WOOD } from '../evolving/common.js';
import { ELEMENTS, NAMES } from './data.js';
import { drawField } from './field.js';
import { shine } from './pictures.js';

export const SYMBOLS = {
  brazier: { name: 'A: Altar', note: 'Your element burns, splashes, grows or whirls in a bowl of stone. It is alive, and you see the change from afar.' },
  banner: { name: 'B: Hide banner', note: 'A painted hide on a pole, with the symbol as large as possible. The easiest to recognise, but quieter.' },
  eye: { name: 'C: Burning eyes', note: 'The house itself changes: its eyes and antlers glow in your element, with the symbol on its forehead. Takes no room, but is the smallest.' },
};

function symbol(g, look, element, time, calm) {
  const [hot, warm, deep] = PALETTES[element].glow;
  const pen = new Pen(g);
  if (look === 'brazier') {
    at(g, 168, 0, 1, () => {
      pen.fill(disc(0, 6, 62, 14), '#1a1626', lit);
      pen.fill(poly([[-30, 6], [-18, -48], [18, -48], [30, 6]]), ROCK);
      pen.fill(blob([[-58, -78], [58, -78], [40, -42], [-40, -42]], 7), ROCK);
      pen.fill(disc(0, -78, 56, 13), deep, lit);
      shine(g, 0, -110, 130, warm, 0.8);
      const n = calm ? 0.45 : (time * 0.6) % 1;
      if (element === 'fire') { pen.flame([0, -72], 92, 118, calm ? 0.2 : time, [hot, warm, deep], 0); }
      else if (element === 'earth') {
        // Stones grow out of it, and a great gem floats above them.
        for (const [x, h, r] of [[-32, 0.6, -0.3], [32, 0.6, 0.3], [0, 0.7, 0]]) pic(g, `rock${(x + 32) % 3}`, x, -72, h, r);
        at(g, 0, -150 + (calm ? 0 : Math.sin(time * 2) * 6), 3, () => drawIcon(g, element));
      }
      else for (const late of [0, 0.5]) bloom(g, element, 0, -76, 1.25, 0.2 + ((n + late) % 1) * 0.55);
      at(g, 0, -22, 1.25, () => drawIcon(g, element));
    });
  } else if (look === 'banner') {
    at(g, 172, 0, 1, () => {
      const s = calm ? 0 : Math.sin(time * 2.4) * 6;
      pen.fill(disc(0, 6, 40, 10), '#1a1626', lit);
      pen.fill(tube([[0, 4], [0, -262]], [13, 10]), WOOD);
      pen.fill(tube([[-62, -238], [62, -242]], [10, 9]), WOOD);
      for (const x of [-62, 62]) pen.fill(poly([[x - 7, -238], [x + 7, -238], [x * 1.12, -276]]), BONE, { bright: true });
      pen.fill(poly([[-52, -234], [52, -236], [56 + s, -96], [28 + s, -110], [2 + s * 1.3, -80], [-24 + s, -108], [-50 + s, -92]]), deep);
      pen.fill(poly([[-42, -226], [42, -228], [45 + s, -118], [2 + s, -104], [-41 + s, -114]]), '#f3dfba', { bright: true });
      at(g, 2 + s * 0.5, -170, 3.1, () => drawIcon(g, element));
    });
  } else {
    shine(g, 0, -130, 190, warm, 0.75);
  }
}
function house(g, look, element, time, calm) {
  if (look === 'eye') symbol(g, look, element, time, calm);
  drawChampionLodge(g, time);
  if (look !== 'eye') { symbol(g, look, element, time, calm); return; }
  const [hot, warm, deep] = PALETTES[element].glow;
  const pen = new Pen(g);
  const flick = calm ? 1 : 1 + Math.sin(time * 8) * 0.1;
  pen.fill(disc(0, -226, 42), '#14101c', lit);
  g.strokeStyle = warm;
  g.lineWidth = 7;
  g.stroke(disc(0, -226, 42));
  at(g, 0, -226, 2.2, () => drawIcon(g, element));
  for (const s of [-1, 1]) for (const [w, c] of [[34, deep], [22, warm], [10, hot]]) pen.fill(tube([[s * 62, -120], [s * 96, -150 * flick], [s * 110, -196 * flick]], [w, w * 0.6, 1]), c, lit);
}

const GATHERED = { fire: 420, water: 130, earth: 260, air: 0 };
export function drawSymbols(g, look, time, calm) {
  g.fillStyle = '#5f7f45';
  g.fillRect(0, 0, 1280, 720);
  // Large, in all four elements. The last one shows how another element takes the lead.
  ELEMENTS.forEach((e, i) => {
    at(g, 138 + i * 318, 318, 0.68, () => house(g, look, e, time, calm));
    label(g, NAMES[e], 160 + i * 318, 362, { size: 26 });
  });
  g.fillStyle = '#241a30';
  g.fillRect(0, 380, 1280, 340);
  label(g, 'As large as in the game', 170, 414, { size: 24 });
  g.save();
  g.beginPath();
  g.rect(16, 428, 320, 280);
  g.clip();
  g.translate(16, 428 - 330);
  drawField(g);
  at(g, PLACES.champion.x, PLACES.champion.y + 34, 0.35, () => house(g, look, 'fire', time, calm));
  g.restore();

  label(g, 'Water takes the lead', 520, 414, { size: 24 });
  g.fillStyle = '#5f7f45';
  g.fillRect(352, 428, 336, 280);
  const t = time % 4;
  const k = clamp((t - 1.4) / 0.6);
  at(g, 480, 680, 0.74, () => {
    house(g, look, t < 1.7 ? 'fire' : 'water', time, calm);
    if (k > 0 && k < 1 && !calm) {
      const [x, y] = look === 'eye' ? [0, -190] : [170, -130];
      pic(g, 'water-ring', x, y, 0.6 + ease(k) * 1.9, k, 1 - k);
      for (let i = 0; i < 12; i++) pic(g, 'water-shard', x + Math.cos(i * 2.4) * 130 * ease(k), y + Math.sin(i * 2.4) * 130 * ease(k), 1.8 * (1 - k * 0.5), i, (1 - k) * 2);
    }
  });

  // What you see after tapping the house.
  label(g, 'After a tap on the house', 985, 414, { size: 24 });
  g.fillStyle = '#272d3a';
  g.beginPath();
  g.roundRect(706, 428, 558, 280, 18);
  g.fill();
  label(g, 'Your element: Fire', 730, 466, { size: 28, align: 'left', color: '#ffb02c', weight: 700 });
  label(g, 'Your powers build on what you gather most', 730, 498, { size: 24, align: 'left', weight: 500 });
  ELEMENTS.forEach((e, i) => {
    const y = 536 + i * 44;
    const w = 340 * (GATHERED[e] / 420);
    at(g, 748, y, 1.1, () => drawIcon(g, e));
    g.fillStyle = '#14161c';
    g.fillRect(780, y - 11, 340, 22);
    g.fillStyle = PALETTES[e].glow[e === 'earth' ? 2 : 1];
    g.fillRect(780, y - 11, w, 22);
    label(g, String(GATHERED[e]), 1250, y + 9, { size: 26, align: 'right', color: i === 0 ? '#ffb02c' : '#f5ecdd', weight: 700 });
  });
}
