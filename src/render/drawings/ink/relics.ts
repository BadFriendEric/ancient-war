// The cards of an Ascension in Moonlit ink. The picture of a power is a movement that is painted ahead, like everything
// else that moves. What lies around it is a thing that you know by its outline before you read a word: a standing stone with
// glowing marks, a war drum with horns, or a torn hide.
import { ELEMENTS, type ElementType, losesTo, type PowerId, type PowerKind } from '../../../sim';
import type { Movement } from '../../bake';
import { clamp, disc, lerp } from '../draw';
import { drawPowerToken } from '../powerSymbols';
import { RELIC, type RelicCard } from '../relics';
import { BLOOM_FRAMES } from '../sparks';
import { dancer } from './emberDancer';
import { gathererOf } from './gatherer';
import { bone, bound, cracks, type Lamp, LAMPS, nowAt, stitched, turf } from './home';
import { ripple, SIDES, span } from './hutKit';
import { inkIcon } from './icons';
import { ink, light, M, type Material, part } from './kit';
import { lodge } from './lodgeLevels';
import { at, brushed, canvas, type Corner, css, form, type G, halo, inside, luck, mix, nth, oval, type Point, shine, stroke, TAU } from './paint';
import { type Character, recorded } from './record';
import { INK_PICTURES } from './sparks';
import { stoneBearer } from './stoneBearer';
import { tideSpear } from './tideSpear';
import { arc, layered, TONES, type Tones, tongues } from './tones';
import { windSlinger } from './windSlinger';

/** Everything in a picture repeats after this many seconds. */
export const RELIC_SECONDS = 2;
const COUNT = 24;
/** The part of the card that the picture fills, from the card's top left corner. */
export const RELIC_PICTURE = { left: 0, up: 12, right: 390, down: 162 };
const GROUND = 138;
const MIDDLE = 195;

type Mood = ElementType | 'wild';
const WILD: Lamp = { core: '#fbf2ff', hot: '#d6acff', glow: '#9a52ff', deep: '#3a1a72' };
const LAMP: Record<Mood, Lamp> = { ...LAMPS, wild: WILD };
const WILD_TONES: Tones = ['#160a2a', '#4a2290', '#9a5cff', '#d9b8ff', '#ffffff'];
const tonesOf = (mood: Mood): Tones => (mood === 'wild' ? WILD_TONES : TONES[mood]);
/** The night behind a picture: high up, near the horizon, and the ground. The ground goes on behind the words. */
const NIGHTS: Record<Mood, readonly [top: string, low: string, ground: string]> = {
  fire: ['#1a0c22', '#7a2428', '#1d0d16'],
  water: ['#0a1030', '#1d5294', '#0b1630'],
  earth: ['#0c1a22', '#3d6a3c', '#101d18'],
  air: ['#0c1a30', '#2f7f8a', '#0d2230'],
  wild: ['#140a2a', '#5a2c92', '#1a0f30'],
};

// ---------- What the pictures are made of ----------

const WHO: Record<ElementType, () => Character> = { fire: () => dancer(2), water: () => tideSpear(2), earth: () => stoneBearer(2), air: () => windSlinger(2) };
type Act = 'idle' | 'walk' | 'attack';
const moves = new Map<string, Movement>();
/** Played so that it fits into the round of a picture a whole number of times. */
function moveOf(who: ElementType, act: Act, isGatherer: boolean): Movement {
  const id = `${who}-${act}-${isGatherer ? 'gatherer' : 'unit'}`;
  let move = moves.get(id);
  if (move === undefined) { move = act === 'walk' ? recorded(isGatherer ? gathererOf(who) : WHO[who](), act, COUNT / 2, 1) : recorded(isGatherer ? gathererOf(who) : WHO[who](), act, COUNT, RELIC_SECONDS); moves.set(id, move); }
  return move;
}
interface Standing { act?: Act; flip?: boolean; isGatherer?: boolean }
/** How far somebody may reach, in the units of their drawing. */
const BOX = { left: 250, up: 400, width: 540, height: 460 };
let mirror: G | null = null;
/** Somebody with their feet at this place. */
function figure(g: G, who: ElementType, [x, y]: Point, size: number, phase: number, { act = 'idle', flip = false, isGatherer = false }: Standing = {}): void {
  const { paint } = moveOf(who, act, isGatherer);
  const p = (phase * (act === 'walk' ? 2 : 1)) % 1;
  if (!flip) { at(g, [x, y], 0, () => { paint(g, p); }, size); return; }
  // Their light and outline only work the right way round, so whoever looks back is painted first and turned afterwards.
  const sharp = g.getTransform().a * size;
  const [w, h] = [Math.ceil(BOX.width * sharp), Math.ceil(BOX.height * sharp)];
  if (mirror?.canvas.width !== w || mirror.canvas.height !== h) mirror = canvas(w, h);
  const s = mirror;
  if (s === null) return;
  s.setTransform(1, 0, 0, 1, 0, 0); s.clearRect(0, 0, w, h);
  s.scale(sharp, sharp); s.translate(BOX.left, BOX.up); paint(s, p);
  at(g, [x, y], 0, () => { g.drawImage(s.canvas, -BOX.left, -BOX.up, BOX.width, BOX.height); }, -size, size);
}

/** A piece of a battle effect. */
function piece(g: G, name: string, [x, y]: Point, size = 1, turn = 0, alpha = 1): void {
  const found = INK_PICTURES.find((one) => one.name === name);
  if (found === undefined || alpha <= 0) return;
  at(g, [x, y], turn, () => { g.globalAlpha *= alpha; found.paint(g); }, size);
}
/** What breaks out of the ground, from 0 to 1. Stones rise and sink again. */
function bloom(g: G, element: ElementType, [x, y]: Point, size: number, t: number, seed = 0): void {
  const fade = 1 - span(t, 0.75, 1);
  if (element !== 'earth') { piece(g, `${element}-bloom${Math.min(BLOOM_FRAMES - 1, Math.floor(t * BLOOM_FRAMES))}`, [x, y], size, 0, fade); return; }
  const up = Math.sin(clamp(Math.min(t * 5, (1 - t) * 4)) * TAU * 0.25);
  if (up <= 0.02) return;
  g.save(); g.beginPath(); g.rect(x - 70, y - 200, 140, 206); g.clip(); piece(g, `rock${seed % 3}`, [x, y + (1 - up) * 90 * size], size); g.restore();
}
const inkIconAt = (g: G, element: ElementType, place: Point, size: number, alpha = 1): void => { at(g, place, 0, () => { g.globalAlpha *= alpha; inkIcon(g, element); }, size); };

/** Sky, moon, far hills and the ground. */
function night(g: G, mood: Mood, moon: Point | null, r = 40): void {
  const [top, low, ground] = NIGHTS[mood]; const lamp = LAMP[mood];
  const sky = g.createLinearGradient(0, 0, 0, GROUND - 12);
  for (const [k, c] of [[0, top], [0.55, css(mix(top, low, 0.5))], [1, low]] as const) sky.addColorStop(k, c);
  g.fillStyle = sky; g.fillRect(-20, -20, 430, 200);
  for (let i = 0; i < 26; i++) { g.fillStyle = css('#ffffff', 0.25 + luck(i) * 0.5); g.fill(oval(luck(i * 3) * 390, luck(i * 7) * 80, 0.6 + luck(i * 5) * 0.8).path); }
  if (moon !== null) {
    halo(g, ...moon, r * 3, lamp.glow, 0.7);
    const face = oval(...moon, r);
    g.fillStyle = css(mix(lamp.hot, '#fff6e0', 0.45)); g.fill(face.path);
    inside(g, face, () => { for (let i = 0; i < 9; i++) { const a = luck(i) * TAU; const d = luck(i * 3) * r * 0.8; const q = r * (0.08 + luck(i * 5) * 0.16); g.fillStyle = css(mix(lamp.glow, lamp.hot, 0.4), 0.4); g.fill(oval(moon[0] + Math.cos(a) * d, moon[1] + Math.sin(a) * d, q, q * 0.85).path); } halo(g, moon[0] - r * 0.7, moon[1] + r * 0.7, r * 1.5, lamp.deep, 0.75); });
  }
  for (const [n, tone] of [[0, 0.55], [1, 0.8]] as const) {
    g.fillStyle = css(mix(low, top, tone));
    g.fill(form([[-20, 190, true], [-20, 112 + n * 8, true], [40, 96 + n * 18], [100, 110 + n * 8], [165, 98 + n * 20], [240, 112 + n * 6], [310, 92 + n * 20], [410, 108 + n * 10, true], [410, 190, true]]).path);
  }
  g.fillStyle = ground; g.fill(form([[-20, 190, true], [-20, 126, true], [90, 121], [200, 125], [300, 120], [410, 127, true], [410, 190, true]]).path);
  for (let i = 0; i < 34; i++) { const [x, y] = [luck(i * 3) * 400 - 10, 127 + luck(i * 7) * 34]; brushed(g, [[x - 14, y], [x, y - 1.6], [x + 16, y + 0.4]], css(mix(ground, low, 0.25 + luck(i) * 0.5), 0.8), 2.4, 0.7); }
}
/** The road, for those that land on it. */
function road(g: G, mood: Mood): void {
  const [, low, ground] = NIGHTS[mood];
  g.fillStyle = css(mix(ground, low, 0.34)); g.fill(form([[-20, 112, true], [120, 109], [260, 111], [410, 107, true], [410, 162, true], [200, 166], [-20, 164, true]]).path);
  for (let i = 0; i < 40; i++) { const [x, y] = [luck(i * 3 + 1) * 400 - 10, 113 + luck(i * 7 + 2) * 46]; brushed(g, [[x - 18, y], [x, y - 1.4], [x + 20, y]], css(mix(ground, low, luck(i) * 0.9), 0.7), 2.6, 0.7); }
}
/** Strokes of light from one point, which slowly turn. They look the same after a round. */
function rays(g: G, [x, y]: Point, r: number, mood: Mood, phase: number, alpha = 0.3, many = 12): void {
  const lamp = LAMP[mood];
  for (let i = 0; i < many; i++) {
    const a = ((i + phase) / many) * TAU; const far = r * (0.8 + 0.2 * Math.sin(phase * TAU + i * 2));
    brushed(g, [[x + Math.cos(a) * 14, y + Math.sin(a) * 14], [x + Math.cos(a) * far * 0.5, y + Math.sin(a) * far * 0.5], [x + Math.cos(a) * far, y + Math.sin(a) * far]], css(i % 2 === 0 ? lamp.hot : lamp.glow, alpha), 15, 0.9);
  }
}
const SPOTS = [70, 195, 320] as const;
/** Where it lands. */
const mark = (g: G, x: number, color: string): void => { ripple(g, [x, GROUND - 2], 47, color, 4, 0.85, 0.34); };

// ---------- The pictures ----------

type Picture = (g: G, element: ElementType, phase: number) => void;
const PICTURES: Record<PowerId, Picture> = {
  twinBirth(g, e, p) {
    night(g, e, null); rays(g, [MIDDLE, 76], 200, e, p);
    at(g, [MIDDLE, GROUND - 10], 0, () => { lodge(g, ({ fire: 'melee', water: 'antiArmor', earth: 'armored', air: 'ranged' } as const)[e], 1, p); }, 0.42);
    halo(g, MIDDLE, 104, 100, LAMP[e].glow, 0.75); halo(g, MIDDLE, 110, 46, LAMP[e].core, 0.8);
    // Two out of one light, which still holds them together.
    const now = nowAt(p);
    for (const s of SIDES) layered(g, Array.from({ length: 9 }, (_, i): Point => { const q = i / 8; return [MIDDLE + s * q * 56, 112 - Math.sin(q * 3.1) * 16 + Math.sin(q * 6 + s) * 4 * now.wave(1, s)]; }), 12, tonesOf(e), { from: 1 });
    for (const s of SIDES) figure(g, e, [MIDDLE + s * 68, GROUND + 8], 0.46, p + 0.04 * s + 0.04, { act: 'walk', flip: s < 0 });
  },
  unbowed(g, e, p) {
    const foe = losesTo(e); const now = nowAt(p);
    night(g, foe, null); halo(g, 130, 90, 150, LAMP[e].glow, 0.5);
    // What beats it breaks against it.
    tongues(g, Array.from({ length: 9 }, (_, i) => { const y = 14 + i * 14.5; return { root: [400, y] as Point, turn: Math.PI + (i - 4) * 0.035, long: 176 - Math.abs(i - 4) * 9 + now.wave(1, i * 1.7) * 12, wide: 17, bend: (i - 4) * 0.1, sway: i * 2 + p * TAU }; }), tonesOf(foe));
    for (let i = 0; i < 9; i++) { const [t] = now.cycle(1, i / 9); const a = (luck(i) - 0.5) * 2.6; piece(g, `${foe}-shard`, [214 + Math.cos(a) * t * 90, 80 + Math.sin(a) * (30 + t * 60)], 1.1 * (1 - t * 0.6), a, 1 - t); }
    figure(g, e, [126, GROUND + 9], e === 'earth' ? 0.45 : 0.52, p);
    // A shield of its own light in front of it.
    const wall = arc(92, -1.05, 1, 1, 15).map(([x, y]): Point => [118 + x, 82 + y]);
    halo(g, 206, 82, 60, LAMP[e].hot, 0.55 + 0.1 * now.wave(1)); layered(g, wall, 17, tonesOf(e), { taper: 0.5 });
  },
  trueNature(g, e, p) {
    night(g, e, [MIDDLE, 74], 62); rays(g, [MIDDLE, 74], 230, e, p, 0.3, 14);
    for (const [i, [x, size]] of ([[50, 0.8], [340, 0.85], [104, 1.05], [288, 1.1], [150, 0.8], [246, 0.75]] as const).entries()) bloom(g, e, [x, GROUND + 2], size, (p + i * 0.37) % 1, i);
    figure(g, e, [MIDDLE - 6, GROUND + 9], e === 'earth' ? 0.45 : 0.52, p, { act: 'attack' });
  },
  eruption(g, _e, p) {
    night(g, 'fire', null); road(g, 'fire');
    SPOTS.forEach((x, i) => {
      const t = (p + 1 - i * 0.27) % 1;
      halo(g, x, GROUND - 24, 88, '#ff6a1c', 0.9 * (1 - t * 0.6)); mark(g, x, '#ffae3c');
      cracks(g, [[[x - 34, GROUND + 4], [x - 16, GROUND - 2], [x - 20, GROUND + 9]], [[x + 6, GROUND - 4], [x + 22, GROUND + 5], [x + 40, GROUND]]], LAMPS.fire, 2);
      for (const [dx, size, late] of [[-24, 0.8, 0.1], [24, 0.85, 0.14], [0, 1.25, 0]] as const) bloom(g, 'fire', [x + dx, GROUND], size, clamp(t * 1.15 - late));
      for (let n = 0; n < 5; n++) { const a = -2.5 + n * 0.45; const far = Math.sqrt(t) * (60 + luck(n + i) * 40); piece(g, 'rubble', [x + Math.cos(a) * far, GROUND - 14 + Math.sin(a) * far * 1.2 + t * t * 90], 0.7, t * 6 + n, 1 - span(t, 0.7, 1)); }
    });
  },
  sacredSprings(g, _e, p) {
    const now = nowAt(p); night(g, 'water', [300, 40], 24); road(g, 'water');
    SPOTS.forEach((x, i) => {
      halo(g, x, GROUND - 16, 70, '#3fb4ff', 0.6);
      for (const [n, tone] of TONES.water.slice(0, 4).entries()) { g.fillStyle = css(tone); g.fill(oval(x, GROUND - 2 - n, 50 - n * 8, 18 - n * 3.4).path); }
      for (const k of [0, 0.5]) { const t = (p + i * 0.3 + k) % 1; ripple(g, [x, GROUND - 4], 10 + t * 40, '#bff0ff', 2.6, 1 - t, 0.36); }
      if (i === 1) bloom(g, 'water', [x, GROUND - 2], 1.15, 0.34 + 0.16 * (1 + now.wave(1)));
    });
    (['fire', 'earth'] as const).forEach((who, i) => {
      const x = [98, 280][i] ?? 98;
      figure(g, who, [x, GROUND + 4], 0.42, (p + i * 0.3) % 1, { flip: i === 1 });
      for (let n = 0; n < 4; n++) {
        const [t] = now.cycle(0.5, n / 4 + i * 0.13); const [px, py] = [x - 44 + n * 29 + Math.sin(n) * 4, 112 - t * 88]; const size = 8.5 * Math.sin(t * Math.PI);
        for (const [w, c] of [[6.5, '#06142e'], [3.4, '#d8ffe6']] as const) for (const line of [[[px - size, py], [px + size, py]], [[px, py - size], [px, py + size]]] as Point[][]) stroke(g, line, c, w, false);
      }
    });
  },
  stampede(g, _e, p) {
    night(g, 'earth', [70, 46], 26); road(g, 'earth');
    for (const x of SPOTS) mark(g, x, '#cdf56a');
    for (let i = 0; i < 3; i++) {
      const n = (p + i / 3) % 1; const x = -90 + n * 580;
      for (const k of [0, 1, 2]) piece(g, 'dust', [x - 50 - k * 26, GROUND - 4 - k * 7], 1.15 - k * 0.25, k + i, 0.6 - k * 0.15);
      piece(g, `earth-beast${Math.floor(p * 12 + i * 2) % 6}`, [x, GROUND - 42 - Math.abs(Math.sin(p * TAU * 2 + i)) * 7], 1.05);
    }
    for (let i = 0; i < 8; i++) { const t = (p + luck(i)) % 1; piece(g, 'rubble', [luck(i * 3) * 390, GROUND + 6 - Math.sin(t * Math.PI) * 34], 0.5, t * 6, Math.sin(t * Math.PI)); }
  },
  skysWrath(g, _e, p) {
    night(g, 'air', null); road(g, 'air');
    piece(g, 'storm-cloud', [96, 34], 1.15); piece(g, 'storm-cloud', [300, 34], 1.15); piece(g, 'storm-cloud', [MIDDLE, 26 + 2 * Math.sin(p * TAU)], 1.45);
    SPOTS.forEach((x, i) => {
      // Each strikes once in a round, so nothing flickers.
      const t = (p + 1 - i * 0.3) % 1; const on = 1 - span(t, 0.1, 0.55);
      mark(g, x, '#b4fff0'); halo(g, x, GROUND - 8, 66, '#7df2e0', 0.25 + 0.6 * on);
      if (on <= 0) return;
      const from = MIDDLE + (x - MIDDLE) * 0.72;
      const bolt = Array.from({ length: 9 }, (_, n): Point => { const q = n / 8; return [lerp(from, x, q) + (n % 8 === 0 ? 0 : (luck(n * 3 + i) - 0.5) * 34), lerp(44, GROUND - 3, q)]; });
      g.save(); g.globalAlpha *= 0.15 + 0.85 * on;
      for (const [w, c] of [[15, '#123545'], [10, '#3fd0c4'], [5.6, '#b4fff0'], [2.6, '#ffffff']] as const) { stroke(g, bolt, c, w, false); stroke(g, [nth(bolt, 4), [nth(bolt, 4)[0] + 22, 92], [nth(bolt, 4)[0] + 18, 108]], c, w * 0.5, false); }
      g.restore();
      piece(g, 'air-star', [x, GROUND - 6], 0.85, i, on);
    });
  },
  earlyWisdom(g, _e, p) {
    const now = nowAt(p); night(g, 'wild', [MIDDLE, 78], 52); rays(g, [MIDDLE, 78], 220, 'wild', p, 0.28);
    // Two of everything that it learns.
    ELEMENTS.forEach((element, i) => { for (const s of SIDES) {
      const [x, y] = [MIDDLE + s * nth([54, 92, 50, 82], i), nth([118, 114, 76, 80], i) + now.wave(0.5, i * 1.7 + s) * 5];
      halo(g, x, y, 30, LAMPS[element].glow, 0.8); inkIconAt(g, element, [x, y], 1.3);
    } });
    figure(g, 'air', [MIDDLE, GROUND + 9], 0.54, p, { isGatherer: true });
  },
  sixthSoul(g, _e, p) {
    night(g, 'wild', [256, 72], 50); rays(g, [256, 74], 190, 'wild', p, 0.3);
    for (const [i, x] of [32, 70, 108, 146, 184].entries()) figure(g, nth(ELEMENTS, i % 4), [x, GROUND + 3 + (i % 2) * 6], 0.34, (p + i * 0.21) % 1, { isGatherer: true });
    halo(g, 256, GROUND - 46, 84, WILD.hot, 0.6); figure(g, 'fire', [256, GROUND + 9], 0.58, p, { isGatherer: true, flip: true });
    for (let i = 0; i < 12; i++) { const t = (p + luck(i)) % 1; g.fillStyle = css(WILD.core, Math.sin(t * Math.PI)); g.fill(oval(216 + luck(i * 3) * 80, GROUND - t * 120, 1.2 + luck(i) * 1.8).path); }
  },
  reforge(g, _e, p) {
    night(g, 'wild', null); halo(g, MIDDLE, 92, 130, WILD.glow, 0.7);
    at(g, [102, GROUND + 6], 0, () => { lodge(g, 'melee', 1, p); }, 0.46); at(g, [268, GROUND + 6], 0, () => { lodge(g, 'antiArmor', 1, p); }, 0.46);
    // Everything that it was made of flies over and becomes something else.
    layered(g, Array.from({ length: 9 }, (_, i): Point => { const q = i / 8; return [112 + q * 148, 92 - Math.sin(q * Math.PI) * 48]; }), 20, WILD_TONES, { from: 1 });
    for (let i = 0; i < 14; i++) { const n = (p + i / 14) % 1; piece(g, `${n < 0.5 ? 'fire' : 'water'}-shard`, [112 + n * 148, 94 - Math.sin(n * Math.PI) * (46 + (i % 3) * 12)], 1.25, n * 8 + i, Math.min(1, Math.sin(n * Math.PI) * 3)); }
    halo(g, MIDDLE, 46, 30, WILD.core, 0.9); piece(g, 'pop', [MIDDLE, 46], 0.2, p * TAU, 0.9);
  },
};

// ---------- The thing around it ----------

type Outline = readonly Corner[];
const OUTLINES: Record<PowerKind, Outline> = {
  devotion: [[10, 250, true], [5, 168], [7, 84], [22, 34], [80, 10], [195, 0], [310, 10], [368, 34], [383, 84], [385, 168], [380, 250, true]],
  order: [[44, 16], [120, 20], [195, 22], [270, 20], [346, 16], [374, 44], [388, 134], [374, 224], [340, 250], [195, 252], [50, 250], [16, 224], [2, 134], [16, 44]],
  wildCard: [[4, 22, true], [58, 12], [92, 24, true], [150, 6], [206, 18, true], [262, 4], [310, 20, true], [386, 8, true], [376, 62], [389, 110, true], [374, 158], [386, 244, true], [322, 237], [268, 252, true], [204, 239], [140, 252, true], [88, 241], [8, 250, true], [17, 190], [2, 140, true], [14, 84]],
};
const MADE_OF: Record<PowerKind, Material> = { devotion: M.CLIFF, order: M.WOOD, wildCard: { hi: '#a86ad8', base: '#5c2f8a', low: '#381a5c', deep: '#150826' } };
const RIM: Record<PowerKind, readonly [x: number, y: number]> = { devotion: [15, 13], order: [14, 12], wildCard: [11, 10] };

/** The picture as it lies on the card, cut off where the rim covers it. */
function paintPicture(g: G, power: PowerId, kind: PowerKind, element: ElementType | null, phase: number): void {
  g.save(); g.lineJoin = g.lineCap = 'round'; g.clip(form(OUTLINES[kind]).path);
  g.beginPath(); g.rect(0, -12, 390, 174); g.clip();
  PICTURES[power](g, element ?? 'fire', phase);
  g.restore();
}
export const relicMovement = (power: PowerId, kind: PowerKind, element: ElementType | null): Movement => ({ name: 'idle', count: COUNT, paint: (g, phase) => { paintPicture(g, power, kind, element, phase); } });

/** Everything around the picture, which shows through the middle. */
export function inkRelic(g: G, { power, kind, element, label, name, lines }: RelicCard): void {
  const mood = element ?? 'wild'; const lamp = LAMP[mood]; const m = MADE_OF[kind];
  const outer = OUTLINES[kind]; const [dx, dy] = RIM[kind];
  const hole = outer.map(([x, y, sharp]): Corner => { const [a, b] = [MIDDLE + ((x - MIDDLE) * (MIDDLE - dx)) / MIDDLE, 126 + ((y - 126) * (126 - dy)) / 126]; return sharp === true ? [a, b, true] : [a, b]; });
  const whole = form(outer);
  g.save(); g.lineJoin = g.lineCap = 'round'; light.color = lamp.hot;
  if (kind === 'order') for (const s of SIDES) bone(g, [[MIDDLE + s * 130, 20], [MIDDLE + s * 170, 15], [MIDDLE + s * 191, 0], [MIDDLE + s * 197, -25]], [24, 20, 13, 1], false, 2);
  // The ground of the words, into which the picture sinks.
  const ground = NIGHTS[mood][2];
  inside(g, whole, () => {
    const fade = g.createLinearGradient(0, 118, 0, 152);
    fade.addColorStop(0, css(ground, 0)); fade.addColorStop(1, css(mix(ground, '#05040c', 0.25)));
    g.fillStyle = fade; g.fillRect(0, 118, 390, 140);
    for (let i = 0; i < 30; i++) { const [x, y] = [luck(i * 3) * 390, 160 + luck(i * 7) * 86]; brushed(g, [[x - 40, y], [x, y - 2], [x + 46, y + 1]], css(mix(ground, NIGHTS[mood][1], 0.3), 0.35), 5, 0.7); }
  });
  // Turned the other way, the inner edge leaves a hole.
  const rim = new Path2D(whole.path); rim.addPath(form([...hole].reverse()).path);
  g.lineWidth = 5; g.strokeStyle = '#05040c'; g.stroke(whole.path);
  part(g, { path: rim, box: whole.box }, m, { drop: 0, size: 0.5, grain: 1, turn: 0.4, paint: () => {
    if (kind !== 'devotion') return;
    for (let i = 0; i < 16; i++) { const [x, y] = [luck(i * 3) * 390, luck(i * 7) * 250]; brushed(g, [[x - 9, y - 6], [x, y], [x + 7, y + 9]], css('#0c0f1e', 0.75), 2.2); }
  } });
  g.lineWidth = 2.4; g.strokeStyle = '#05040c'; g.stroke(form(hole).path);
  if (kind === 'devotion') {
    turf(g, [[16, 56], [30, 32], [70, 14], [104, 8]], 6, 3); turf(g, [[300, 9], [350, 24], [374, 50]], 5, 9);
    // Carved marks that glow.
    for (const s of SIDES) for (let i = 0; i < 4; i++) { const [x, y] = [MIDDLE + s * 183, 112 + i * 33]; cracks(g, [i % 2 === 0 ? [[x + s * 3, y - 9], [x - s * 4, y], [x + s * 3, y + 9]] : [[x, y - 9], [x, y + 9]]], lamp, 2.2); }
  } else if (kind === 'order') {
    for (const s of SIDES) for (let i = 0; i < 5; i++) { const [x, y] = [MIDDLE + s * (188 - Math.abs(i - 2) * 4), 58 + i * 38]; bound(g, [x, y], Math.PI / 2 + s * (i - 2) * 0.05, 11, 3); shine(g, oval(x - s * 1, y, 2.6), lamp.hot, lamp.glow, 8); }
  } else {
    stitched(g, hole.map(([x, y]): Point => [x + (x < MIDDLE ? 7 : -7), y]).slice(0, 1).concat([[60, 27], [150, 22], [262, 20], [372, 25]]), ink(M.ROPE.hi), 2);
    for (const [x, y, turn] of [[14, 24, 0.8], [376, 18, 2.3], [16, 238, -0.8], [374, 234, -2.3]] as const) { bone(g, [[x - Math.cos(turn) * 17, y - Math.sin(turn) * 17], [x, y], [x + Math.cos(turn) * 17, y + Math.sin(turn) * 17]], [9, 6, 1.5]); bound(g, [x, y], turn, 6, 2); }
  }
  plate(g, label, m, lamp);
  if (element !== null) token(g, element, [52, 62]);
  drawPowerToken(g, power, element, 334, 66, 33); ringed(g, [334, 66], 33);
  const middle = kind === 'wildCard' ? 168 : 171;
  write(g, name, middle, 33, '#fff8ea', 800);
  lines.forEach((line, i) => { write(g, line, middle + 34 + i * 29, 24, i === 0 ? '#f0e4d2' : '#ffd978', i === 0 ? 500 : 600); });
  g.restore();
}

function write(g: G, text: string, y: number, size: number, color: string, weight: number): void {
  g.font = `${String(weight)} ${String(size)}px system-ui, sans-serif`; g.textAlign = 'center';
  // Never wider than the card, whatever the numbers are.
  const most = RELIC.width - 52;
  g.lineWidth = 5; g.strokeStyle = css('#05040c', 0.8); g.strokeText(text, MIDDLE, y, most);
  g.fillStyle = color; g.fillText(text, MIDDLE, y, most);
}
/** The name of its kind, on the upper edge. */
function plate(g: G, text: string, m: Material, lamp: Lamp): void {
  g.font = '700 24px system-ui, sans-serif';
  const w = g.measureText(text).width / 2 + 24;
  const shape = form([[MIDDLE - w, 7, true], [MIDDLE - w + 10, -9], [MIDDLE, -12], [MIDDLE + w - 10, -9], [MIDDLE + w, 7, true], [MIDDLE + w - 10, 24], [MIDDLE, 26], [MIDDLE - w + 10, 24]]);
  g.lineWidth = 5; g.strokeStyle = '#05040c'; g.stroke(shape.path);
  part(g, shape, { ...m, hi: m.base, base: m.low, low: m.deep }, { drop: 0, size: 0.5, grain: 1, turn: 0.1 });
  for (const s of SIDES) shine(g, oval(MIDDLE + s * (w - 10), 7, 2.6), lamp.hot, lamp.glow, 8);
  write(g, text, 15, 24, '#ffffff', 700);
}
/** A ring of bone around a sign. */
function ringed(g: G, [x, y]: Point, r: number): void {
  const ring = new Path2D(disc(x, y, r + 3)); ring.addPath(form(arc(r - 2, TAU, 0, 1, 25).slice(0, 24).map(([a, b]): Corner => [x + a, y + b])).path);
  g.lineWidth = 3; g.strokeStyle = '#05040c'; g.stroke(disc(x, y, r + 3));
  part(g, { path: ring, box: [x - r - 3, y - r - 3, x + r + 3, y + r + 3] }, M.BONE, { drop: 0, size: 0.25, grain: 0.6 });
}
/** The element, as large as a thumb. */
function token(g: G, element: ElementType, place: Point): void {
  g.fillStyle = '#0c0a1a'; g.fill(oval(...place, 25).path); halo(g, ...place, 25, LAMPS[element].glow, 0.55);
  ringed(g, place, 25); inkIconAt(g, element, place, 1.32);
}
