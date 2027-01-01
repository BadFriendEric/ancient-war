// Ash Hounds, the Spirit Healer and the Ram Bearers: only stand-ins until their own art. Each special unit has a
// figure, and a sign that goes on top of the lodge of a basic unit.
import type { SpecialType } from '../../sim';
import { blob, clamp, disc, Pen, type Point, poly, tube } from './draw';
import { BONE, HOLLOW, PALETTES } from './drawFigure';
import { drawHawkRider, drawPerch } from './hawkRider';
import type { LevelledUnit } from './levelUnits';
import { type Action, STRIKE } from './poses';

type G = CanvasRenderingContext2D;
type Reach = readonly [left: number, up: number, right: number, down: number];

/** `phase` is how far through its movement it is. `time` is in seconds and repeats every two. */
type Figure = (g: G, action: Action, phase: number, time: number, slinger: () => void) => void;

const TAU = Math.PI * 2;
const lit = { glow: true };
const bright = { bright: true };
const { fire: FIRE, water: WATER, earth: EARTH } = PALETTES;
const ASH = { light: '#cbc4c6', main: '#8f868d', dark: '#4d4550' };
const HIDE = { light: '#b98a5c', main: '#8a5a3a', dark: '#573728' };

/** From 0 to 1 and back around the moment when an attack lands. */
const blow = (action: Action, phase: number, before = 0.12, after = 0.3): number =>
  action !== 'attack' ? 0 : phase < STRIKE ? clamp((phase - STRIKE + before) / before) : clamp(1 - (phase - STRIKE) / after);
/** How far it draws back before that. */
const windUp = (action: Action, phase: number): number =>
  action !== 'attack' || phase >= STRIKE ? 0 : clamp(phase / (STRIKE - 0.12)) * clamp((STRIKE - phase) / 0.12);

function houndHead(pen: Pen, [x, y]: Point, gape: number, time: number): void {
  for (const dy of [0, 7]) pen.fill(blob([[x - 2, y - 14 + dy], [x - 46, y - 44 + dy + Math.sin(time * TAU) * 3], [x - 16, y + dy]], 7), dy ? ASH.main : ASH.dark);
  pen.fill(blob([[x, y + 4], [x + 48, y + 12 + gape], [x + 30, y + 18 + gape], [x - 4, y + 16]], 7), ASH.light, bright);
  pen.fill(blob([[x - 18, y + 8], [x - 12, y - 18], [x + 14, y - 20], [x + 56, y - 2], [x + 54, y + 8], [x + 12, y + 10]], 7), BONE, bright);
  pen.fill(disc(x + 12, y - 6, 6), HOLLOW, lit);
  pen.fill(disc(x + 13, y - 6, 3.4), FIRE.glow[1], lit);
}

const hound: Figure = (g, action, phase, time) => {
  const pen = new Pen(g);
  const run = action === 'walk' ? phase * TAU : 0;
  const [hit, back] = [blow(action, phase), windUp(action, phase)];
  const stride = action === 'walk' ? 34 : 0;
  const up = (action === 'walk' ? Math.abs(Math.sin(run)) * 12 : 0) + hit * 26 - back * 12;
  pen.at([hit * 34 - back * 20, -up], -0.12 * hit, () => {
    const leg = (x: number, turn: number, far: boolean) => {
      const swing = Math.sin(run + turn) * stride;
      pen.fill(tube([[x, -66], [x + swing * 0.3 - 5, -34], [x + swing + 4, up * (stride ? 0.2 : 0.6)]], [15, 9, 7]), far ? ASH.dark : ASH.main);
    };
    leg(-38, 1.2, true);
    leg(38, 3.6, true);
    // Its tail and mane burn.
    pen.flame([-62, -70], 26, 52, time, FIRE.glow, -0.9);
    for (const x of [-18, 6, 30]) pen.flame([x, -84], 32, 46 + x * 0.4, time + x, FIRE.glow, -0.5);
    pen.fill(blob([[-62, -74], [-24, -84], [32, -98], [52, -76], [34, -52], [-14, -58], [-50, -50]], 7), ASH.main, bright);
    for (const x of [-6, 10, 26]) pen.stroke([[x, -84], [x - 4, -64]], FIRE.glow[1], 4);
    leg(-50, 0, false);
    leg(28, 2.4, false);
    houndHead(pen, [62, -100], hit * 14, time);
  });
};

const healer: Figure = (g, action, phase, time) => {
  const pen = new Pen(g);
  const float = -26 + Math.sin(time * Math.PI) * 7;
  const give = action === 'attack' ? blow(action, phase, 0.35, 0.4) : 0;
  const sway = (k: number) => Math.sin(time * TAU * 0.5 + k) * 6;
  pen.fill(disc(0, 0, 46, 11), WATER.glow[2], lit);
  pen.fill(disc(0, -1, 30, 6), WATER.glow[1], lit);
  pen.at([0, float], action === 'walk' ? 0.1 : 0, () => {
    // A robe like the bell of a jellyfish.
    for (const [i, x] of [-42, -16, 12, 38].entries()) pen.fill(tube([[x * 0.8, -50], [x + sway(i), -18], [x + sway(i + 1), 4]], [15, 9, 2]), i % 2 ? WATER.soft : WATER.main, bright);
    pen.fill(blob([[-24, -142], [24, -142], [44, -78], [58, -34], [0, -44], [-58, -34], [-44, -78]], 7), WATER.main, bright);
    pen.fill(blob([[-30, -140], [0, -152], [30, -140], [36, -116], [0, -104], [-36, -116]], 7), EARTH.main, bright);
    for (const side of [-1, 1]) pen.fill(tube([[side * 22, -186], [side * 50, -204], [side * 54, -174], [side * 38, -170]], [13, 11, 7, 3]), BONE, bright);
    pen.fill(blob([[-28, -184], [0, -206], [28, -184], [22, -154], [0, -138], [-22, -154]], 7), BONE, bright);
    for (const x of [-9, 13]) pen.stroke([[x - 6, -166], [x, -173], [x + 6, -166]], HOLLOW, 5);
    // The drop grows until it jumps over to a friend.
    const r = 11 + 15 * give;
    for (const side of [-1, 1]) pen.fill(tube([[side * 30, -122], [26 + side * 12, -96 - give * 20]], [12, 8]), WATER.deep);
    pen.fill(blob([[36, -114 - r * 1.5 - give * 22], [36 + r, -108 - give * 22], [36, -108 + r - give * 22], [36 - r, -108 - give * 22]], 6), WATER.glow[1], lit);
    pen.fill(disc(33, -110 - give * 22, r * 0.35), '#ffffff', lit);
  });
};

function ramSkull(pen: Pen, [x, y]: Point): void {
  pen.fill(blob([[x - 30, y - 24], [x + 8, y - 42], [x + 40, y - 14], [x + 46, y + 26], [x + 22, y + 40], [x - 18, y + 22]], 7), BONE, bright);
  pen.fill(tube([[x - 4, y - 32], [x - 44, y - 40], [x - 58, y - 2], [x - 34, y + 26], [x - 6, y + 14]], [24, 25, 21, 15, 4]), '#c79a6a', bright);
  for (const k of [0, 1, 2]) pen.stroke([[x - 30 - k * 9, y - 48 + k * 14], [x - 26 - k * 5, y - 26 + k * 12]], HIDE.dark, 4);
  pen.fill(disc(x + 14, y - 6, 8), HOLLOW, lit);
  pen.fill(disc(x + 15, y - 6, 4.5), FIRE.glow[1], lit);
}

const ram: Figure = (g, action, phase) => {
  const pen = new Pen(g);
  const [hit, back] = [blow(action, phase, 0.08, 0.4), windUp(action, phase)];
  const walk = action === 'walk' ? phase * TAU : 0;
  const [x, y] = [hit * 44 - back * 34, action === 'walk' ? -Math.abs(Math.sin(walk)) * 5 : 0];
  for (const [i, foot] of [-96, -52, -10, 30, 68].entries()) {
    const swing = action === 'walk' ? Math.sin(walk + i * 2.1) * 18 : 0;
    pen.fill(tube([[foot + x, -52], [foot + x * 0.5 + swing, -3]], [18, 15]), i % 2 ? EARTH.deep : HIDE.dark);
  }
  pen.at([x, y], hit * 0.06 - back * 0.06, () => {
    // One roof of hides over three bearers, whose eyes glow beneath it.
    pen.fill(poly([[-118, -40], [-98, -118], [84, -118], [96, -40]]), HOLLOW, lit);
    for (const eye of [-70, -20, 32]) for (const dx of [-7, 8]) pen.fill(disc(eye + dx, -70, 4.5), FIRE.glow[1], lit);
    pen.fill(blob([[-134, -66], [-112, -142], [-20, -166], [74, -146], [100, -84], [50, -96], [4, -78], [-44, -94], [-88, -72]], 8), HIDE.main, bright);
    pen.fill(blob([[-104, -138], [-20, -166], [62, -146], [26, -130], [-34, -138]], 7), EARTH.main, bright);
    pen.fill(tube([[-126, -56], [110, -62]], [13, 15]), '#6b4630', bright);
    ramSkull(pen, [126, -66]);
  });
};

/** Left of the middle, where the symbol of the lodge's element is. */
const SIGN_AT: Point = [-84, 34];

/** Something on a pole on the roof of a lodge. */
function onPole(g: G, paint: (pen: Pen) => void): void {
  const pen = new Pen(g);
  pen.at(SIGN_AT, 0, () => {
    pen.fill(tube([[0, -150], [0, -226]], [10, 9]), '#8f5a34');
    paint(pen);
  });
}

interface StandIn {
  /** Whose lodge the sign goes on. */
  lodge: LevelledUnit;
  paint: Figure;
  sign: (g: G, time: number) => void;
  /** How far each movement reaches, in the units of the drawing. */
  reach: Reach;
}

export const STAND_INS: Readonly<Record<SpecialType, StandIn>> = {
  ashHound: {
    lodge: 'melee', paint: hound, reach: [150, 210, 190, 30],
    sign: (g, time) => { onPole(g, (pen) => { pen.at([-14, -226], 0, () => { houndHead(pen, [0, 0], 4, time); }, 1.2); }); },
  },
  spiritHealer: {
    lodge: 'antiArmor', paint: healer, reach: [110, 270, 110, 30],
    sign: (g, time) => {
      const r = 26 + Math.sin(time * Math.PI) * 2;
      onPole(g, (pen) => {
      pen.fill(blob([[0, -290], [r, -240], [0, -214], [-r, -240]], 6), WATER.glow[2], lit);
      pen.fill(blob([[0, -272], [r * 0.6, -240], [0, -224], [-r * 0.6, -240]], 6), WATER.glow[1], lit);
      pen.fill(disc(-7, -244, 6), '#ffffff', lit);
      });
    },
  },
  hawkRider: {
    lodge: 'ranged', reach: [190, 290, 190, 30],
    paint: (g, action, phase, time, slinger) => { drawHawkRider(g, action === 'attack' ? phase : null, time, slinger); },
    sign: drawPerch,
  },
  ramBearer: {
    lodge: 'armored', paint: ram, reach: [190, 210, 240, 30],
    sign: (g) => { onPole(g, (pen) => { pen.at([6, -234], 0, () => { ramSkull(pen, [0, 0]); }, 0.9); }); },
  },
};

/** How far a lodge with any of these signs reaches. */
export const SIGN_REACH: Reach = [180, 340, 180, 40];
