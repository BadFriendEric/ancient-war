/* global Path2D */
// Three styles for the cards. All show the same: the kind, the element, a name, a picture and one
// short sentence. 390 wide and 252 high, from the top left corner, because that is all there is.
import { drawIcon } from '../../src/render/drawings/icons.ts';
import { at, blob, BONE, disc, label, lit, mix, Pen, poly, TAU } from '../evolving/common.js';
import { COMMANDS, DEVOTIONS, KINDS, WILDS } from './data.js';
import { BACK, drawPicture, glowFor, NIGHT, shine, WILD } from './pictures.js';

export const [CW, CH] = [390, 252];
const css = (c) => (typeof c === 'string' ? c : `rgb(${c.map(Math.round).join()})`);
export const STYLES = {
  relics: { name: 'A: Relics', note: 'Each kind is its own thing with its own outline: a standing stone, a war drum with horns, and a torn hide. You know the kind before you read a word.' },
  windows: { name: 'B: Windows', note: 'The picture fills the whole card like a poster. The kind is a big sign in the corner: a rising sun, a clawed hand, or a grinning mask.' },
  medals: { name: 'C: Medals', note: 'A large medal beside the text. The calmest one, with the most room for words, but the pictures are small.' },
};

/** The three cards that are offered. */
export function offer(element, form, wild) {
  return [
    { kind: 'devotion', power: form, element, ...DEVOTIONS[form], lines: DEVOTIONS[form].text(element) },
    { kind: 'command', power: element, element, ...COMMANDS[element], lines: COMMANDS[element].text },
    { kind: 'wild', power: wild, element: null, ...WILDS[wild], lines: WILDS[wild].text },
  ];
}

/** The sign of each kind, about 60 high. */
export function kindSign(g, kind, x, y, scale, [hot, warm, deep]) {
  at(g, x, y, scale, () => {
    const pen = new Pen(g);
    if (kind === 'devotion') {
      // A sun that rises over everyone.
      for (let i = 0; i < 7; i++) {
        const a = Math.PI + (i + 0.5) * (Math.PI / 7);
        const [dx, dy] = [Math.cos(a), Math.sin(a)];
        pen.fill(poly([[dx * 18 - dy * 5, 10 + dy * 18 + dx * 5], [dx * 33, 10 + dy * 33], [dx * 18 + dy * 5, 10 + dy * 18 - dx * 5]]), warm, lit);
      }
      g.save();
      g.beginPath();
      g.rect(-40, -40, 80, 52);
      g.clip();
      pen.fill(disc(0, 12, 16), hot, lit);
      g.restore();
      for (const dx of [-20, 0, 20]) {
        pen.fill(disc(dx, 17, 5), deep, lit);
        pen.fill(blob([[dx - 8, 31], [dx - 6, 23], [dx + 6, 23], [dx + 8, 31]], 5), deep, lit);
      }
    } else if (kind === 'command') {
      // A clawed hand that points at three spots.
      for (const [dx, h] of [[-19, 0], [0, -7], [19, 0]]) {
        pen.fill(poly([[dx - 8, h - 24], [dx + 8, h - 24], [dx + 2, h + 6]]), hot, lit);
        pen.fill(disc(dx, h + 17, 8, 5), warm, lit);
        pen.fill(disc(dx, h + 17, 4, 2.4), hot, lit);
      }
      pen.fill(blob([[-28, -26], [-18, -38], [18, -38], [28, -26], [16, -20], [-16, -20]], 6), deep, lit);
    } else {
      // A grinning mask with one spiral eye.
      pen.fill(poly([[-25, -20], [-34, -37], [-12, -30], [0, -40], [12, -30], [34, -37], [25, -20], [22, 12], [0, 32], [-22, 12]]), warm, lit);
      pen.fill(poly([[-20, -16], [0, -28], [20, -16], [17, 9], [0, 25], [-17, 9]]), deep, lit);
      g.strokeStyle = hot;
      g.lineWidth = 3.4;
      g.beginPath();
      for (let i = 0; i <= 22; i++) g.lineTo(-9 + Math.cos(i * 0.5) * i * 0.33, -7 + Math.sin(i * 0.5) * i * 0.33);
      g.stroke();
      pen.fill(poly([[4, -10], [16, -13], [13, -2], [6, -2]]), hot, lit);
      pen.fill(poly([[-14, 7], [-7, 12], [-3, 8], [1, 13], [5, 8], [9, 12], [15, 5], [9, 18], [0, 22], [-9, 18]]), hot, lit);
    }
  });
}

function words(g, card, x, y, { size = 34, align = 'center', color = '#fff8ea', second = '#f0e4d2' } = {}) {
  label(g, card.name, x, y, { size, color, align, weight: 800 });
  card.lines.forEach((line, i) => label(g, line, x, y + 33 + i * 28, { size: 24, color: second, align, weight: 500 }));
}
/** The element, as large as a thumb. */
function token(g, element, x, y, r) {
  const [, warm] = glowFor(element);
  new Pen(g).fill(disc(x, y, r), NIGHT, lit);
  g.strokeStyle = warm;
  g.lineWidth = 4;
  g.stroke(disc(x, y, r));
  if (element === null) {
    ['fire', 'air', 'water', 'earth'].forEach((e, i) => at(g, x + Math.cos((i / 4) * TAU) * r * 0.46, y + Math.sin((i / 4) * TAU) * r * 0.46, r / 46, () => drawIcon(g, e)));
  } else at(g, x, y, r / 18, () => drawIcon(g, element));
}

const EDGES = {
  devotion: [[14, 248], [6, 84], [22, 34], [80, 8], [195, -2], [310, 8], [368, 34], [384, 84], [376, 248]],
  command: [[44, 16], [120, 22], [195, 24], [270, 22], [346, 16], [372, 44], [388, 134], [372, 224], [340, 250], [50, 250], [18, 224], [2, 134], [18, 44]],
  wild: [[4, 22], [58, 12], [92, 24], [150, 4], [206, 18], [262, 2], [310, 20], [386, 8], [374, 62], [389, 110], [372, 158], [386, 244], [322, 236], [268, 252], [204, 238], [140, 252], [88, 240], [8, 250], [18, 190], [2, 140], [16, 84]],
};
function relic(g, card, time) {
  const glow = glowFor(card.element);
  const pen = new Pen(g);
  const [light, dark] = BACK[card.element ?? 'wild'];
  const edge = EDGES[card.kind];
  const shape = card.kind === 'wild' ? poly(edge) : blob(edge, card.kind === 'devotion' ? 9 : 6);
  if (card.kind === 'command') {
    // Horns, and a rim of bone with pegs.
    for (const s of [-1, 1]) pen.fill(blob([[195 + s * 128, 26], [195 + s * 176, 14], [195 + s * 192, -26], [195 + s * 158, -8], [195 + s * 112, 10]], 6), BONE, { bright: true });
  }
  g.fillStyle = dark;
  g.fill(shape);
  drawPicture(g, card.power, card.element, shape, 195, 78, 0.98, time);
  g.save();
  g.clip(shape);
  const fade = g.createLinearGradient(0, 118, 0, 160);
  fade.addColorStop(0, `${dark}00`);
  fade.addColorStop(1, dark);
  g.fillStyle = fade;
  g.fillRect(0, 110, 390, 150);
  g.restore();
  g.lineJoin = 'round';
  const rim = { devotion: ['#4d4a56', '#a7a2ad'], command: ['#5a3420', '#c98d56'], wild: ['#3a1a5e', WILD[1]] }[card.kind];
  g.strokeStyle = rim[0];
  g.lineWidth = 13;
  g.stroke(shape);
  g.strokeStyle = rim[1];
  g.lineWidth = 6;
  g.stroke(shape);
  if (card.kind === 'devotion') {
    // Carved marks that glow.
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) pen.fill(poly([[195 + s * 187, 120 + i * 30], [195 + s * 180, 132 + i * 30], [195 + s * 187, 144 + i * 30]]), glow[1], lit);
  } else if (card.kind === 'command') {
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) pen.fill(disc(195 + s * (188 - Math.abs(i - 1.5) * 5), 72 + i * 40, 7), BONE, { bright: true });
  } else {
    for (const [x, y] of [[14, 24], [376, 18], [16, 238], [374, 234]]) pen.fill(disc(x, y, 8), BONE, { bright: true });
  }
  plate(g, KINDS[card.kind].name, 195, 6, mix(light, '#ffffff', 0.05));
  token(g, card.element, card.kind === 'wild' ? 350 : 52, card.kind === 'wild' ? 56 : 62, 25);
  words(g, card, 195, card.kind === 'wild' ? 168 : 171, { size: 33 });
}
function plate(g, text, x, y, color) {
  g.font = '700 24px system-ui, sans-serif';
  const w = g.measureText(text).width + 40;
  g.fillStyle = NIGHT;
  g.beginPath();
  g.roundRect(x - w / 2 - 3, y - 17, w + 6, 36, 18);
  g.fill();
  g.fillStyle = css(color);
  g.beginPath();
  g.roundRect(x - w / 2, y - 14, w, 30, 15);
  g.fill();
  label(g, text, x, y + 10, { size: 24, color: '#ffffff', weight: 700 });
}

function windowCard(g, card, time) {
  const glow = glowFor(card.element);
  const [, dark] = BACK[card.element ?? 'wild'];
  const shape = new Path2D();
  shape.roundRect(2, 2, 386, 248, 16);
  drawPicture(g, card.power, card.element, shape, 215, 84, 1.12, time);
  g.save();
  g.clip(shape);
  const fade = g.createLinearGradient(0, 112, 0, 158);
  fade.addColorStop(0, `${dark}00`);
  fade.addColorStop(1, `${dark}f2`);
  g.fillStyle = fade;
  g.fillRect(0, 110, 390, 150);
  // The sign of its kind hangs in the corner.
  g.fillStyle = NIGHT;
  g.fill(poly([[0, 0], [96, 0], [96, 84], [48, 108], [0, 84]]));
  g.fillStyle = css(glow[2]);
  g.fill(poly([[0, 0], [96, 0], [96, 5], [0, 5]]));
  g.restore();
  kindSign(g, card.kind, 48, 48, 1.05, card.kind === 'devotion' ? ['#fff8d6', '#f6cf5a', '#e08a2c'] : glow);
  plate(g, KINDS[card.kind].name, 96 + (390 - 96) / 2, 20, glow[2] === '#5f9c2c' ? '#466f24' : mix(glow[2], '#000000', 0.35));
  g.strokeStyle = css(glow[1]);
  g.lineWidth = 5;
  g.stroke(shape);
  words(g, card, 195, 176);
}

function medal(g, card, time) {
  const glow = glowFor(card.element);
  const [light, dark] = BACK[card.element ?? 'wild'];
  const shape = new Path2D();
  shape.roundRect(2, 2, 386, 248, 22);
  const back = g.createLinearGradient(0, 0, 390, 250);
  back.addColorStop(0, light);
  back.addColorStop(0.7, dark);
  g.fillStyle = back;
  g.fill(shape);
  g.strokeStyle = css(glow[2]);
  g.lineWidth = 4;
  g.stroke(shape);
  const [x, y] = [92, 82];
  shine(g, x, y, 100, glow[1], 0.6);
  const frame = {
    devotion: disc(x, y, 68),
    command: poly([[x - 72, y - 44], [x, y - 74], [x + 72, y - 44], [x + 72, y + 36], [x, y + 70], [x - 72, y + 36]]),
    wild: poly(Array.from({ length: 16 }, (_, i) => { const r = i % 2 ? 56 : 74; const a = (i / 16) * TAU + time * 0.1; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; })),
  }[card.kind];
  // The middle one of three spots, so that something always happens in it.
  const [aside, zoom] = { sixthSoul: [-96, 0.78], twinBirth: [0, 0.62], unbowed: [16, 0.66], reforge: [0, 0.56], generousLand: [0, 0.52], earlyWisdom: [0, 0.62], sharedBlood: [0, 0.62] }[card.power] ?? [0, 0.86];
  drawPicture(g, card.power, card.element, frame, x + aside, y + 4, zoom, time);
  g.lineJoin = 'round';
  g.strokeStyle = '#6b4a1c';
  g.lineWidth = 11;
  g.stroke(frame);
  g.strokeStyle = card.kind === 'wild' ? WILD[1] : '#f2c14a';
  g.lineWidth = 6;
  g.stroke(frame);
  token(g, card.element, 278, 58, 34);
  label(g, KINDS[card.kind].name, 278, 124, { size: 28, color: css(glow[1]), weight: 700 });
  words(g, card, 195, 177, { size: 32 });
}
const DRAW = { relics: relic, windows: windowCard, medals: medal };

export function drawCard(g, style, card, x, y, time, chosen = null) {
  g.save();
  g.translate(x, y);
  if (chosen === true) {
    shine(g, CW / 2, CH / 2, 300, '#ffd76a', 0.75);
    g.translate(0, -4);
  }
  g.globalAlpha *= chosen === false ? 0.6 : 1;
  DRAW[style](g, card, time);
  g.restore();
}

/** Three cards with their title and the time that is left. `top` is where the panel starts. */
export function drawPanel(g, style, cards, top, time, left, chosen) {
  g.fillStyle = '#100b18';
  g.fillRect(0, top, 1280, 308);
  g.fillStyle = '#3a2a4a';
  g.fillRect(0, top, 1280, 3);
  label(g, chosen === null ? 'Choose one' : `\u2713 ${cards[chosen].name}. You can still change it`, 640, top + 32, { size: 28, color: '#f5ecdd', weight: 700 });
  g.fillStyle = '#f0c04a';
  g.fillRect(640 - 605 * left, top + 41, 1210 * left, 6);
  cards.forEach((card, i) => drawCard(g, style, card, 35 + i * 410, top + 55, time + i * 0.4, chosen === null ? null : chosen === i));
}
