// Lodges, strongholds and shrines: hides stretched over the ribs of something enormous.
// Drawn around the middle of the doorstep. A lodge is about 300 wide.
import { blob, disc, mix, Pen, type Point, poly, tube } from './draw';
import type { Figure } from './poses';
import { BONE, BUILDS, crest, FOUR, type Glow, GOLD, HIDE, HOLLOW, PALETTES, skull, WOOD } from './drawFigure';

/** Everything that moves here repeats every two seconds. */
export const LOOP_SECONDS = 2;
const swaying = (time: number) => (k: number) => Math.sin(time * Math.PI + k) * 4;

interface Hides {
  main: string;
  flap: string;
  seam: string;
  door: Glow;
}

function tent(pen: Pen, { main, flap, seam, door }: Hides, sway: (k: number) => number): void {
  pen.fill(disc(0, 6, 178, 24), '#1a1626', { glow: true });
  pen.fill(blob([[-150, 8], [-136, -84], [-74, -168], [10, -196], [92, -160], [142, -80], [152, 8]], 7), main);
  // Patches and stitches.
  pen.fill(poly([[-112, -92], [-72, -112], [-58, -70], [-98, -52]]), mix(main, HIDE, 0.55));
  pen.fill(poly([[72, -128], [112, -98], [96, -64], [62, -88]]), mix(main, '#ffffff', 0.16));
  for (const [x, y] of [[-104, -72], [-84, -60], [-66, -92], [70, -108], [92, -78], [104, -84]] as const) pen.stroke([[x - 6, y - 4], [x + 6, y + 4]], seam, 5);
  // Flaps in the second colour, with a ragged hem.
  pen.fill(poly([[-150, 8], [-141, -62], [-96, -40], [-84, 8], [-104, -4], [-118, 8]]), flap);
  pen.fill(poly([[152, 8], [143, -62], [98, -40], [86, 8], [106, -4], [120, 8]]), flap);
  for (const [x, top, lean] of [[-128, -150, -20], [-84, -216, -26], [92, -212, 26], [134, -146, 22]] as const) {
    pen.fill(tube([[x, 10], [x * 1.12, top * 0.55], [x * 0.86, top * 0.95], [x * 0.55 - lean, top * 1.14]], [19, 17, 13, 3]), BONE, { bright: true });
  }
  pen.fill(poly([[-50, 10], [-44, -66], [0, -88], [46, -66], [52, 10]]), HOLLOW, { glow: true });
  pen.fill(poly([[-32, 10], [-28, -48], [0, -64], [30, -48], [34, 10]]), door[2], { glow: true });
  pen.fill(poly([[-18, 10], [-15, -32], [0, -42], [17, -32], [20, 10]]), door[1], { glow: true });
  // Charms on strings.
  for (const side of [-1, 1]) {
    const x = side * 62;
    pen.stroke([[x, -84], [x + sway(side), -44]], WOOD, 4);
    pen.fill(poly([[x - 8 + sway(side), -46], [x + 8 + sway(side), -46], [x + sway(side), -22]]), BONE, { bright: true });
  }
}

/** Wears the same headwear as the units it sends out. */
export function drawLodge(g: CanvasRenderingContext2D, type: Exclude<Figure, 'champion' | 'gatherer'>, time: number): void {
  const pen = new Pen(g);
  const { main: first, second: other, eyes } = BUILDS[type];
  const [main, second] = [PALETTES[first], PALETTES[other]];
  const sway = swaying(time);
  tent(pen, { main: main.main, flap: second.main, seam: second.soft, door: eyes }, sway);
  wear(pen, type, time, [-26, -70], 1.75, eyes[1]);
}

function wear(pen: Pen, type: Figure, time: number, at: Point, scale: number, lit: string): void {
  const { main, second } = BUILDS[type];
  const headwear = { pen, type, main: PALETTES[main], second: PALETTES[second], sway: swaying(time), time, angry: false };
  pen.at(at, 0, () => {
    crest(headwear);
    skull(headwear, lit);
  }, scale);
}

/** The champion's lodge: the largest antlers, and a banner for each element. */
export function drawChampionLodge(g: CanvasRenderingContext2D, time: number): void {
  const pen = new Pen(g);
  const sway = swaying(time);
  FOUR.forEach((name, i) => {
    const x = [-176, -140, 140, 176][i] ?? 0;
    const side = Math.sign(x);
    pen.fill(tube([[x, 12], [x, -70], [x, -150]], [10, 9, 8]), WOOD);
    pen.fill(poly([[x, -146], [x + side * 34, -138 + sway(i)], [x + side * 28 + sway(i), -72], [x + side * 14, -90 + sway(i + 1)], [x, -74]]), PALETTES[name].main);
  });
  tent(pen, { main: '#5b3268', flap: '#2e1a3c', seam: '#ffd27a', door: GOLD }, sway);
  wear(pen, 'champion', time, [-30, -62], 1.6, GOLD[1]);
}

/** Your stronghold or the enemy's, in the player's colour. About 420 wide. */
export function drawStronghold(g: CanvasRenderingContext2D, player: 0 | 1, time: number): void {
  const pen = new Pen(g);
  const sway = swaying(time);
  const [main, dark, light] = player === 0 ? (['#4f97bd', '#285674', '#a9dcf0'] as const) : (['#c04a3a', '#6e2430', '#ffb08a'] as const);
  pen.fill(disc(0, 12, 218, 30), '#1a1626', { glow: true });
  // Towers of lashed logs, with banners and fires.
  for (const side of [-1, 1]) {
    const x = side * 172;
    for (const dx of [-20, 0, 20]) pen.fill(tube([[x + dx, 12], [x + dx * 0.9, -110], [x + dx * 0.8, -236]], [22, 21, 19]), dx === 0 ? WOOD : mix(WOOD, '#2a1a2a', 0.25));
    pen.fill(poly([[x - 38, -236], [x + 38, -236], [x + 30, -262], [x - 30, -262]]), BONE, { bright: true });
    pen.fill(poly([[x - 27, -206], [x + 27, -206], [x + 25 + sway(side), -96], [x + sway(side), -72], [x - 25 + sway(side), -96]]), main);
    // Yours is round and the enemy's is jagged, like the rings on the road.
    if (player === 0) pen.fill(disc(x + sway(side) * 0.5, -150, 14), light, { bright: true });
    else pen.fill(poly([[x, -174], [x + 8, -156], [x + 20, -150], [x + 8, -142], [x, -124], [x - 8, -142], [x - 20, -150], [x - 8, -156]]), light, { bright: true });
    pen.flame([x, -258], 46, 64, time + (side > 0 ? 0.5 : 0), PALETTES.fire.glow, sway(side));
  }
  // The great hall.
  pen.fill(blob([[-158, 12], [-150, -110], [-86, -224], [0, -262], [86, -224], [150, -110], [158, 12]], 7), main);
  pen.fill(blob([[-40, -200], [0, -262], [40, -200], [52, -80], [-52, -80]], 8), dark);
  pen.fill(poly([[-124, -96], [-84, -120], [-70, -74], [-110, -56]]), mix(main, '#ffffff', 0.2));
  for (const [x, y] of [[-118, -72], [-96, -62], [-78, -96], [104, -90], [118, -64]] as const) pen.stroke([[x - 6, y - 5], [x + 6, y + 5]], light, 5);
  for (const [x, top] of [[-142, -210], [-104, -278], [104, -278], [142, -210]] as const) {
    pen.fill(tube([[x, 14], [x * 1.14, top * 0.5], [x * 0.9, top * 0.92], [x * 0.5, top * 1.1]], [22, 20, 15, 3]), BONE, { bright: true });
  }
  pen.fill(poly([[-58, 14], [-52, -70], [0, -96], [52, -70], [58, 14]]), HOLLOW, { glow: true });
  pen.fill(poly([[-38, 14], [-33, -50], [0, -68], [33, -50], [38, 14]]), GOLD[2], { glow: true });
  pen.fill(poly([[-21, 14], [-18, -34], [0, -44], [18, -34], [21, 14]]), GOLD[1], { glow: true });
  // An invented beast watches the gate.
  for (const side of [-1, 1]) pen.fill(tube([[side * 48, -178], [side * 112, -196], [side * 138, -258], [side * 116, -300]], [32, 26, 15, 3]), BONE, { bright: true });
  pen.fill(poly([[-66, -176], [-48, -226], [0, -244], [48, -226], [66, -176], [38, -138], [22, -98], [0, -88], [-22, -98], [-38, -138]]), BONE, { bright: true });
  for (const side of [-1, 1]) {
    pen.fill(poly([[side * 48, -188], [side * 15, -170], [side * 20, -148], [side * 42, -156]]), HOLLOW, { glow: true });
    pen.fill(poly([[side * 40, -178], [side * 22, -168], [side * 24, -157], [side * 36, -162]]), GOLD[1], { glow: true });
    pen.fill(poly([[side * 6, -118], [side * 14, -108], [side * 5, -100]]), HOLLOW, { glow: true });
    pen.fill(poly([[side * 22, -104], [side * 36, -124], [side * 32, -66]]), BONE, { bright: true });
  }
  pen.stroke([[-18, -222], [0, -208], [18, -222]], main, 8);
  // A fence of sharpened stakes.
  for (const x of [-216, -196, -132, -112, 112, 132, 196, 216]) pen.fill(poly([[x - 9, 18], [x - 8, -28], [x + 1, -50 - (Math.abs(x) % 3) * 5], [x + 9, -28], [x + 9, 18]]), mix(WOOD, BONE, 0.35));
}

const FAVOR: Glow = ['#ffffff', '#d9bcff', '#9a63f0'];

/** A carved stone that gathers Favor. */
export function drawShrine(g: CanvasRenderingContext2D, time: number): void {
  const pen = new Pen(g);
  const pulse = 1 + Math.sin(time * Math.PI) * 0.1;
  pen.fill(disc(0, 6, 150, 24), '#1a1626', { glow: true });
  pen.fill(poly([[-128, 10], [-112, -20], [112, -20], [128, 10]]), '#6f6880');
  for (const side of [-1, 1]) pen.fill(tube([[side * 84, -10], [side * 140, -80], [side * 122, -170], [side * 74, -220]], [30, 25, 16, 3]), BONE, { bright: true });
  pen.fill(poly([[-56, -14], [-64, -110], [-38, -196], [4, -228], [42, -190], [62, -108], [54, -14]]), '#8d8898');
  pen.fill(poly([[-38, -196], [4, -228], [42, -190], [8, -204]]), '#b3aec0');
  FOUR.forEach((name, i) => {
    const [x, y] = ([[-34, -58], [34, -58], [-20, -28], [20, -28]] as const)[i as 0 | 1 | 2 | 3];
    pen.fill(poly([[x - 9, y], [x, y - 11], [x + 9, y], [x, y + 11]]), PALETTES[name].glow[1], { glow: true });
  });
  const star = (size: number): Path2D => {
    const r = size * pulse;
    return poly([[0, -128 - r], [r * 0.26, -128 - r * 0.26], [r, -128], [r * 0.26, -128 + r * 0.26], [0, -128 + r], [-r * 0.26, -128 + r * 0.26], [-r, -128], [-r * 0.26, -128 - r * 0.26]]);
  };
  pen.fill(star(56), FAVOR[2], { glow: true });
  pen.fill(star(38), FAVOR[1], { glow: true });
  pen.fill(star(20), FAVOR[0], { glow: true });
  for (let i = 0; i < 3; i++) {
    const rise = (time / LOOP_SECONDS + i / 3) % 1;
    pen.fill(disc(-60 + i * 58, -150 - rise * 90, 8 * (1 - rise)), FAVOR[1], { glow: true });
  }
}

/** A clearing with stones and stakes around it. */
export function drawEmptyPlot(g: CanvasRenderingContext2D): void {
  const pen = new Pen(g);
  pen.fill(disc(0, -30, 150, 62), '#6a5038');
  pen.fill(disc(0, -26, 126, 48), '#a57f55');
  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * Math.PI * 2;
    const [x, y, r] = [Math.cos(angle) * 146, -30 + Math.sin(angle) * 58, 15 + (i % 3) * 3];
    pen.fill(blob([[x - r, y + 6], [x - r * 0.6, y - r * 0.7], [x + r * 0.6, y - r * 0.8], [x + r, y + 6]]), i % 2 === 0 ? '#8d8898' : '#a39d92');
  }
  for (const side of [-1, 1]) {
    pen.fill(tube([[side * 118, -6], [side * 122, -50], [side * 118, -92]], [13, 12, 10]), WOOD);
    pen.fill(poly([[side * 118, -90], [side * 88, -78], [side * 118, -62]]), '#f0c04a', { bright: true });
  }
}
