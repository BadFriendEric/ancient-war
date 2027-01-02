// The offering for the next gatherer: one open basket for each element, in front of the Spirit Tree. Each stands on 0,0
// and is 60 wide. What lies in it has a shape of its own, so that nobody has to rely on colour.
import type { ElementType } from '../../../sim';
import { drawIcon } from '../icons';
import { bone, crystal, flame, LAMPS, nowAt, type Now } from './home';
import { ink, light, M, type Material, part } from './kit';
import { at, blendOf, brushed, type Corner, css, curve, form, type G, halo, inside, luck, oval, type Point, ribbon, stroke, TAU } from './paint';
import { onStage } from './stage';

/** The open front, and where the heap ends in an empty and in a full one. */
const BOWL: readonly Corner[] = [[-28, -58, true], [28, -58, true], [27, -28], [19, 0], [-19, 0], [-27, -28]];
const LEVEL = { empty: -11, full: -60 };
/** What is in it may rise over the rim, but never leaves the basket below. */
const ROOM: readonly Corner[] = [[-64, -140, true], [64, -140, true], [64, -58, true], [28, -58, true], [27, -28, true], [19, 1, true], [-19, 1, true], [-27, -28, true], [-28, -58, true], [-64, -58, true]];
const RIMS: Record<ElementType, Material> = { fire: M.HIDE, water: M.TIDE, earth: M.MOSS, air: M.PLUME };

function heap(g: G, element: ElementType, top: number, now: Now, full: boolean): void {
  const lamp = LAMPS[element];
  const fill = (colors: readonly string[]): void => { g.fillStyle = blendOf(g, [0, top, 0, 4], colors); g.fillRect(-40, top, 80, 10 - top); };
  if (element === 'fire') {
    for (const [x, size, seed] of [[-15, 0.55, 2], [14, 0.58, 6], [0, 0.72, 9]] as const) flame(g, [x, top + 4], size * (full ? 1.15 : 0.55), now, seed);
    fill(['#ff7a1c', '#a3201c', '#3a0c16']);
    for (let i = 0; i < 26; i++) { const [x, y] = [-28 + luck(i * 3) * 56, top + 3 + luck(i * 7) * (4 - top)]; const r = 3 + luck(i) * 3; g.fillStyle = css(i % 3 === 0 ? '#ff9a3c' : '#2c0e16', 0.95); g.fill(form([[x - r, y, true], [x - r * 0.3, y - r, true], [x + r, y - r * 0.4, true], [x + r * 0.5, y + r * 0.8, true]]).path); }
    brushed(g, [[-28, top + 2], [0, top - 1], [28, top + 2]], lamp.hot, 5, 0.3);
  } else if (element === 'water') {
    const surface = Array.from({ length: 9 }, (_, i): Point => [-36 + i * 9, top + now.wave(1, i * 0.9) * 1.8]);
    g.fillStyle = blendOf(g, [0, top, 0, 4], ['#5fbcff', '#1f6ad0', '#0c2a6e']); g.fill(form([...surface, [38, 8, true], [-38, 8, true]]).path);
    for (let i = 0; i < 7; i++) { const y = top + 8 + i * 7; const s = now.wave(0.5, i) * 3; brushed(g, [[-22 + s, y], [-6 + s, y - 2], [10 + s, y]], css(i % 2 === 0 ? '#9fe4ff' : '#0c2a6e', 0.6), 2.6, 0.8); }
    brushed(g, surface, '#f2fdff', 3.6, 0.1);
    if (full) for (const [x, k] of [[-15, 0], [1, 0.4], [16, 0.7]] as const) { const [t] = now.cycle(0.5, k); const y = top - Math.sin(t * Math.PI) * 19; const r = 4.6; g.fillStyle = lamp.deep; g.fill(oval(x, y, r * 1.25, r * 1.5).path); g.fillStyle = lamp.hot; g.fill(oval(x, y, r, r * 1.2).path); g.fillStyle = '#ffffff'; g.fill(oval(x - 1.4, y - 2, 1.5).path); }
  } else if (element === 'earth') {
    for (const [x, h, lean] of [[-19, 21, -0.34], [19, 19, 0.38], [-8, 28, -0.1], [8, 25, 0.16]] as const) crystal(g, [x, top + 7], h * (full ? 1.25 : 0.9), lamp, lean);
    fill(['#4f8a32', '#1f4a24', '#0c2014']);
    for (let i = 0; i < 9; i++) { const [x, y] = [-22 + (i % 3) * 20 + luck(i) * 6, top + 17 + Math.floor(i / 3) * 16]; crystal(g, [x, y], 15, lamp, (luck(i * 3) - 0.5) * 2); }
  } else {
    fill(['#8ff0e2', '#2c8792', '#0f3444']);
    for (let i = 0; i < 9; i++) { const y = top + 5 + i * 6.4; const s = now.wave(0.5, i * 1.3) * 5; brushed(g, [[-30 + s, y], [-8 + s, y - 4], [12 + s, y + 2], [30 + s, y - 2]], css(['#ffffff', '#3fb0b4', '#b4fff0'][i % 3] ?? '#ffffff', 0.8), 4, 0.9); }
    for (const [x, r, k] of full ? [[-12, 11, 0], [11, 14, 2]] as const : [[-9, 6, 0], [10, 7, 2]] as const) for (const [n, color] of ['#0f3444', '#5fd0c4', '#f6fffd'].entries()) brushed(g, Array.from({ length: 13 }, (_, i): Point => { const a = -2.8 + i * 0.42 + now.wave(0.5, k) * 0.3; const d = r * (1 - i * 0.055); return [x + Math.cos(a) * d, top - r * 0.7 + Math.sin(a) * d]; }), color, [8, 5.6, 2.4][n] ?? 2, 0.7);
  }
}

/** `share` is how much of the offering is there, from 0 to 1. */
export function basket(g: G, element: ElementType, share: number, phase: number): void {
  const full = share >= 1;
  const now = nowAt(phase);
  const lamp = LAMPS[element];
  at(g, [0, 2], 0, () => { halo(g, 0, 0, 42, '#03040e', 0.9); }, 1, 0.28);
  if (full) halo(g, 0, -46, 60, lamp.glow, 0.6 + 0.12 * now.wave(0.5));
  light.color = full ? lamp.hot : '#ffd9a0';
  // Behind everything, the dark inside.
  const bowl = form(BOWL);
  onStage(g, (s) => { part(s, form([[-31, -60, true], [31, -60, true], [30, -28], [21, 3], [-21, 3], [-30, -28]]), M.COAL, { drop: 0, size: 0.6 }); }, [45, 80, 45, 20]);
  g.fillStyle = '#0a060e'; g.fill(bowl.path);
  if (share > 0) inside(g, form(ROOM), () => { heap(g, element, LEVEL.empty + (LEVEL.full - LEVEL.empty) * Math.min(1, share), now, full); });
  onStage(g, (s) => {
    // Ribs of bone, and reed woven around the bottom. The level shows between them.
    for (const k of [-1, 1]) bone(s, [[k * 28, -60], [k * 29, -30], [k * 19, 2]], [7, 6.5, 5]);
    for (const [y, half] of [[-9, 23], [0, 20]] as const) {
      part(s, ribbon([[-half, y - 2], [0, y + 2], [half, y - 2]], [9, 10, 9]), M.ROPE, { drop: 2, size: 0.4, paint: () => { for (let i = -5; i < 6; i++) brushed(s, [[i * 4.2 - 2, y - 5], [i * 4.2 + 1.5, y + 1], [i * 4.2 - 1, y + 6]], ink(i % 2 === 0 ? M.WOOD.low : M.ROPE.hi, 0.9), 2.4, 0.4); } });
    }
    // The rim stands in front of the heap, and has the colour of its element.
    part(s, ribbon([[-33, -60], [-15, -54], [0, -53], [15, -54], [33, -60]], [9, 10, 10, 10, 9]), RIMS[element], { drop: 2, size: 0.45, paint: () => { for (let i = -7; i < 8; i++) stroke(s, [[i * 4.4 - 1.6, -48], [i * 4.4 + 1.6, -62]], ink(RIMS[element].low, 0.85), 1.3); } });
    for (const x of [-19, 19]) part(s, ribbon([[x, -62], [x * 1.03, -47]], [6.5, 6]), M.LEATHER, { drop: 1.5, size: 0.25 });
    // The sign of its element hangs on the front, so that an empty one says what it is for.
    stroke(s, curve([[-8, -50], [0, -42], [8, -50]]), ink(M.ROPE.low), 2.4, false);
    part(s, oval(0, -29, 15.5), M.WOOD, { drop: 3, size: 0.5 });
    s.fillStyle = full ? css(lamp.deep) : '#1a141f'; s.fill(oval(0, -29, 12.6).path);
    if (full) { s.lineWidth = 2.4; s.strokeStyle = '#ffe08a'; s.beginPath(); s.arc(0, -29, 14, 0, TAU); s.stroke(); }
    at(s, [0, -29], 0, () => { drawIcon(s, element); }, 0.74);
  }, [45, 80, 45, 20]);
}
