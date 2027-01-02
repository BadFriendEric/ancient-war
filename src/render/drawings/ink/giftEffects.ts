// What a gift does to whoever has it, drawn around them. The same places, sizes and names as in fine/giftEffects.ts: fire
// stands on the ground in front, stone piles up around the feet, and wind circles the body. Everything repeats each second.
// All sizes are game pixels.
import type { ElementType } from '../../../sim';
import { type GiftEffect, MOST_EMBERS, STONE_STEPS } from '../fine/giftEffects';
import { pillar } from './clashPowers';
import { leaf } from './flora';
import { bone, flame, LAMPS, nowAt } from './home';
import { lashing, M, type Material, part } from './kit';
import { at, brushed, css, curve, form, type G, halo, luck, nth, oval, type Point, ribbon, stroke, TAU } from './paint';
import { onStage } from './stage';
import { layered, TONES, tongues } from './tones';

const LOOP = 8;
const ELEMENTS = ['fire', 'water', 'earth', 'air'] as const;
const CLOTHS: Record<ElementType, Material> = { fire: M.HIDE, water: M.TIDE, earth: M.MOSS, air: M.PLUME };
/** Painted twice as large as it is shown, like everything else in this style. */
const small = (g: G, paint: () => void, scale = 0.5): void => { at(g, [0, 0], 0, () => { g.lineJoin = g.lineCap = 'round'; paint(); }, scale); };

// ---------- Fire ----------

/** One flame for each ember, and with the fifth they become one blaze. Where each stands, and how large it is. */
const FLAMES: readonly (readonly (readonly [x: number, y: number, size: number])[])[] = [
  [[2, 9, 0.6]],
  [[-15, 7, 0.64], [15, 8, 0.64]],
  [[-22, 5, 0.7], [22, 5, 0.7], [0, 10, 0.74]],
  [[-27, 3, 0.84], [27, 3, 0.84], [-10, 9, 0.84], [11, 9, 0.84]],
  [[-31, 2, 0.9], [31, 2, 0.9], [-16, 9, 0.72], [17, 9, 0.72], [0, 13, 0.62]],
];
const embers = (count: number): GiftEffect => {
  const list = nth(FLAMES, count - 1);
  return {
    name: `embers${count}`, count: LOOP, reach: [58, 76, 58, 18],
    paint(g, phase) {
      const now = nowAt(phase, 1);
      small(g, () => {
        // Burnt ground that glows, so that the fire belongs to it.
        at(g, [0, 16], 0, () => { halo(g, 0, 0, 40 + count * 15, '#ff5a14', 0.55); halo(g, 0, 0, 34 + count * 12, '#12060c', 0.6); }, 1, 0.24);
        list.forEach(([x, y, size], i) => { flame(g, [x * 2, y * 2], size * 1.62, now, i * 3.7 + 1); });
      });
    },
  };
};
/** Behind the body, only for the blaze. In front it stays low, so that you can still see who burns. */
const blazeBehind: GiftEffect = {
  name: 'embersBack', count: LOOP, reach: [66, 108, 66, 10],
  paint(g, phase) {
    const sway = (i: number): number => Math.sin(phase * TAU + i * 1.9);
    small(g, () => {
      halo(g, 0, -76, 118, '#ff7a1c', 0.55);
      tongues(g, ([[-70, 62, -0.16, 26], [-50, 112, -0.1, 40], [-6, 184, 0.02, 74], [-28, 128, -0.1, 34], [26, 138, 0.08, 38], [50, 124, 0.08, 44], [70, 72, 0.16, 26]] as const).map(([x, long, lean, wide], i) => ({ root: [x, -6 - ((i * 5) % 3) * 5] as Point, turn: -Math.PI / 2 + lean, long: long * (1 + 0.07 * sway(i)), wide, bend: -lean * 2 + 0.16 * sway(i + 2), sway: phase * TAU + i * 1.7 })), TONES.fire);
      for (let i = 0; i < 12; i++) { const t = (luck(i * 7) + phase) % 1; g.fillStyle = css(i % 2 === 0 ? '#ffd98a' : '#ff6a1c', 1 - t * t); g.fill(oval((luck(i * 3) - 0.5) * 150 - t * 10, -70 - t * 110, 2.6 * (1 - t * 0.6), 3.8 * (1 - t * 0.6)).path); }
    });
  },
};

// ---------- Wind ----------

/** Streaks that run around the body, on two levels. */
const wind = (front: boolean): GiftEffect => ({
  name: front ? 'gustFront' : 'gustBack', count: LOOP, reach: [54, 84, 54, 14],
  paint(g, phase) {
    small(g, () => {
      for (const [y, r, offset, wide] of [[-30, 92, 0, 11], [-72, 82, 0.2, 7], [-114, 74, 0.35, 10]] as const) for (const k of [0, 0.5]) {
        const from = (offset + k + phase) * TAU;
        // Only what is on this side of the body.
        const line = Array.from({ length: 15 }, (_, i) => from + (i / 14) * 2.3).filter((a) => Math.sin(a) > -0.05 === front).map((a): Point => [Math.cos(a) * r, y + Math.sin(a) * r * 0.28]);
        if (line.length < 4) continue;
        layered(g, line, wide * Math.min(1, line.length / 9), TONES.air, { taper: 0.9 });
        // Finer strands beside it.
        for (const d of [-9, 8]) brushed(g, line.slice(1, -1).map(([x, b]): Point => [x * 1.02, b + d]), css(d < 0 ? '#d2fff4' : '#2c8792', 0.85), 2.6, 0.9);
      }
    });
  },
});

// ---------- Stone ----------

/** Rocks that pile up around the feet. They change the outline, where a colour alone would be lost in a crowd. */
const ROCKS: readonly (readonly (readonly [x: number, y: number, r: number])[])[] = [
  [[-20, 2, 9], [19, 3, 10], [-1, 8, 8]],
  [[-29, 1, 12], [29, 2, 13], [-12, 9, 11], [11, 10, 12]],
  [[-16, 10, 12], [14, 11, 13]],
];
/** And stones that rise on both sides of the body, as around a shrine. */
const STANDING: readonly (readonly (readonly [x: number, y: number, high: number, lean: number])[])[] = [
  [],
  [[-30, 1, 34, -0.1], [30, 2, 38, 0.1]],
  [[-36, 5, 56, -0.1], [36, 6, 62, 0.1]],
];
/** A rock with moss on top. */
function rock(g: G, x: number, y: number, r: number, seed: number): void {
  part(g, form([[x - r, y + r * 0.4], [x - r * 0.86, y - r * 0.5, true], [x - r * 0.1, y - r * 0.95, true], [x + r * 0.74, y - r * 0.6, true], [x + r, y + r * 0.3], [x + r * 0.4, y + r * 0.62], [x - r * 0.5, y + r * 0.66]]), M.STONE, { drop: 3, size: 0.6, grain: 1, paint: () => {
    for (let i = 0; i < 12; i++) { const q = luck(i * 3 + seed); brushed(g, [[x - r + q * r * 1.9, y - r * 1.05], [x - r + q * r * 1.9, y - r * 0.4 + luck(i) * r * 0.3]], nth(['#3b6133', '#6d9c3c', '#a8cf58'], i % 3), 5, 0.6); }
    stroke(g, [[x + r * 0.1, y - r * 0.5], [x + r * 0.3, y], [x + r * 0.1, y + r * 0.5]], '#1c2030', 1.8, false);
  } });
}
const stones = (step: number): GiftEffect => ({
  name: `stone${step + 1}`, count: 1, reach: [56, 74, 56, 26],
  paint(g) {
    small(g, () => {
      at(g, [0, 16], 0, () => { halo(g, 0, 0, 96, '#04060c', 0.75); }, 1, 0.26);
      onStage(g, (s) => {
        nth(STANDING, step).forEach(([x, y, high, lean], i) => { at(s, [x * 2, y * 2], lean, () => { pillar(s, 3 + i * 40); }, 0.95 + step * 0.08, (high * 2) / 100); });
        nth(ROCKS, step).forEach(([x, y, r], i) => { rock(s, x * 2, y * 2, r * 2, i * 9 + step); });
      }, [112, 148, 112, 52]);
    });
  },
});

// ---------- Small signs of an element ----------

/** An element, about 50 large, with its middle at 0,0. */
const SIGNS: Record<ElementType, (g: G, phase: number) => void> = {
  fire(g, phase) { halo(g, 0, 0, 42, LAMPS.fire.glow, 0.6); flame(g, [0, 17], 0.86, nowAt(phase, 1), 2); },
  water(g, phase) {
    const r = 15 + Math.sin(phase * TAU) * 1.3;
    halo(g, 0, 0, 42, LAMPS.water.glow, 0.7);
    for (const [i, tone] of TONES.water.entries()) { const k = [1.25, 1.06, 0.84, 0.5, 0.2][i] ?? 1; const up = i > 2 ? 2 : 0; g.fillStyle = css(tone); g.fill(form([[0 - up, -25 * k, true], [r * 0.55 * k - up, 5 - 15 * k], [r * k - up, 5 + 2 * k], [-up, 5 + r * 1.05 * k], [-r * k - up, 5 + 2 * k], [-r * 0.55 * k - up, 5 - 15 * k]]).path); }
    g.fillStyle = '#ffffff'; g.fill(oval(-r * 0.45, 1, 2.6, 4.2, 0.4).path);
  },
  earth(g) { halo(g, 0, 0, 40, LAMPS.earth.glow, 0.45); onStage(g, (s) => { rock(s, 0, 2, 20, 4); }, [34, 34, 34, 34]); leaf(g, [2, -14], -0.7, 0.7, 1); leaf(g, [-2, -14], -2.3, 0.6, 1); },
  air(g, phase) {
    halo(g, 0, 0, 42, LAMPS.air.glow, 0.6);
    for (const k of [0, 1 / 3, 2 / 3]) layered(g, Array.from({ length: 9 }, (_, i): Point => { const a = (phase + k) * TAU + i * 0.34; const r = 3 + i * 2.7; return [Math.cos(a) * r, Math.sin(a) * r]; }), 9, TONES.air, { taper: 0.9 });
  },
};
/** A spark of an element, which circles whoever has a second or a borrowed gift. */
const wisp = (element: ElementType): GiftEffect => ({ name: `wisp-${element}`, count: element === 'earth' ? 1 : LOOP, reach: [18, 20, 18, 18], paint: (g, phase) => { small(g, () => { SIGNS[element](g, phase); }, 0.43); } });

/** A pole beside a building that was infused, with its second element between two horns. */
const totem = (element: ElementType): GiftEffect => ({
  name: `totem-${element}`, count: LOOP, reach: [28, 80, 30, 10],
  paint(g, phase) {
    const cloth = CLOTHS[element];
    const wave = (n: number): number => Math.sin(phase * TAU - n * 1.3) * 3.4;
    small(g, () => {
      at(g, [0, 5], 0, () => { halo(g, 0, 0, 42, '#04060c', 0.8); }, 1, 0.28);
      onStage(g, (s) => {
        // A rag in the colour of the element waves from it.
        const line: Point[] = [[2, -70], [18, -68 + wave(0.5)], [34, -65 + wave(1.4)], [50, -62 + wave(2.3)]];
        part(s, ribbon(line, [25, 27, 21, 2]), cloth, { drop: 0, size: 0.6, origin: [2, -70], turn: 0.2, grain: 1, paint: () => { brushed(s, line, css(cloth.hi, 0.7), 4, 0.3); brushed(s, line.map(([x, y]): Point => [x, y + 7]), css(cloth.low, 0.8), 3, 0.3); } });
        part(s, ribbon([[-2, 6], [1.5, -44], [0, -90]], [17, 13, 12]), M.WOOD, { drop: 3, size: 0.5, turn: 1.5, grain: 1 });
        for (const [y, m] of [[-26, M.ROPE], [-78, cloth]] as const) at(s, [0, y], Math.PI / 2, () => { lashing(s, -4, 13, 8.4, m); });
        for (const side of [-1, 1]) bone(s, [[side * 3, -84], [side * 25, -93], [side * 33, -120]], [15, 12, 1.5], false, 2);
      }, [56, 160, 60, 20]);
      at(g, [0, -113], 0, () => { SIGNS[element](g, phase); }, 1.05);
    });
  },
});

/** Mud and roots that hold on to the feet of whoever is slowed. */
const mud: GiftEffect = {
  name: 'mud', count: 1, reach: [38, 28, 38, 18],
  paint(g) {
    small(g, () => {
      onStage(g, (s) => {
        part(s, form([[-64, 9], [-42, -7], [0, -11], [46, -7], [66, 9], [42, 23], [-6, 27], [-48, 23]]), { hi: '#9a7350', base: '#5a3d2e', low: '#3a2622', deep: '#180d12' }, { drop: 0, size: 0.8, turn: 0, grain: 1, paint: () => { for (let i = 0; i < 12; i++) { const [x, y] = [-50 + luck(i) * 84, -6 + luck(i * 3) * 26]; brushed(s, [[x, y], [x + 10, y - 2], [x + 22, y]], css(i % 3 === 0 ? '#c49a6c' : '#24141a', 0.55), 3, 0.7); } } });
        for (const [x, h, lean] of [[-36, 42, 15], [32, 46, -15], [-5, 36, 10], [14, 32, -12], [52, 26, -12]] as const) {
          const root = curve([[x - lean * 0.9, 17], [x - lean * 0.7, 16 - h * 0.55], [x + lean * 0.4, 16 - h], [x + lean * 1.4, 16 - h * 0.72]], 3);
          part(s, ribbon(root, root.map((_, i) => 13 * (1 - i / root.length) + 1.4), 2), M.MOSS, { drop: 3, size: 0.45, turn: 1 });
          leaf(s, nth(root, 6), lean > 0 ? -2.4 : -0.7, 0.45, 1);
        }
      }, [76, 50, 78, 34]);
    });
  },
};

export const INK_GIFT_EFFECTS: readonly GiftEffect[] = [
  ...Array.from({ length: MOST_EMBERS }, (_, i) => embers(i + 1)),
  blazeBehind, wind(false), wind(true),
  ...STONE_STEPS.map((_, i) => stones(i)),
  ...ELEMENTS.map(wisp), ...ELEMENTS.map(totem), mud,
];
