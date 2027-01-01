// What happens to a unit because of a gift, drawn around it and not on it, so that it fits everyone. Each has a place and
// a colour of its own: fire stands on the ground in front, stone grows up the body, and white wind circles it. All
// sizes are game pixels: an ordinary unit is about 90 tall, and its feet are at 0,0.
import type { ElementType } from '../../../sim';
import { blob, BONE, Brush, CLOTHS, curve, DARK, disc, OLD_BONE, type Point, poly, TAU, tube, WOOD } from './brush';
import { boulder, monolith, STONE } from './parts';

/** Left, up, right and down from 0,0. */
type Reach = readonly [number, number, number, number];
export interface GiftEffect {
  name: string;
  /** How many pictures, which repeat after one second. */
  count: number;
  reach: Reach;
  paint: (g: CanvasRenderingContext2D, phase: number) => void;
}

/** The drawings of `Brush` are made for about twice this size. */
const small = (g: CanvasRenderingContext2D, scale: number, paint: (brush: Brush) => void): void => { g.save(); g.scale(scale, scale); paint(new Brush(g)); g.restore(); };
const { fire: FIRE, water: WATER, earth: EARTH } = CLOTHS;
const LOOP = 8;

/** One flame for each ember, and with the fifth they become one blaze. Where each stands, and how large it is. */
const FLAMES: readonly (readonly (readonly [x: number, y: number, size: number])[])[] = [
  [[2, 9, 0.72]],
  [[-15, 7, 0.82], [15, 8, 0.82]],
  [[-22, 5, 0.95], [22, 5, 0.95], [0, 10, 1]],
  [[-27, 3, 1.15], [27, 3, 1.15], [-10, 9, 1.25], [11, 9, 1.25]],
  [[-33, 1, 2], [33, 1, 2], [-17, 8, 1.6], [18, 8, 1.6], [0, 12, 1.45]],
];
/** Behind the body, only for the blaze. In front it stays low, so that you can still see who burns. */
const BEHIND = [[-20, -4, 2.5], [21, -4, 2.5], [0, -6, 3.1]] as const;
export const MOST_EMBERS = FLAMES.length;

function embers(count: number): GiftEffect {
  const list = FLAMES[count - 1] ?? [];
  const isBlaze = count === MOST_EMBERS;
  const tall = Math.max(...list.map(([, y, size]) => size * 42 - y));
  const wide = Math.max(...list.map(([x, , size]) => Math.abs(x) + size * 14));
  return {
    name: `embers${count}`, count: LOOP, reach: [wide + 4, tall + 10, wide + 4, 18],
    paint(g, phase) {
      small(g, 0.5, (brush) => {
        // Burnt ground, so that the fire can be seen on the bright road.
        brush.faint(0.55, () => { brush.light(disc(0, 14, wide * 1.7, 15), '#3a1712'); });
        list.forEach(([x, y, size], i) => { brush.fire(x * 2, y * 2, 34 * size, 62 * size, phase + i * 0.37, -6, { sparks: isBlaze ? 2 : 1, light: 0 }); });
        // White heat.
        if (isBlaze) for (const [x, h] of [[-62, 62], [0, 44], [64, 60]] as const) brush.light(tube([[x, 20], [x + Math.sin(phase * TAU + x) * 5, 20 - h * 0.5], [x - 4, 20 - h]], [20, 17, 1]), '#fff8d8');
      });
    },
  };
}

const blazeBehind: GiftEffect = {
  name: 'embersBack', count: LOOP, reach: [62, 112, 62, 8],
  paint(g, phase) { small(g, 0.5, (brush) => { brush.halo(0, -90, 122, 0.8, '#ff8a1c'); BEHIND.forEach(([x, y, size], i) => { brush.fire(x * 2, y * 2, 34 * size, 62 * size, phase + i * 0.29, 0, { sparks: 2, light: 0 }); }); }); },
};

/** Streaks that run around the body, on two levels. */
function wind(front: boolean): GiftEffect {
  return {
    name: front ? 'gustFront' : 'gustBack', count: LOOP, reach: [52, 84, 52, 12],
    paint(g, phase) {
      small(g, 0.5, (brush) => {
        for (const [y, r, offset, width] of [[-34, 88, 0, 17], [-112, 72, 0.3, 16]] as const) for (const k of [0, 0.5]) {
          const from = (offset + k + phase) * TAU;
          // Only what is on this side of the body.
          const arc = Array.from({ length: 12 }, (_, i) => from + (i / 11) * 2.2).filter((a) => Math.sin(a) > -0.05 === front);
          if (arc.length < 3) continue;
          brush.gust(arc.map((a): Point => [Math.cos(a) * r, y + Math.sin(a) * r * 0.3]), width);
        }
      });
    },
  };
}

/** How far up the body the stone reaches in each step, of its whole height. */
export const STONE_STEPS = [0.2, 0.5, 0.82] as const;
/** Rocks that pile up around the feet. They change the outline, where a colour alone would be lost in a crowd. */
const ROCKS: readonly (readonly (readonly [x: number, y: number, r: number])[])[] = [
  [[-20, 2, 9], [19, 3, 10], [-1, 8, 8]],
  [[-29, 1, 12], [29, 2, 13], [-12, 9, 11], [11, 10, 12]],
  [[-16, 10, 12], [14, 11, 13]],
];
/** And stones that rise on both sides of the body, as around a shrine. */
const STANDING: readonly (readonly (readonly [x: number, y: number, wide: number, high: number, lean: number])[])[] = [
  [],
  [[-28, 0, 17, 30, -3], [28, 1, 18, 34, 3]],
  [[-34, 4, 20, 54, -4], [34, 5, 21, 60, 4]],
];
function stones(step: number): GiftEffect {
  const rocks = ROCKS[step] ?? [];
  const standing = STANDING[step] ?? [];
  return {
    name: `stone${step + 1}`, count: 1, reach: [50, 66, 52, 26],
    paint(g) { small(g, 0.5, (brush) => { brush.faint(0.4, () => { brush.light(disc(0, 12, 84, 20), DARK); }); for (const [x, y, w, h, lean] of standing) monolith(brush, [x * 2, y * 2], w * 2, h * 2, lean * 2, { tint: '#d8d5c6' }); for (const [x, y, r] of rocks) boulder(brush, [x * 2, y * 2], r * 2, { moss: false, tint: '#d8d5c6' }); }); },
  };
}

const ELEMENTS = {
  fire(brush: Brush, time: number) { brush.halo(0, 0, 40, 0.5, FIRE.halo); brush.fire(0, 20, 30, 50, time, 0, { sparks: 0, light: 0 }); },
  water(brush: Brush, time: number) { const r = 16 + Math.sin(time * TAU) * 1.5; brush.halo(0, 0, 40, 0.5, WATER.halo); brush.light(tube([[0, -26], [0, -8], [0, 6]], [1, r * 1.5, r * 2]), '#175fc4'); brush.light(tube([[0, -18], [0, -5], [0, 5]], [1, r, r * 1.4]), '#8fe4ff'); brush.light(disc(-5, 2, 4, 5), '#ffffff'); },
  earth(brush: Brush) { boulder(brush, [0, 2], 25, { tint: '#e6e2d0' }); },
  air(brush: Brush, time: number) {
    brush.halo(0, 0, 40, 0.5, '#c8fff2');
    for (const k of [0, 0.5]) brush.gust(Array.from({ length: 9 }, (_, i): Point => { const a = (time + k) * TAU + i * 0.42; const r = 5 + i * 2.3; return [Math.cos(a) * r, Math.sin(a) * r]; }), 13);
  },
} satisfies Record<ElementType, (brush: Brush, time: number) => void>;

/** A spark of an element, which circles whoever has a second or a borrowed gift. */
const wisp = (element: ElementType): GiftEffect => ({ name: `wisp-${element}`, count: element === 'earth' ? 1 : LOOP, reach: [14, 18, 14, 14], paint: (g, phase) => { small(g, 0.42, (brush) => { brush.faint(0.55, () => { brush.light(disc(0, 0, 22, 22), '#1a1626'); }); ELEMENTS[element](brush, phase); }); } });

/** A pole beside a building that was infused, with its second element on top. */
const totem = (element: ElementType): GiftEffect => ({
  name: `totem-${element}`, count: LOOP, reach: [26, 76, 26, 8],
  paint(g, phase) {
    small(g, 0.5, (brush) => {
      const cloth = CLOTHS[element];
      brush.faint(0.45, () => { brush.light(disc(0, 4, 30, 9), DARK); });
      brush.fill(tube([[-2, 4], [1, -44], [0, -88]], [17, 13, 12]), WOOD, { to: '#4a2d2c', axis: [0, -88, 0, 4], size: 0.5 });
      for (const y of [-30, -62]) brush.fill(tube([[-8, y], [8, y + 2]], [10, 10]), cloth.main, { size: 0.4 });
      // A rag in the colour of the element waves from it.
      const wave = Math.sin(phase * TAU) * 4;
      brush.fill(blob([[4, -78], [26, -74 + wave * 0.5], [46, -70 + wave], [36, -58 + wave], [44, -44 + wave], [22, -50 + wave * 0.5], [4, -52]], 8), cloth.main, { to: cloth.dark, axis: [0, 0, 46, 0], size: 0.4 });
      // Two horns hold the element.
      for (const side of [-1, 1]) brush.horn([[side * 4, -84], [side * 26, -92], [side * 33, -118]], [14, 11, 2], { rings: 1, color: BONE, dark: OLD_BONE });
      brush.at([0, -112], 0, () => { ELEMENTS[element](brush, phase); }, 1.15);
    });
  },
});

/** Mud and roots that hold on to the feet of whoever is slowed. */
const mud: GiftEffect = {
  name: 'mud', count: 1, reach: [36, 24, 36, 16],
  paint(g) {
    small(g, 0.5, (brush) => {
      brush.light(blob([[-60, 8], [-40, -8], [0, -12], [44, -8], [62, 8], [40, 22], [-6, 26], [-46, 22]], 7), '#4a3226');
      brush.light(blob([[-44, 6], [-10, -4], [34, -2], [42, 8], [8, 16], [-32, 15]], 7), '#6b4a34');
      for (const [x, h, lean] of [[-32, 40, 15], [30, 42, -15], [-4, 34, 9], [12, 30, -12]] as const) brush.fill(tube(curve([[x, 16], [x - lean * 0.6, 16 - h * 0.6], [x + lean * 0.5, 16 - h], [x + lean * 1.5, 16 - h * 0.7]], 4), [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2]), EARTH.light, { to: EARTH.dark, axis: [0, 16 - h, 0, 16], size: 0.45 });
    });
  },
};

/** What flies off when the stone breaks. */
const chip: GiftEffect = { name: 'chip', count: 1, reach: [9, 9, 9, 9], paint(g) { small(g, 0.5, (brush) => { brush.fill(poly([[-14, 4], [-8, -11], [7, -13], [15, 2], [4, 13]]), '#d8d5c6', { to: STONE.dark, axis: [-8, -12, 6, 12], size: 0.4 }); }); } };

const IN_ORDER: readonly ElementType[] = ['fire', 'water', 'earth', 'air'];
/** All of them fit into one small texture. */
export const GIFT_EFFECTS: readonly GiftEffect[] = [
  ...FLAMES.map((_, i) => embers(i + 1)),
  blazeBehind, wind(false), wind(true),
  ...STONE_STEPS.map((_, i) => stones(i)),
  ...IN_ORDER.map(wisp),
  ...IN_ORDER.map(totem),
  mud, chip,
];
