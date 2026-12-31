/* global Path2D */
// C: stone and shadow, woken by magic. Bodies are almost black. Only the carvings shine.
import { carved, CARVED, pieces } from './fighters.js';
import { crescent, embers, GROUND, H, light, out, part, poly, rnd, smooth, sparks, streak, TARGET, TAU, W } from './stage.js';

const [HOT, WARM, DEEP] = CARVED.hero;
const OLD = '#4a7dff';

function glyph(g, x, y, r, i) {
  // Invented signs, made of a few strokes each.
  g.beginPath();
  for (let k = 0; k < 5; k++) { const [a, b] = [Math.floor(rnd(i * 7 + k, 1) * 3) - 1, Math.floor(rnd(i * 7 + k, 2) * 3) - 1]; g.lineTo(x + a * r, y + b * r); }
  g.stroke();
}
export const carvings = {
  name: 'C: Living Carvings',
  note: 'Statues of black stone, woken by old magic. Light races through their carvings when they strike, and they break into glowing shards. The darkest, and the one where effects shine most.',
  paint(g) {
    const s = g.createLinearGradient(0, 0, 0, 300); s.addColorStop(0, '#04060f'); s.addColorStop(0.6, '#0c1430'); s.addColorStop(1, '#1d2c58'); g.fillStyle = s; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 170; i++) { g.globalAlpha = 0.2 + 0.8 * rnd(i, 4) ** 3; g.fillStyle = i % 7 ? '#dfe8ff' : '#ffd9a0'; const r = 0.5 + rnd(i, 6) * 1.1; g.beginPath(); g.arc(rnd(i, 2) * W, rnd(i, 3) * 280, r, 0, TAU); g.fill(); } g.globalAlpha = 1;
    // The stars above the temple.
    for (let i = 0; i < 26; i++) light(g, 60 + i * 23, 40 + i * 6 + Math.sin(i * 1.3) * 16, 58, i % 3 ? '#2a3f8a' : '#4a2f8a', 0.4);
    // The face of the temple: a beast, half sunk into the ground.
    const slab = (points, c) => { g.fillStyle = c; g.fill(poly(points)); };
    slab([[196, 300], [176, 176], [214, 96], [280, 66], [360, 66], [426, 96], [464, 176], [444, 300]], '#0d1228');
    slab([[214, 96], [280, 66], [360, 66], [426, 96], [404, 122], [320, 104], [236, 122]], '#1a2346');
    for (const k of [-1, 1]) { slab([[320 + k * 106, 104], [320 + k * 172, 92], [320 + k * 212, 18], [320 + k * 226, 104], [320 + k * 170, 152], [320 + k * 128, 150]], '#121935'); slab([[320 + k * 30, 176], [320 + k * 96, 150], [320 + k * 86, 192], [320 + k * 44, 200]], '#03040a'); }
    slab([[298, 150], [342, 150], [356, 232], [320, 250], [284, 232]], '#161e3e');
    for (const [x, h] of [[28, 206], [104, 160], [556, 190], [620, 226]]) { slab([[x - 20, 304], [x - 17, 304 - h], [x + 14, 304 - h - 13], [x + 20, 304]], '#101730'); slab([[x - 26, 304 - h + 14], [x - 24, 304 - h - 6], [x + 22, 304 - h - 18], [x + 26, 304 - h + 8]], '#1d274c'); }
    const ground = g.createLinearGradient(0, 290, 0, H); ground.addColorStop(0, '#161d38'); ground.addColorStop(1, '#070912'); g.fillStyle = ground; g.fillRect(0, 294, W, 110);
    // Mist behind the statues, so that their dark bodies stand out.
    for (let i = 0; i < 9; i++) light(g, i * 80, 282, 130, '#2c4684', 0.62, 74);
    g.strokeStyle = '#05070f'; g.lineWidth = 3; for (let i = -9; i < 20; i++) { g.beginPath(); g.moveTo(320 + (i - 5) * 46, 294); g.lineTo(320 + (i - 5) * 96, H); g.stroke(); } for (const y of [308, 330, 362]) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  },
  back(g, s) {
    const wake = 0.3 + 0.12 * Math.sin(s.t * 1.7) + 0.7 * s.heat;
    for (const k of [-1, 1]) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, wake); g.fillStyle = s.heat > 0.3 ? WARM : OLD; g.fill(poly([[320 + k * 42, 180], [320 + k * 88, 162], [320 + k * 78, 184], [320 + k * 50, 191]])); g.restore(); light(g, 320 + k * 66, 178, 58, s.heat > 0.3 ? DEEP : OLD, wake); }
    g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = s.heat > 0.3 ? DEEP : OLD; g.lineWidth = 2.6; g.lineCap = 'round';
    [[28, 206], [104, 160], [556, 190], [620, 226]].forEach(([x, h], c) => { for (let k = 0; k < 4; k++) { g.globalAlpha = 0.25 + 0.3 * Math.sin(s.t * 1.5 + c + k) ** 2 + s.heat * 0.4; glyph(g, x, 304 - h + 40 + k * 32, 7, c * 5 + k); } });
    g.restore();
    embers(g, W / 2, 380, W, 320, 16, s.t * 0.35, [OLD, '#8ab4ff'], 0.55);
  },
  under(g, s) {
    // Light runs through the floor to the target.
    const on = s.blast < 0 ? s.call : 1 - part(s.blast, 0.9, 1.9);
    if (on <= 0) return;
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
    const reach = s.blast < 0 ? smooth(part(s.call, 0, 0.6)) : 1;
    const path = new Path2D(); path.moveTo(s.hero.x + 10, GROUND + 4); for (let i = 1; i <= 12; i++) path.lineTo(s.hero.x + 10 + (TARGET - 74 - s.hero.x) * (i / 12) * reach, GROUND + 4 + (i % 2 ? -5 : 5));
    for (const [w, c, a] of [[14, DEEP, 0.3], [6, DEEP, 0.7], [2.6, HOT, 1]]) { g.globalAlpha = a * on; g.lineWidth = w; g.strokeStyle = c; g.stroke(path); }
    const seal = part(s.call, 0.5, 1);
    g.translate(TARGET, GROUND + 4); g.scale(1, 0.25);
    for (const r of [104, 78, 40]) for (const [w, c, a] of [[12, DEEP, 0.4], [4, WARM, 1]]) { g.globalAlpha = a * on; g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.arc(0, 0, r, 0, TAU * seal); g.stroke(); }
    g.lineWidth = 5; g.strokeStyle = HOT; g.globalAlpha = on * seal; for (let i = 0; i < 9; i++) { g.save(); g.rotate((i / 9) * TAU + s.t * 0.4); glyph(g, 91, 0, 8, i + 30); g.restore(); }
    g.restore(); light(g, TARGET, GROUND, 180, DEEP, on * 0.7, 50);
  },
  actor(g, unit, s) {
    const hero = unit.type === 'melee';
    light(g, unit.x, GROUND, 74, hero ? DEEP : CARVED.foe[2], 0.55, 18);
    let power = 0.75 + 0.12 * Math.sin(s.t * 2.4 + unit.x);
    if (unit.main && hero) power += 1.1 * part(s.t, 0.85, 1.25) * (1 - part(s.hit, 0.1, 0.6)) + s.call * (1 - part(s.blast, 0.2, 0.8));
    if (unit.main && !hero) {
      if (s.hit > 0) power += 1.4 * Math.exp(-s.hit * 5);
      // It breaks, and comes back together for the next round.
      const broken = s.blast > 0.12;
      if (broken) {
        const back = part(s.blast, 1.55, 2.2);
        if (back < 1) { pieces(g, TARGET, back > 0 ? 1 - smooth(back) : out(part(s.blast, 0.12, 0.9)), CARVED.foe, 1); return; }
      }
    }
    carved(g, { ...unit, x: unit.x, y: unit.main && !hero && s.blast > 0 ? 0 : unit.y, turn: (unit.turn ?? 0) * 0.5 }, unit.main ? s.t : (s.t + unit.late) % 0.8, power);
  },
  over(g, s) {
    const k = part(s.hit, -0.05, 0.4);
    const y = GROUND - 88;
    if (k > 0 && k < 1) {
      const turn = -2.4 + out(k) * 1.5;
      light(g, 430, y, 150, DEEP, 0.9 * (1 - k));
      g.save(); g.globalCompositeOperation = 'lighter';
      // Not a flame but a cut of pure light, and echoes of it.
      for (let i = 0; i < 4; i++) { g.globalAlpha = (1 - k) * (1 - i * 0.22); g.fillStyle = [HOT, WARM, DEEP, DEEP][i]; g.fill(crescent(372, y, 118 + i * 9, turn - 0.5 - i * 0.1, turn + 1.9 - i * 0.14, (9 + i * 4) * (1 - k * 0.7))); }
      g.restore();
      sparks(g, 442, y, s.calm ? 12 : 34, s.hit, 0.9, 91, (px, py, a, q, i) => { light(g, px, py, 9 * (1 - q), i % 2 ? DEEP : CARVED.foe[1], 1); streak(g, px, py, a, 9, 2, i % 2 ? HOT : CARVED.foe[0], 1 - q); }, { speed: 560, fall: 330, from: -1.7, to: 0.7 });
    }
    const b = s.blast;
    if (b < 0) return;
    const rise = out(part(b, 0, 0.16));
    const fade = 1 - smooth(part(b, 0.5, 1.2));
    light(g, TARGET, 200, 290 * rise, DEEP, 0.8 * fade);
    g.save(); g.globalCompositeOperation = 'lighter';
    // A shaft of light, straight up to the stars.
    for (const [w, c, a] of [...Array.from({ length: 9 }, (_, i) => [104 - i * 9, DEEP, 0.12]), ...Array.from({ length: 6 }, (_, i) => [42 - i * 5, WARM, 0.17]), [15, HOT, 0.6], [8, HOT, 0.8]]) { const l = g.createLinearGradient(0, GROUND, 0, GROUND - 340 * rise); l.addColorStop(0, c); l.addColorStop(0.7, `${c}aa`); l.addColorStop(1, `${c}00`); g.globalAlpha = a * fade; g.fillStyle = l; g.fill(poly([[TARGET - w * 0.8 * fade, GROUND + 6], [TARGET - w * 0.42 * fade, GROUND - 340 * rise], [TARGET + w * 0.42 * fade, GROUND - 340 * rise], [TARGET + w * 0.8 * fade, GROUND + 6]])); }
    g.restore();
    g.save(); g.lineWidth = 3; g.lineCap = 'round'; g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < (s.calm ? 7 : 16); i++) { const q = (b * (0.7 + 0.5 * rnd(i, 95)) + rnd(i, 96) * 0.4) % 1; const x = TARGET + Math.sin(i * 2.4 + b * 3) * (46 + 28 * rnd(i, 97)); const yy = GROUND - q * 310; g.globalAlpha = fade * Math.sin(q * Math.PI); g.strokeStyle = HOT; glyph(g, x, yy, 7, i + 50); light(g, x, yy, 24, DEEP, 0.8 * fade); }
    g.restore();
    sparks(g, TARGET, GROUND - 60, s.calm ? 14 : 44, b - 0.1, 1.5, 99, (px, py, a, q, i) => { light(g, px, py, 10 * (1 - q), i % 3 ? DEEP : CARVED.foe[1], 1); streak(g, px, py, a, 8, 2, i % 3 ? HOT : CARVED.foe[0], 1 - q); }, { speed: 640, fall: 240, from: -3.4, to: 0.3 });
  },
};
