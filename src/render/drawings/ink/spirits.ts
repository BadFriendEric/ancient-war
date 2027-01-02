// What a champion calls: its own spirit, which fills the sky, the herd that runs over a spot, and the storm. They wear the
// skull and the antlers of the champion, but are made of the elements.
import type { ElementType } from '../../../sim';
import { BEAST_FRAMES, type Paint, type Picture } from '../sparks';
import { beastLeg, bent, type LegPlan } from './beasts';
import { antlers, greatSkull, jaw, TIPS } from './champion';
import { cracks, type Lamp, LAMPS, nowAt, TRIBE, type Tribe } from './home';
import { ink, type Material, part, turnedAway } from './kit';
import { angle, at, brushed, css, form, type G, halo, luck, mix, nth, oval, plus, type Point, shine, sprite, TAU } from './paint';
import { onStage } from './stage';
import { cloud } from './stormcaller';
import { type Tongue, TONES, tongues } from './tones';

const FOUR = ['fire', 'water', 'earth', 'air'] as const;
/** In the order of `TIPS`. */
const CROWN = ['earth', 'water', 'air', 'fire'] as const;

/** An eye that burns below the brow of the great skull. */
function eye(g: G, { glow, hot, core }: Lamp, size = 1): void {
  halo(g, 23, -38, 38 * size, glow, 1);
  for (const [k, color, blur] of [[1.25, glow, 12], [0.9, hot, 6], [0.48, core, 0]] as const) shine(g, form([[23 - 13 * k, -39 - 6 * k, true], [23 + 15 * k, -38 + 2 * k, true], [23 + 6 * k, -38 + 8 * k, true], [23 - 9 * k, -38 + 6 * k, true]]), color, glow, blur);
}

// ---------- The herd ----------

/** Dark, so that the skull and the light in its cracks stand out. */
const BODIES: Record<ElementType, Material> = {
  fire: { hi: '#ff9a4a', base: '#8f2a1c', low: '#4e131a', deep: '#1c060e' },
  water: { hi: '#6fd2ff', base: '#1f5a9c', low: '#123264', deep: '#06122c' },
  earth: { hi: '#b9e65e', base: '#3c7036', low: '#21432a', deep: '#0c1e16' },
  air: { hi: '#a8fff0', base: '#33808a', low: '#1d4a58', deep: '#0a1f2a' },
};
const HIND: LegPlan = { long: 84, heel: 26, side: -1, back: 0.2, upper: [[-0.44, 8, 9], [-0.3, 21, 21], [0, 25, 24], [0.5, 17, 15], [1.06, 8, 9]], lower: [[-0.1, 9, 9], [0.3, 10, 8], [0.7, 6.4, 6], [1.05, 5.6, 5.6]], heelRows: [[-0.1, 6, 6.4], [0.5, 5.4, 5.4], [1, 7, 7]] };
const FRONT: LegPlan = { long: 80, heel: 20, side: 1, back: -0.1, upper: [[-0.5, 8, 8], [-0.34, 18, 18], [0, 22, 21], [0.5, 14, 13], [1.06, 8, 8]], lower: [[-0.1, 8.4, 8.4], [0.3, 9, 8], [0.7, 6, 5.8], [1.05, 5.4, 5.4]], heelRows: [[-0.1, 6, 6], [0.5, 5.2, 5.2], [1, 7, 7]] };
/** Where the road is, in the drawing. */
const ROAD = 95;

/** One beast at full gallop, from stretched to gathered and back. Its hooves reach y = 55. */
function beast(element: ElementType, t: number): Paint {
  const m = BODIES[element];
  const tones = TONES[element];
  const lamp = LAMPS[element];
  return (outside) => { at(outside, [0, 0], 0, () => { onStage(outside, (g) => {
    const a = t * TAU;
    const long = Math.cos(a);
    // It flies while it is gathered, and dives onto its front hooves.
    const lift = -7 - 7 * Math.cos(a + 2.4);
    const tip = 0.07 * Math.sin(a + 0.6);
    const on = ([x, y]: Point): Point => [x * Math.cos(tip) - y * Math.sin(tip), x * Math.sin(tip) + y * Math.cos(tip) + lift];
    const [hip, chest] = [on([-58 - 5 * long, 2]), on([44 + 5 * long, 2])];
    const toes = (from: Point, k: number, late: number): Point => { const b = a + late; return [from[0] + k * (62 * Math.cos(b) + 10), ROAD - 13 - Math.max(0, -k * Math.sin(b)) * 40]; };
    const leg = (from: Point, k: 1 | -1, late: number, far: boolean) => {
      const l = bent(from, toes(from, k, late), k === 1 ? FRONT : HIND);
      beastLeg(g, l, k === 1 ? FRONT : HIND, m, far);
      const [x, y] = l.toes;
      at(g, [x, y], angle(l.heel, l.toes) - Math.PI / 2, () => { part(g, form([[-7, -4], [7, -4], [11, 11, true], [-8, 12, true]]), turnedAway(HOOF, far), { drop: 1.5, size: 0.35 }); });
      if (!far) cracks(g, [[plus(l.from, [-3, 8]), plus(l.knee, [3, -8]), plus(l.knee, [-1, 8]), l.heel]], lamp, 1.8);
    };
    leg(hip, -1, 0.5, true); leg(chest, 1, 0.5, true);
    // The tail and the back burn, and are blown backwards.
    const back = on([-88, -14]);
    tongues(g, [0, 1, 2].map((i): Tongue => ({ root: back, turn: Math.PI - 0.5 + i * 0.36, long: 74 - i * 12, wide: 21, bend: 0.5, sway: a + i * 2 })), tones);
    tongues(g, Array.from({ length: 6 }, (_, i): Tongue => ({ root: on([-66 + i * 21, -34 - i * 3.4]), turn: Math.PI + 0.62, long: 44 + (i % 2) * 12 + i * 3, wide: 20, bend: -0.5, sway: a + i * 1.7 })), tones);
    part(g, form([[-94, -14], [-84, -36], [-52, -40], [-12, -38], [26, -56], [58, -52], [78, -28], [76, 4], [58, 28], [24, 31], [-16, 20], [-46, 17], [-76, 24], [-92, 8]].map(([x, y]) => on([x ?? 0, y ?? 0]))), m, { drop: 0, size: 1.5, turn: 0.2, grain: 1, paint: () => {
      for (let row = 0; row < 6; row++) for (let i = 0; i < 17; i++) {
        const [x, y] = on([-96 + i * 11 + (row % 2) * 5, -50 + row * 14]);
        brushed(g, [[x, y], [x - 9, y + 3], [x - 19, y + 8 + luck(i + row) * 4]], ink(mix(m.low, m.hi, luck(row * 17 + i) * 0.85), 0.8), 4.6, 0.8);
      }
    } });
    cracks(g, [[[-78, -14], [-54, -4], [-36, -16], [-10, -4], [14, -14]], [[-36, -16], [-30, -30]], [[14, -14], [28, 8], [22, 22]], [[14, -14], [40, -30], [56, -22]]].map((line) => line.map(([x, y]) => on([x ?? 0, y ?? 0]))), lamp, 2.6);
    leg(hip, -1, 0, false); leg(chest, 1, 0, false);
    // Mane, and the head low for the blow.
    const neck = on([70, -20]);
    tongues(g, Array.from({ length: 7 }, (_, i): Tongue => ({ root: plus(neck, [-4 + Math.cos(1.9 + i * 0.44) * 16, Math.sin(1.9 + i * 0.44) * 24]), turn: 2.3 + i * 0.21, long: 70 + (i % 2) * 20, wide: 27, bend: 0.42 - i * 0.12, sway: a + i * 1.3 })), tones);
    at(g, neck, 0.5 - 0.12 * Math.sin(a), () => {
      sprite(g, 'champion-antlers', [-90, -155, 98, -40], antlers);
      at(g, [-4, -13], 0.34, () => { sprite(g, 'champion-jaw', [-16, -30, 80, 32], jaw); });
      sprite(g, `herd-skull-${element}`, [-34, -86, 92, 22], (s) => { greatSkull(s, () => { cracks(s, [[[-12, -70], [0, -64], [-4, -56], [10, -60]], [[52, -44], [60, -34], [70, -32]]], lamp, 2); }); });
      eye(g, lamp);
    }, 0.86);
  }, [205, 190, 215, 110]); }, 0.58); };
}
const HOOF: Material = { hi: '#8a8498', base: '#3a3446', low: '#221c2e', deep: '#0c0814' };

// ---------- The great spirits ----------

type Mood = 'strike' | 'rally' | 'unbroken';
/** Burning with its four elements, glowing with new life, or cold as a ghost that came back. */
const MOODS: Record<Mood, { lamp: Lamp; mane: readonly ElementType[]; open: number }> = {
  strike: { lamp: LAMPS.fire, mane: ['fire', 'air', 'earth', 'water', 'fire'], open: 1 },
  rally: { lamp: LAMPS.earth, mane: ['earth', 'air', 'earth', 'air', 'earth'], open: 0.2 },
  unbroken: { lamp: LAMPS.water, mane: ['water', 'air', 'water', 'air', 'water'], open: 0.8 },
};
function spirit(mood: Mood): Paint {
  const { lamp, mane, open } = MOODS[mood];
  return (outside) => { at(outside, [-2, 62], 0, () => {
    halo(outside, 10, -40, 128, lamp.glow, 0.5);
    onStage(outside, (g) => {
      // Its mane is all that it has for a body, and blows away behind it.
      mane.forEach((element, i) => {
        const a = Math.PI * 1.3 - i * 0.36;
        tongues(g, Array.from({ length: 5 }, (_, n): Tongue => { const b = a + (n - 2) * 0.13; return { root: [2 + Math.cos(b) * 16, -30 + Math.sin(b) * 24], turn: b, long: 78 + luck(i * 5 + n) * 36, wide: 21, bend: 0.55 - i * 0.06, sway: i * 2 + n * 1.3 }; }), TONES[element]);
      });
      sprite(g, 'champion-antlers', [-90, -155, 98, -40], antlers);
      // A throat full of light.
      g.fillStyle = css(lamp.deep); g.fill(form([[-6, -28], [22, -28], [58, -18], [58, open * 26], [30, 8 + open * 26], [0, 2]]).path);
      halo(g, 32, 2 + open * 8, 30 + 30 * open, lamp.glow, 1);
      g.fillStyle = css(lamp.hot); g.fill(form([[6, -20], [38, -18], [50, open * 12], [24, 2 + open * 16]]).path);
      if (mood !== 'rally') { g.fillStyle = lamp.core; g.fill(form([[13, -17], [32, -15], [38, open * 5], [23, open * 11]]).path); }
      at(g, [-4, -13], open * 0.62, () => { sprite(g, 'champion-jaw', [-16, -30, 80, 32], jaw); });
      greatSkull(g, () => { cracks(g, [[[-14, -70], [-2, -66], [-6, -54], [8, -62], [20, -70]], [[-18, -40], [-10, -32], [-14, -22]], [[50, -48], [60, -36], [72, -34]]], lamp, 2.2); });
      eye(g, lamp, 1.25);
      // Its own light falls on all of it from below.
      g.save(); g.globalCompositeOperation = 'source-atop';
      const light = g.createLinearGradient(0, 50, 0, -110);
      for (const [k, strong] of [[0, 0.75], [0.4, 0.22], [1, 0]] as const) light.addColorStop(k, css(lamp.glow, strong));
      g.fillStyle = light; g.fillRect(-150, -170, 320, 260);
      g.restore();
      // One flame on each tip.
      TIPS.forEach(([x, y], i) => { const tones = TONES[nth(CROWN, i)]; halo(g, x, y - 6, 26, tones[2], 0.9); tongues(g, [{ root: [x, y + 5], turn: -Math.PI / 2, long: 25, wide: 15, bend: -0.5, sway: i }], tones); });
    }, [135, 185, 140, 90]);
  }, 1.06); };
}

// ---------- Souls and clouds ----------

/** The spirit of a champion on its way home: a small skull of light in a swirl. Yours is round, and the enemy's has points. */
const soul = (tribe: Tribe): Paint => (g) => {
  const { core, hot, glow, deep } = TRIBE[tribe].lamp;
  halo(g, 0, 0, 30, glow, 0.9);
  const tones = [deep, glow, glow, hot, core] as const;
  tongues(g, Array.from({ length: tribe === 0 ? 5 : 7 }, (_, i): Tongue => { const a = (i / (tribe === 0 ? 5 : 7)) * TAU; return { root: [Math.cos(a) * 9, Math.sin(a) * 9], turn: a + (tribe === 0 ? 0.9 : 0), long: tribe === 0 ? 17 : 15, wide: 10, bend: tribe === 0 ? 1.4 : 0 }; }), tones);
  for (const [color, r] of [[deep, 14], [glow, 12.4], [hot, 9.4], [core, 5.6]] as const) { g.fillStyle = color; g.fill(oval(0, 0, r).path); }
};

const stormCloud: Paint = (outside) => { at(outside, [3, 22], 0, () => { onStage(outside, (g) => { const now = nowAt(0.3); cloud(g, now, false, 0.2, LAMPS.air); cloud(g, now, true, 0.3, LAMPS.air); }, [110, 110, 110, 40]); }, 0.82); };

export const SPIRIT_PICTURES: readonly Picture[] = [
  { name: 'soul0', width: 62, height: 62, paint: soul(0) },
  { name: 'soul1', width: 62, height: 62, paint: soul(1) },
  ...(['strike', 'rally', 'unbroken'] as const).map((mood): Picture => ({ name: `spirit-${mood}`, width: 350, height: 320, paint: spirit(mood) })),
  ...FOUR.flatMap((element) => Array.from({ length: BEAST_FRAMES }, (_, i): Picture => ({ name: `${element}-beast${i}`, width: 244, height: 190, paint: beast(element, i / BEAST_FRAMES) }))),
  { name: 'storm-cloud', width: 186, height: 104, paint: stormCloud },
];
