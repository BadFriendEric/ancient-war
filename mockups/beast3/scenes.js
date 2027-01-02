// A place for every style. The far parts are painted once. Only what lies on the ground moves with the walk.
import { at, blendOf, brushed, canvas, css, curve, form, halo, luck, oval, ribbon, TAU } from './paint.js';

const hills = (g, W, y, high, color, seed, rough = 8) => {
  const top = Array.from({ length: 13 }, (_, i) => [(i / 12) * (W + 80) - 40, y - high * (0.3 + 0.7 * luck(seed + i)) - (i % 2) * rough]);
  g.fillStyle = color; g.fill(form([...top, [W + 60, y + 60, 1], [-60, y + 60, 1]]).path);
};
/** A palm that bends in the wind. */
function palm(g, x, y, s, trunk, leaf, lit) {
  const top = [x + 34 * s, y - 130 * s];
  g.fillStyle = trunk; g.fill(ribbon([[x, y], [x + 6 * s, y - 62 * s], top], [11 * s, 7 * s, 5 * s]).path);
  for (let i = 0; i < 9; i++) {
    const a = -2.9 + i * 0.36 + luck(i) * 0.1;
    const r = (58 + luck(i * 3) * 18) * s;
    const line = [top, [top[0] + Math.cos(a) * r * 0.55, top[1] + Math.sin(a) * r * 0.5 - 6 * s], [top[0] + Math.cos(a) * r, top[1] + Math.sin(a) * r * 0.35 + 24 * s]];
    brushed(g, line, i % 3 ? leaf : lit, 12 * s, 0.7);
    for (const [k, [px, py]] of curve(line, 5).entries()) if (k > 2) brushed(g, [[px, py], [px + 2 * s, py + 7 * s], [px - 1 * s, py + 15 * s]], i % 3 ? leaf : lit, 3.4 * s, 0.7);
  }
}

const SCENES = {
  painted: {
    far(g, W, H, G) {
      g.fillStyle = blendOf(g, [0, 0, 0, G], ['#2f6f9a', '#79b7b8', '#f6cf98', '#ffb27a']); g.fillRect(0, 0, W, H);
      halo(g, W * 0.76, G - 76, 190, '#fff0bd', 0.95); g.fillStyle = '#fff6d6'; g.fill(oval(W * 0.76, G - 76, 25).path);
      for (let i = 0; i < 46; i++) { const [x, y] = [luck(i) * W, 24 + luck(i * 3) * 150]; brushed(g, [[x - 60, y], [x, y - 7], [x + 70, y + 2]], css(i % 2 ? '#fff0cf' : '#f0a98a', 0.2), 7 + luck(i * 7) * 12); }
      hills(g, W, G - 42, 92, '#6c93a6', 3); hills(g, W, G - 22, 60, '#47788a', 9);
      g.fillStyle = blendOf(g, [0, G - 46, 0, G], ['#ffd9a0', '#3f9cab', '#24607e']); g.fillRect(0, G - 40, W, 44);
      for (let i = 0; i < 60; i++) { const y = G - 38 + luck(i) * 34; const x = luck(i * 3) * W; brushed(g, [[x - 20, y], [x, y - 1], [x + 20, y]], css('#fff2cc', 0.5), 1.7); }
      palm(g, W * 0.05, G + 6, 1.25, '#2f3d4f', '#2a5a58', '#7da65a'); palm(g, W * 0.9, G - 4, 0.8, '#3a4a5a', '#37686a', '#8fb06a');
    },
    land: ['#8fae5a', '#587f48', '#2c4b3c'],
    mark(g, i) { const c = ['#c9d77a', '#476f40', '#f7e6a4'][i % 3]; for (let n = 0; n < 6; n++) brushed(g, [[n * 3 - 8, 2], [n * 4 - 10, -7], [n * 5 - 14 + luck(i + n) * 6, -13 - luck(i * 3 + n) * 8]], c, 3); },
  },
  inked: {
    far(g, W, H, G) {
      g.fillStyle = blendOf(g, [0, 0, 0, G], ['#0b1030', '#1c2f66', '#3f6ba8', '#86b2d0']); g.fillRect(0, 0, W, H);
      halo(g, W * 0.68, 124, 250, '#cfeaff', 0.75); g.fillStyle = '#f4fbff'; g.fill(oval(W * 0.68, 124, 76).path);
      for (const [x, y, r] of [[-26, -22, 15], [20, 10, 21], [-16, 34, 10], [34, -32, 8]]) { g.fillStyle = css('#b9d6ec', 0.5); g.fill(oval(W * 0.68 + x, 124 + y, r).path); }
      for (let i = 0; i < 60; i++) { g.fillStyle = css('#ffffff', luck(i * 3)); g.fill(oval(luck(i) * W, luck(i * 5) * G * 0.6, 0.5 + luck(i * 7) * 0.9).path); }
      for (let i = 0; i < 24; i++) { const [x, y] = [luck(i * 9) * W, 90 + luck(i * 11) * 150]; brushed(g, [[x - 90, y + 4], [x, y - 3], [x + 100, y + 1]], css(i % 3 ? '#0e1740' : '#a9cbe6', 0.34), 5 + luck(i) * 14, 0.9); }
      hills(g, W, G - 26, 110, '#1b2c5c', 21, 26); hills(g, W, G - 6, 62, '#0b1230', 5, 18);
      for (let i = 0; i < 40; i++) { const y = G - 24 + luck(i) * 20; const x = W * 0.68 + (luck(i * 3) - 0.5) * 130; brushed(g, [[x - 16, y], [x, y], [x + 16, y]], css('#d9f0ff', 0.55), 1.5); }
      palm(g, W * 0.02, G + 8, 1.5, '#05060f', '#05060f', '#122046'); palm(g, W * 0.95, G + 2, 1.05, '#05060f', '#05060f', '#122046');
    },
    land: ['#1b2850', '#0a0f25', '#04050d'],
    mark(g, i) { for (let n = 0; n < 7; n++) brushed(g, [[n * 3 - 9, 3], [n * 4 - 10, -8], [n * 5 - 20 + luck(i + n) * 8, -16 - luck(i * 3 + n) * 14]], n === 3 ? '#5fa8e0' : '#04050d', 2.6); },
  },
  saga: {
    far(g, W, H, G) {
      g.fillStyle = blendOf(g, [0, 0, 0, G], ['#2aa4ec', '#7bd8f7', '#d9f7ee']); g.fillRect(0, 0, W, H);
      for (const [x, y, s] of [[70, 104, 1], [330, 66, 1.3], [520, 150, 0.8]]) for (const [c, d] of [['#a9def4', 7], ['#ffffff', 0]]) for (let i = 0; i < 7; i++) { g.fillStyle = c; g.fill(oval(x + (i - 3) * 21 * s, y + d - Math.sin((i / 6) * Math.PI) * 24 * s, (17 + luck(i) * 11) * s, (15 + luck(i) * 9) * s).path); }
      hills(g, W, G - 36, 120, '#58b7a0', 14, 20); hills(g, W, G - 30, 74, '#2f9a7c', 6, 14);
      g.fillStyle = '#1f9fdc'; g.fillRect(0, G - 46, W, 50); g.fillStyle = '#5fd6ee'; g.fillRect(0, G - 24, W, 30);
      for (let i = 0; i < 5; i++) brushed(g, Array.from({ length: 9 }, (_, n) => [i * 140 - 40 + n * 13, G - 34 + (i % 2) * 16 + (n % 2) * 3]), '#ffffff', 3);
      palm(g, W * 0.9, G + 4, 1.2, '#a8683e', '#1f8a5c', '#58c46a'); palm(g, W * 0.03, G, 0.95, '#a8683e', '#1f8a5c', '#58c46a');
    },
    land: ['#ffe3a2', '#f2c070', '#cf8f55'],
    mark(g, i) { if (i % 3 === 0) { g.fillStyle = '#ff8a72'; g.fill(form(Array.from({ length: 10 }, (_, n) => [Math.cos((n / 10) * TAU) * (n % 2 ? 3 : 8), Math.sin((n / 10) * TAU) * (n % 2 ? 1.6 : 4.4)])).path); } else { g.fillStyle = '#d99a5c'; g.fill(oval(0, 1, 8 + luck(i) * 8, 2).path); g.fillStyle = '#fff3c9'; g.fill(oval(1, -0.6, 6 + luck(i) * 6, 1.4).path); } },
  },
  reef: {
    far(g, W, H, G) {
      g.fillStyle = blendOf(g, [0, 0, 0, G], ['#1a78a8', '#1a4a92', '#231f6a', '#1a1250']); g.fillRect(0, 0, W, H);
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 7; i++) { const x = 30 + i * 92; g.fillStyle = blendOf(g, [0, 0, 0, G], ['rgba(130,240,255,0.2)', 'rgba(130,240,255,0)']); g.fill(form([[x, -10, 1], [x + 26 + luck(i) * 34, -10, 1], [x - 70 + luck(i) * 40, G, 1], [x - 130, G, 1]]).path); }
      g.restore();
      hills(g, W, G - 8, 110, '#2b2f86', 31, 30); hills(g, W, G + 2, 60, '#1b1a5e', 12, 20);
      const branch = (x, y, a, l, w, c, d, s) => { const e = [x + Math.cos(a) * l, y + Math.sin(a) * l]; g.lineCap = 'round'; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(...e); g.stroke(); if (d) for (const q of [-0.5, 0.45]) branch(...e, a + q + (luck(s + d + q) - 0.5) * 0.4, l * 0.72, w * 0.7, c, d - 1, s + q * 7); else halo(g, ...e, 9, '#ffd0f0', 0.7); };
      for (const [x, s, c] of [[40, 1.2, '#b0468f'], [118, 0.7, '#5a46c0'], [500, 1.3, '#7a3fb0'], [566, 0.8, '#c8508f']]) branch(x, G + 6, -1.57, 34 * s, 9 * s, c, 4, x);
      for (let i = 0; i < 50; i++) halo(g, luck(i) * W, luck(i * 3) * G, 3 + luck(i * 5) * 7, i % 3 ? '#7ff5ff' : '#ffb0e4', 0.55);
    },
    land: ['#4a3f9c', '#2a2270', '#120c3c'],
    mark(g, i) { const c = i % 2 ? '#ff7ccc' : '#4fe0e0'; for (let n = 0; n < 4; n++) { const [x, y] = [n * 5 - 8, -7 - luck(i + n) * 9]; brushed(g, [[x, 2], [x - 1, y * 0.5], [x, y]], '#6a5ad0', 3); halo(g, x, y, 7, c, 0.9); g.fillStyle = '#ffffff'; g.fill(oval(x, y, 1.2).path); } },
  },
  today: {
    far(g, W, H, G) { g.fillStyle = '#4a7c60'; g.fillRect(0, 0, W, H); g.fillStyle = '#3f6c5b'; g.fillRect(0, G - 26, W, H); },
    land: null,
    mark(g, i) { g.fillStyle = i % 2 ? '#5f9170' : '#35604f'; g.fill(oval(0, 0, 15, 3.4).path); },
  },
};

const made = new Map();
/** Paints the place. `walked` is how far the ground has moved. */
export function paintScene(g, name, W, H, G, walked, sharp) {
  const scene = SCENES[name];
  let back = made.get(name);
  if (back === undefined) {
    back = canvas(W * sharp, H * sharp);
    const s = back.getContext('2d');
    s.scale(sharp, sharp);
    scene.far(s, W, H, G);
    if (scene.land) { s.fillStyle = blendOf(s, [0, G - 14, 0, H], scene.land); s.fillRect(0, G - 14, W, H); }
    made.set(name, back);
  }
  g.drawImage(back, 0, 0, W, H);
  for (let i = 0; i < 16; i++) {
    const wide = W + 120;
    const x = ((((i * 47.3 + luck(i) * 30 - walked) % wide) + wide) % wide) - 60;
    const y = G - 8 + luck(i * 3) * (H - G + 2);
    at(g, [x, y], 0, () => scene.mark(g, i), 0.7 + (y - G + 10) / 60);
  }
}
