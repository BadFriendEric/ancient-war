// The offering for the next gatherer: one open basket for each element, in front of the Spirit Tree. Each stands on 0,0
// and is 60 wide. What lies in it has a shape of its own, so that nobody has to rely on colour.
import type { ElementType } from '../../../sim';
import { drawIcon } from '../icons';
import { blob, BONE, Brush, CLOTHS, disc, LEATHER, mix, type Point, poly, TAU, tube, wave } from './brush';

type G = CanvasRenderingContext2D;
const EDGE = '#14161c';
const REED = { light: '#d9a56a', main: '#a5693f', dark: '#5d3626' };
/** The open front, and where the heap ends in an empty and in a full one. */
const BOWL: readonly Point[] = [[-28, -58], [28, -58], [27, -28], [19, 0], [-19, 0], [-27, -28]];
const LEVEL = { empty: -11, full: -61 };
/** What is in it may rise over the rim, but never leaves the basket below. */
const ROOM: readonly Point[] = [[-44, -110], [44, -110], [28, -58], [27, -28], [19, 1], [-19, 1], [-27, -28], [-28, -58]];

/** `high` grows from 0 to 1 once it is full, so that flames and clouds rise over the rim. */
function heap(brush: Brush, element: ElementType, top: number, time: number, high: number): void {
  const { light, main, mid, dark, glow } = CLOTHS[element];
  const body = poly([[-36, top], [36, top], [36, 6], [-36, 6]]);
  if (element === 'fire') {
    const tongue = (x: number, w: number, h: number, color: string, k: number) => { brush.light(blob([[x - w, top + 5], [x - w * 0.7, top - h * 0.4], [x + wave(time, k) * 2.4, top - h], [x + w * 0.8, top - h * 0.35], [x + w, top + 5]], 7), color); };
    const s = 1 + high * 0.45;
    for (const [x, h, k] of [[-19, 13, 0], [-5, 20, 2], [10, 15, 4], [21, 11, 1]] as const) tongue(x, 9, h * s, glow[2], k);
    brush.light(body, glow[2], mid, [0, top, 0, 4]);
    for (const [x, h, k] of [[-13, 11, 1], [3, 15, 3], [16, 9, 5]] as const) tongue(x, 6.5, h * s, glow[1], k);
    for (const [x, k] of [[-5, 2], [7, 4]] as const) tongue(x, 3.4, 8 * s, glow[0], k);
  } else if (element === 'water') {
    const surface = Array.from({ length: 9 }, (_, i): Point => [-36 + i * 9, top + wave(time) * (i % 2 ? 1.6 : -1.6) + (i % 2 ? -2.4 : 2)]);
    brush.light(blob([...surface, [38, 8], [-38, 8]], 6), main, dark, [0, top, 0, 4]);
    brush.stroke(surface.slice(1, 8), light, 3.6);
    for (const [x, y, r] of [[-12, 13, 2.6], [10, 20, 3.2], [-3, 29, 2.2]] as const) brush.light(disc(x + wave(time, y), top + y, r), light);
    if (high > 0) for (const [x, y, r, k] of [[-15, -7, 5, 0], [0, -14, 7, 2], [15, -7, 5, 4]] as const) { const at = top + y * high + wave(time, k) * 2; brush.light(blob([[x, at - r * 1.8], [x + r, at], [x, at + r], [x - r, at]], 6), glow[2]); brush.light(disc(x - r * 0.25, at + r * 0.1, r * 0.4), glow[0]); }
  } else if (element === 'earth') {
    brush.light(body, mid, dark, [0, top, 0, 4]);
    for (const [x, y, r] of [[-15, 15, 5], [6, 13, 6], [17, 23, 4.5], [-4, 27, 5]] as const) brush.light(poly([[x - r, top + y], [x, top + y - r], [x + r, top + y], [x, top + y + r * 0.8]]), main);
    for (const [x, w, h, turn] of [[-20, 8, 14, -0.3], [-6, 9, 22, -0.08], [9, 9, 17, 0.14], [21, 7, 12, 0.4]] as const) brush.at([x, top + 4], turn, () => {
      brush.light(poly([[-w, 4], [-w, -h * 0.6], [0, -h], [w, -h * 0.55], [w, 4]]), main);
      brush.light(poly([[-w, 4], [-w, -h * 0.6], [0, -h], [-1, 4]]), light);
      if (high > 0) brush.light(poly([[-w * 0.5, -h * 0.3], [-w * 0.4, -h * 0.62], [-1, -h * 0.84], [-2, -h * 0.3]]), glow[0]);
    }, 1 + high * 0.28);
  } else {
    brush.light(body, mid, dark, [0, top, 0, 4]);
    // Clouds, with curls of wind on top once it is full.
    const puffs = [[-22, 3, 9, 0], [-8, 0, 11, 2], [8, 1, 10, 4], [22, 3, 9, 1]] as const;
    for (const [x, y, r, k] of puffs) brush.light(disc(x + wave(time, k), top + y + 2, r), main);
    for (const [x, y, r, k] of puffs) brush.light(disc(x - 1.5 + wave(time, k), top + y - 1, r * 0.66), '#ffffff');
    if (high > 0) for (const [x, r, k] of [[-11, 10, 0], [10, 13, 2]] as const) for (const [width, color] of [[7, '#3f7f8a'], [4.4, '#ffffff']] as const) brush.stroke(Array.from({ length: 13 }, (_, i): Point => { const a = -2.8 + i * 0.44 + wave(time, k) * 0.2; const s = r * high * (1 - i / 17); return [x + Math.cos(a) * s, top - 13 * high + Math.sin(a) * s]; }), color, width);
  }
}

/** `share` is how much of the offering is there, from 0 to 1. */
export function drawFineBasket(g: G, element: ElementType, share: number, time: number): void {
  const brush = new Brush(g);
  const full = share >= 1;
  const { light, main, glow, halo } = CLOTHS[element];
  brush.faint(0.45, () => { brush.light(disc(0, 2, 31, 7), '#1a1626'); });
  if (full) brush.halo(0, -44, 58, 0.5 + 0.12 * wave(time), halo);
  const bowl = blob(BOWL, 9);
  brush.g.lineWidth = 8;
  brush.g.strokeStyle = EDGE;
  brush.g.stroke(bowl);
  brush.light(bowl, '#2b1a20', '#160e14', [0, -58, 0, 0]);
  if (share > 0) {
    g.save();
    g.clip(poly(ROOM));
    heap(brush, element, LEVEL.empty + (LEVEL.full - LEVEL.empty) * Math.min(1, share), time, full ? 1 : 0);
    g.restore();
  }
  // Ribs of bone, and reed woven around the bottom. The level shows between them.
  for (const x of [-1, 1]) {
    const rib: Point[] = [[x * 28, -57], [x * 27, -28], [x * 18, 0]];
    brush.stroke(rib, EDGE, 8);
    brush.stroke(rib, x === 1 ? '#c9a476' : BONE, 4.4);
  }
  for (const [y, half] of [[-9, 21], [0, 18]] as const) {
    const band: Point[] = [[-half, y - 2], [0, y + 2], [half, y - 2]];
    brush.stroke(band, EDGE, 11);
    brush.stroke(band, REED.main, 7);
    for (let i = -2; i <= 2; i++) brush.stroke([[i * half * 0.4 - 2, y - 2], [i * half * 0.4 + 2, y + 2]], i % 2 ? REED.light : REED.dark, 2.6);
  }
  // The rim stands in front of the heap, and has the colour of its element.
  const rim: Point[] = [[-31, -58], [-15, -53], [0, -52], [15, -53], [31, -58]];
  brush.stroke(rim, EDGE, 12);
  brush.stroke(rim, full ? glow[1] : main, 7.6);
  brush.stroke(rim.slice(0, 3), full ? glow[0] : light, 2.6);
  for (const x of [-18, 18]) { brush.light(tube([[x, -58], [x * 1.02, -47]], [7.5, 7]), EDGE); brush.light(tube([[x, -57], [x * 1.02, -48]], [4.6, 4.2]), LEATHER); }
  // The sign of its element hangs on the front, so that an empty one says what it is for.
  brush.stroke([[-7, -52], [0, -42], [7, -52]], EDGE, 3);
  brush.light(disc(0, -29, 15.5), EDGE);
  brush.light(disc(0, -29, 13), full ? mix(main, '#1a1626', 0.62) : '#2c2634');
  if (full) { g.lineWidth = 2.4; g.strokeStyle = '#ffe08a'; g.beginPath(); g.arc(0, -29, 14, 0, TAU); g.stroke(); }
  brush.at([0, -29], 0, () => { drawIcon(g, element); }, 0.72);
}
