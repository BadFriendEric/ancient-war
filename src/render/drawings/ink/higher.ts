// What the four units share at levels 2 and 3: light in the cracks of their limbs, and their element, which moves on them
// and stands behind them. It stays thin and behind the body, so that a road full of them can still be told apart.
import { cracks, type Lamp } from './home';
import { chestAt, type Joints, type Limb } from './motion';
import { angle, between, blendOf, brushed, css, curve, form, type G, halo, inside, last, luck, nth, oval, plus, type Point, ribbon, TAU } from './paint';
import type { Moment } from './record';

// ---------- The body ----------

/** Where the cracks of a limb are. `wide` is how far they go to each side. */
export const limb = ({ from, joint, end }: Limb, wide = 2.4): Point[] => [0.3, 0.55, 0.8].map((k, i) => plus(between(from, joint, k), [i % 2 === 0 ? wide : -wide, 0])).concat([0.1, 0.35, 0.6, 0.85].map((k, i) => plus(between(joint, end, k), [(i % 2 === 0 ? 2 : -2) * (wide / 2.4), 0])));
/** Light in the legs and the chest, and a heart that shines. */
export function glowing(g: G, j: Joints, lamp: Lamp, wide = 2.4): void {
  cracks(g, [limb(j.nearLeg, wide), limb(j.farLeg, wide), [chestAt(j, -14, 12), chestAt(j, -4, 20), chestAt(j, 6, 14), chestAt(j, 15, 24)]], lamp, 1.7);
  const [x, y] = chestAt(j, 2, 24);
  halo(g, x, y, 34, lamp.glow, 0.95);
  g.fillStyle = lamp.hot; g.fill(oval(x, y, 7, 8.4).path);
  g.fillStyle = lamp.core; g.fill(oval(x, y, 4, 5).path);
}

// ---------- Places on cloth ----------

/** Points along the hem of a cloak that hangs on these lines, and where the cloth points there. */
export function hemOf({ lines }: Moment, names: readonly string[], many: number): { at: Point; turn: number }[] {
  const hung = names.map((name) => lines[name] ?? [[0, 0] as Point]);
  return Array.from({ length: many }, (_, i) => {
    const q = (i / (many - 1)) * (hung.length - 1); const n = Math.min(hung.length - 2, Math.floor(q));
    const [a, b] = [nth(hung, n), nth(hung, n + 1)];
    const end = between(last(a), last(b), q - n);
    const before = between(nth(a, a.length - 3), nth(b, b.length - 3), q - n);
    return { at: between(end, before, 0.25), turn: angle(before, end) };
  });
}

// ---------- Water ----------

const SEA = [['#071634', 1.3], ['#14489a', 1], ['#2b8fe6', 0.72], ['#8fdcff', 0.36], ['#f4fdff', 0.13]] as const;

/** Water that runs off the hem and falls. It never reaches below the ground. */
export function spill(g: G, now: Moment, places: readonly { at: Point; turn: number }[], long: number, wide: number): void {
  const lines = places.map(({ at: [x, y], turn }, n) => {
    const far = long * (0.75 + luck(n * 5) * 0.5) * (1 + 0.1 * now.wave(1, n * 2));
    return Array.from({ length: 7 }, (_, s): Point => { const q = s / 6; const side = now.wave(1, n * 1.7 - q * 3) * q * 4; return [x + Math.cos(turn) * far * 0.55 * q + side - now.ground * 0.04 * q * q, Math.min(6, y + Math.sin(turn) * far * 0.4 * q + far * 0.6 * q * q)]; });
  });
  for (const [color, k] of SEA) { g.fillStyle = color; for (const line of lines) g.fill(ribbon(line, line.map((_, s) => wide * k * (1 - (s / 6) ** 1.4) + 0.1), 3).path); }
  for (let i = 0; i < 8; i++) {
    const [t] = now.cycle(1, luck(i * 3)); const line = nth(lines, i % lines.length); const [x, y] = last(line);
    const r = 3.4 * (1 - t * 0.5); const low = Math.min(4, y - 8 + t * t * 46);
    g.fillStyle = css('#14489a', 1 - t); g.fill(oval(x + (luck(i) - 0.5) * 12, low, r * 1.5, r * 1.9).path);
    g.fillStyle = css('#d8f6ff', 1 - t); g.fill(oval(x + (luck(i) - 0.5) * 12, low, r * 0.8, r * 1.1).path);
  }
}

/** A wave that stands behind someone and curls over the head, without ever breaking. */
export function standingWave(g: G, now: Moment, [x, y]: Point): void {
  const s = (n: number): number => now.wave(0.5, n) * 4;
  const put = (list: readonly Point[]): Point[] => curve(list.map(([a, b]): Point => [x + a, y + b]), 9);
  halo(g, x - 30, y - 160, 180, '#2f9dff', 0.3);
  const outer = put([[-134, 10], [-114, -50], [-110, -136 + s(0)], [-88, -218 + s(1)], [-34, -272 + s(2)], [34, -278 + s(3)], [84, -238 + s(4)]]);
  const inner = put([[-54, 10], [-78, -44], [-84, -126], [-66, -198 + s(1)], [-22, -242 + s(2)], [34, -254 + s(3)], [81, -234 + s(4)]]);
  const n = outer.length - 1;
  const row = (k: number): Point[] => outer.map((p, i) => between(p, nth(inner, i), k));
  const body = form([...outer, ...[...inner].reverse()]);
  g.lineWidth = 5; g.strokeStyle = '#061230'; g.stroke(body.path);
  g.fillStyle = blendOf(g, [x - 150, y, x + 40, y], ['#2b86e0', '#1c5cb4', '#0c2c70']); g.fill(body.path);
  inside(g, body, () => {
    for (let i = 0; i < 5; i++) brushed(g, row(0.1 + i * 0.2), css(['#123f8c', '#3f9cf0'][i % 2] ?? '#123f8c', 0.8), 8, 0.2);
    // Water that runs up through it.
    for (let i = 0; i < 20; i++) {
      const [t] = now.cycle(0.5, luck(i * 3)); const from = Math.round(t * (n + 14)) - 14;
      const line = row(luck(i * 7) * 0.9 + 0.05).slice(Math.max(0, from), Math.max(0, from + 14));
      if (line.length > 2) brushed(g, line, css(['#ffffff', '#8fdcff', '#5fbcff'][i % 3] ?? '#ffffff', 0.9), 3.6, 0.8);
    }
    brushed(g, row(0.97), '#071c4c', 9, 0.3);
  });
  brushed(g, row(0.03), '#bff0ff', 4, 0.5);
  // The crest reaches forward with claws of foam.
  const claws = Array.from({ length: 7 }, (_, i): Point[] => { const [cx, cy] = nth(outer, Math.round(n * (0.64 + i * 0.06))); const far = 16 + (i % 2) * 8 + now.wave(1, i) * 3; return [[cx, cy + 2], [cx + far * 0.8, cy + far * 0.1], [cx + far * 1.1, cy + far * 0.9]]; });
  for (const [color, w] of [['#1d5cae', 13], ['#8fcfff', 9], ['#f8feff', 5]] as const) for (const claw of claws) brushed(g, claw, color, w, 0.6);
  const drops = Array.from({ length: 60 }, (_, i) => { const k = luck(i * 3); const [px, py] = nth(outer, Math.round(n * (0.44 + 0.56 * k))); return [px + (luck(i * 5) - 0.5) * 16 + now.wave(0.5, i) * 1.6, py + (luck(i * 7) - 0.4) * 14 + now.wave(1, i) * 1.4, (2.2 + luck(i * 11) * 3.8) * (0.6 + 0.5 * k)] as const; });
  for (const [color, k, d] of [['#1d5cae', 1.4, 2], ['#8fcfff', 1, 0], ['#f8feff', 0.68, -1]] as const) { g.fillStyle = color; for (const [px, py, r] of drops) g.fill(oval(px - d * 0.4, py + d, r * k).path); }
}

// ---------- Wind ----------

const AIR = [['#0c3442', 1.35], ['#2c8792', 1], ['#8ff0e2', 0.56], ['#ffffff', 0.18]] as const;
/** Wind that streams away from these places, like long ribbons. */
export function streams(g: G, now: Moment, places: readonly (readonly [root: Point, turn: number, long: number, wide: number])[]): void {
  const lines = places.map(([[x, y], turn, long], n) => Array.from({ length: 9 }, (_, s): Point => { const q = s / 8; const far = long * (1 + 0.1 * now.wave(1, n * 2)) * q; const side = now.wave(1.5, n * 2.1 - q * 4.5) * q * 11; return [x + Math.cos(turn) * far - Math.sin(turn) * side, y + Math.sin(turn) * far + Math.cos(turn) * side]; }));
  for (const [color, k] of AIR) for (const [n, line] of lines.entries()) brushed(g, curve(line, 3), color, (places[n]?.[3] ?? 10) * k, 0.9);
}

/** A whirlwind of thin rings around someone: first the halves behind, later the lowest ones in front. */
export function storm(g: G, now: Moment, [x, y]: Point, front: boolean): void {
  if (!front) halo(g, x, y - 140, 180, '#3fd0c4', 0.35);
  for (let i = 0; i < (front ? 2 : 7); i++) {
    const k = i / 6;
    const [cx, cy, r] = [x + now.wave(0.5, k * 3) * 9 * k, y - 6 - k * 272, 46 + 78 * k ** 0.85];
    const put = (a: number): Point => [cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.25 + Math.cos(a) * r * 0.08];
    // Both halves reach a little around the side, so that the rings close.
    const from = (front ? 0 : Math.PI) - 0.3;
    const whole = Array.from({ length: 25 }, (_, q) => put(from + (q / 24) * (Math.PI + 0.6)));
    for (const [color, w] of AIR.slice(0, 3)) brushed(g, whole, css(color, 0.9), (9 + 4 * k) * w, 0.85);
    // Gusts that race along it.
    for (let n = 0; n < 2; n++) {
      const start = ((((n / 2) * TAU + i * 1.3 + now.phase * TAU * (i % 2 === 0 ? 2 : 1)) % TAU) + TAU) % TAU;
      const line = Array.from({ length: 13 }, (_, q) => start + (q / 12) * 1.5).filter((a) => Math.sin(a) > 0 === front).map(put);
      if (line.length > 4) { brushed(g, line, '#d2fff4', 9 + 4 * k, 0.9); brushed(g, line, '#ffffff', 5 + 2 * k, 0.9); }
    }
  }
}
