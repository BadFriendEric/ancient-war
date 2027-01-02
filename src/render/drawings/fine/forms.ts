// What a champion becomes. Simple on purpose: a clear outline and one clear colour each, with a walk and an attack that
// are easy to read. Champions get new drawings with Beast Cloaks 4, see docs/experiments/CHAMPION-FORMS.md.
import { clamp, lerp } from '../draw';
import { STRIKE } from '../poses';
import { blob, both, BONE, Brush, CLOTHS, cycle, DARK, disc, luck, type Point, poly, TAU, tube, WOOD, wave } from './brush';
import { type Act, pop, swing } from './summons';

type G = CanvasRenderingContext2D;

const SEA = CLOTHS.water;
const FOAM = '#f1fcff';
const ROCK = { light: '#7b6672', main: '#564650', mid: '#43353f', dark: '#2f242d' };
const LAVA = CLOTHS.fire.glow;
const HOT = '#ff9a2a';

/** A shaman of the sea under a hood with the fins of a ray, who always stands on a small wave. */
export function drawTideShaman(g: G, act: Act, t: number): void {
  const brush = new Brush(g);
  const time = act === 'idle' ? t * 2 : t;
  const hit = act === 'attack' ? swing(t) : 0;
  const fore = Math.max(0, hit);
  const grown = act === 'arrive' ? Math.max(0.02, pop(t)) : act === 'fall' ? 1 - t * 0.94 : 1;
  const wide = act === 'fall' ? 1 + t * 0.8 : lerp(1.3, 1, Math.min(1, grown));
  const sway = wave(time) * 6;
  const rides = act === 'walk';
  const bob = rides ? Math.sin(t * TAU) * 9 : Math.sin(time * Math.PI) * 4;
  brush.halo(0, -170 * grown, 220, 0.34 * Math.min(1, grown), SEA.halo);

  // The wave it stands on. While it moves, the wave curls up in front of it.
  const curl = rides ? 1 : 0.35;
  const swell = act === 'fall' ? 1 - t * 0.5 : Math.min(1, grown * 1.6);
  brush.at([0, 0], 0, () => {
    brush.light(disc(0, 2, 128, 24), SEA.dark);
    brush.fill(blob([[-140, 6], [-118, -18 + sway * 0.4], [-60, -36], [20, -40], [92, -52 - 34 * curl], [136, -70 - 40 * curl], [150, -48 - 30 * curl], [124, -44 - 14 * curl], [122, -14], [142, 8], [0, 18]], 7), SEA.main, { to: SEA.mid, axis: [0, -90, 0, 12], size: 0.8 });
    for (const [x, y, r] of [[136, -66 - 38 * curl, 15], [112, -66 - 34 * curl, 12], [148, -46 - 30 * curl, 10], [-126, -4, 12], [-92, -18, 9]] as const) brush.light(disc(x, y + Math.sin(time * TAU + x) * 3, r), FOAM);
    brush.stroke([[-96, -2], [-40, -14], [20, -12], [74, -22]], SEA.light, 7, 0.9);
  }, [1, swell]);

  brush.faint(act === 'fall' ? 1 - clamp((t - 0.6) / 0.4) : 1, () => {
    brush.at([hit * 12, -24 * swell + bob], 0.1 * hit + (rides ? 0.13 : 0), () => {
      // The far arm calls the water.
      const palm: Point = [lerp(-66, lerp(-96, 104, fore), Math.abs(hit)), lerp(-118 + sway, lerp(-250, -176, fore), Math.abs(hit))];
      brush.fill(tube([[-30, -200], [(palm[0] - 52) / 2, (palm[1] - 190) / 2], palm], [34, 32, 24]), SEA.dark, { size: 0.6 });
      brush.light(disc(...palm, 15), SEA.glow[1]);

      // A robe that ends in waves.
      brush.fill(poly([[-40, -226], [-66, -150], [-98 - sway, -26], [-72, -44], [-52 - sway, 4], [-24, -34], [2, 10 + sway * 0.5], [26, -34], [52 + sway, 4], [66, -44], [92 + sway * 0.6, -22], [62, -146], [42, -226]]), SEA.main, {
        to: SEA.dark, axis: [0, -226, 0, 0],
        inside: () => {
          brush.light(poly([[-8, -230], [-30, -60], [-4, 20], [22, -60], [22, -230]]), SEA.light);
          for (const y of [-118, -86, -54]) brush.stroke([[-96, y + 8], [-50, y - 8], [-4, y + 8], [42, y - 8], [96, y + 8]], FOAM, 6, 0.55);
        },
      });
      // Shells on its chest.
      for (const [x, y] of [[-30, -204], [-10, -192], [12, -191], [34, -203]] as const) brush.fill(disc(x, y, 12, 11), BONE, { size: 0.4 });

      // A hood with two wide fins and one that stands up.
      const flap = wave(time, 1) * 7 + (rides ? 8 : 0);
      both((side) => {
        const at = (x: number, y: number): Point => [side * x + 6, y];
        brush.fill(poly([at(34, -284), at(98, -316 - flap), at(126, -300 - flap * 1.4), at(92, -262), at(36, -232)]), side < 0 ? SEA.mid : SEA.main, { to: SEA.light, axis: [...at(40, -260), ...at(120, -300)], size: 0.6 });
      });
      brush.fill(poly([[-34, -302], [-30, -372], [-58 - flap * 0.5, -408], [10, -386], [38, -304]]), SEA.light, { to: SEA.main, axis: [0, -400, 0, -300], size: 0.6 });
      brush.fill(blob([[-50, -218], [-58, -272], [-26, -322], [32, -320], [64, -268], [54, -216], [4, -200]]), SEA.mid, { to: SEA.main, axis: [0, -320, 0, -200] });
      brush.light(blob([[-26, -228], [-28, -268], [8, -294], [48, -268], [46, -230], [12, -214]]), '#0f2450');
      brush.eyes([[2, -252, 12], [33, -252, -11]], 15, 1.05, SEA.glow, SEA.halo);

      // The Tide Staff: a wave of its own around a pearl.
      const hand: Point = [lerp(64, lerp(28, 104, fore), Math.abs(hit)), lerp(-140, lerp(-172, -150, fore), Math.abs(hit))];
      const turn = lerp(0.06, lerp(-0.42, 0.62, fore), Math.abs(hit)) + (rides ? 0.08 : 0);
      brush.at(hand, turn, () => { drawTideStaff(brush, time, fore); });
      brush.fill(tube([[34, -196], [(hand[0] + 62) / 2, (hand[1] - 158) / 2], hand], [34, 32, 26]), SEA.mid, { size: 0.6 });
      brush.fill(disc(...hand, 15), SEA.dark, { size: 0.5 });
    }, [wide, grown]);
  });

  // Water that flies where it strikes.
  if (act === 'attack' && t > 0.38 && t < 0.84) {
    const k = (t - 0.38) / 0.46;
    for (let i = 0; i < 6; i++) {
      const r = (16 - i * 1.6) * (1 - k * 0.6);
      brush.faint(1 - k, () => { brush.light(disc(176 + k * (120 + i * 14), -214 + (i - 2.5) * 17 + k * 40, r * 1.5, r), i % 2 ? SEA.light : FOAM); });
    }
  }
  if (act === 'arrive' || act === 'fall') splash(brush, act === 'arrive' ? t : t * 0.8);
}

/** Drops that fly up in a ring. */
function splash(brush: Brush, t: number): void {
  for (let i = 0; i < 14; i++) {
    const side = (i / 13) * 2 - 1;
    const r = (10 + luck(i) * 9) * (1 - t);
    if (r > 0.5) brush.light(disc(side * (50 + 130 * t), -10 - Math.sin(t * Math.PI) * (110 + 170 * luck(i + 5)), r, r * 1.3), i % 2 ? SEA.light : FOAM);
  }
}

/** Around the hand that holds it, upright. */
export function drawTideStaff(brush: Brush, time: number, power = 0): void {
  brush.fill(tube([[0, 132], [0, 0], [0, -150]], [10, 11, 10]), WOOD, { size: 0.5 });
  for (const y of [-112, -98, 30]) brush.fill(tube([[-8, y], [8, y - 2]], [7, 7]), SEA.light, { size: 0.3 });
  brush.halo(2, -196, 70 + 30 * power, 0.55 + 0.25 * power, SEA.halo);
  brush.fill(poly([[-8, -142], [-44, -168], [-52, -214], [-26, -252], [18, -262], [50, -240], [56, -208], [40, -222], [14, -228], [-10, -212], [-16, -184], [10, -146]]), SEA.main, { to: SEA.light, axis: [0, -150, 0, -260], size: 0.6 });
  for (const [x, y, r] of [[54, -212, 8], [44, -230, 9], [24, -250, 7]] as const) brush.light(disc(x, y, r), FOAM);
  const r = 19 + Math.sin(time * TAU) * 1.6 + power * 5;
  brush.light(disc(14, -192, r), SEA.glow[2]);
  brush.light(disc(14, -192, r * 0.72), SEA.glow[1]);
  brush.light(disc(9, -198, r * 0.3), '#ffffff');
}

/** A hill of dark rock with fire in every crack. Its fists are larger than its head. */
export function drawMagmaGolem(g: G, act: Act, t: number): void {
  const brush = new Brush(g);
  const time = act === 'idle' ? t * 2 : t;
  const hit = act === 'attack' ? swing(t) : 0;
  const step = act === 'walk' ? t * TAU : null;
  const grown = act === 'arrive' ? Math.max(0.02, pop(t)) : 1;
  const apart = act === 'fall' ? t * t : 0;
  const breath = act === 'idle' ? wave(time) * 4 : 0;
  const bob = step === null ? 0 : Math.abs(Math.sin(step)) * 13;
  const beat = 0.5 + 0.5 * Math.sin(time * TAU);
  brush.halo(0, -150, 230, (0.3 + 0.08 * beat) * Math.min(1, grown) * (1 - apart), HOT);
  /** Falls to both sides with its parts, each at its own pace. */
  const loose = (i: number): Point => [(luck(i) - 0.5) * 150 * apart, apart * 70 * luck(i + 4) - Math.sin(apart * Math.PI) * 60 * luck(i + 9)];
  const part = (i: number, paint: () => void) => { brush.at(loose(i), (luck(i) - 0.5) * 1.1 * apart, paint); };
  const stone = (points: readonly Point[], color: string, to: string) => { brush.fill(poly(points), color, { to, axis: [0, -340, 0, 0], size: 1 }); };

  brush.faint(1 - clamp((apart - 0.66) / 0.34), () => {
    brush.at([0, 0], 0, () => {
      const leg = (k: number, isBack: boolean) => {
        const a = step === null ? 0 : step + k;
        const x = (isBack ? -50 : 46) + (step === null ? 0 : Math.cos(a) * 42);
        const y = step === null ? 0 : -Math.max(0, -Math.sin(a)) * 30;
        const color = isBack ? ROCK.dark : ROCK.mid;
        part(isBack ? 1 : 2, () => {
          stone([[x - 38, -122 - bob], [x + 34, -126 - bob], [x + 42, y - 32], [x + 58, y - 8], [x + 54, y + 2], [x - 46, y + 2], [x - 50, y - 26]], color, ROCK.dark);
          brush.crack([[x - 16, y - 88], [x + 4, y - 60], [x - 8, y - 34]], 7, LAVA);
        });
      };
      const arm = (side: -1 | 1, isBack: boolean) => {
        const from: Point = [side * 84 + 4, -254 - bob + breath];
        const swung = step === null ? 0 : Math.cos(step + (isBack ? 0 : Math.PI)) * 46;
        const rest: Point = [side * 128 + swung + 4, -78 - bob * 0.5 + breath];
        const high: Point = [side * 60 - 24, -396];
        const low: Point = [150 + side * 36, -38];
        const to = hit < 0 ? high : low;
        const k = Math.abs(hit);
        const hand: Point = [lerp(rest[0], to[0], k), lerp(rest[1], to[1], k)];
        const elbow: Point = [(from[0] + hand[0]) / 2 + side * 26, (from[1] + hand[1]) / 2 - 6];
        part(isBack ? 3 : 4, () => {
          brush.stroke([from, elbow, hand], LAVA[2], 44);
          brush.stroke([from, elbow, hand], LAVA[1], 24);
          brush.at([(from[0] + elbow[0]) / 2, (from[1] + elbow[1]) / 2], Math.atan2(elbow[1] - from[1], elbow[0] - from[0]), () => { stone([[-46, -32], [30, -36], [44, 2], [26, 34], [-42, 32]], isBack ? ROCK.dark : ROCK.main, ROCK.mid); });
          brush.at(hand, Math.atan2(hand[1] - elbow[1], hand[0] - elbow[0]), () => {
            brush.halo(6, 0, 78, 0.4 + 0.3 * Math.max(0, hit), HOT);
            stone([[-54, -28], [-28, -50], [30, -50], [56, -18], [54, 24], [24, 50], [-32, 48], [-56, 22]], isBack ? ROCK.mid : ROCK.light, ROCK.mid);
            brush.crack([[-36, -18], [-6, -4], [10, -24], [40, -8]], 9, LAVA);
            brush.crack([[-12, 30], [6, 12], [32, 20]], 7, LAVA);
          });
        });
      };
      arm(-1, true);
      leg(Math.PI, true);
      leg(0, false);
      part(5, () => {
        brush.at([hit * 14, -bob + breath], hit * 0.12 + (step === null ? 0 : 0.05), () => {
          // Fire on its back.
          brush.fire(-62, -296, 62, 112, time, step === null ? -6 : -34, { light: 0.25 });
          brush.fire(28, -312, 48, 84, time + 0.4, step === null ? 4 : -26, { light: 0, sparks: 1 });
          stone([[-112, -204], [-122, -268], [-76, -320], [-8, -334], [72, -322], [118, -272], [112, -204], [70, -112], [-66, -110]], ROCK.main, ROCK.mid);
          brush.crack([[-70, -286], [-34, -252], [-44, -214], [-8, -182], [-18, -128]], 12, LAVA);
          brush.crack([[84, -262], [48, -226], [56, -186], [22, -152]], 10, LAVA);
          brush.crack([[-96, -222], [-66, -208]], 7, LAVA);
          // Where its heart is.
          brush.halo(6, -208, 62, 0.6 + 0.3 * beat, HOT);
          brush.light(blob([[-24, -208], [4, -236], [34, -206], [4, -176]], 7), LAVA[2]);
          brush.light(blob([[-13, -208], [5, -225], [23, -206], [5, -188]], 7), LAVA[0]);
          // A small head, low between its shoulders.
          stone([[16, -302], [22, -352], [58, -376], [108, -366], [124, -326], [106, -288], [48, -280]], ROCK.light, ROCK.main);
          brush.light(poly([[58, -302], [112, -308], [102, -288 + Math.max(0, hit) * 12], [66, -286 + Math.max(0, hit) * 12]]), act === 'attack' ? LAVA[1] : DARK);
          brush.eyes([[66, -330, 14], [102, -331, -12]], 15, 1.1, LAVA, HOT);
        });
      });
      arm(1, false);
    }, [lerp(1.25, 1, Math.min(1, grown)), grown]);
  });

  const blow = act === 'attack' ? clamp((t - STRIKE) / 0.34) : 0;
  if (blow > 0 && blow < 1) {
    brush.faint(1 - blow, () => { brush.light(disc(156, 2, 70 + 70 * blow, 16 + 12 * blow), LAVA[1]); });
    for (let i = 0; i < 7; i++) {
      const side = (i / 6) * 2 - 1;
      brush.light(disc(156 + side * (40 + 90 * blow), -12 - Math.sin(blow * Math.PI) * (50 + 80 * luck(i)), 10 * (1 - blow)), i % 2 ? LAVA[1] : ROCK.main);
    }
  }
  if (act === 'arrive') {
    for (let i = 0; i < 14; i++) {
      const side = (i / 13) * 2 - 1;
      const r = (9 + luck(i) * 12) * (1 - t);
      if (r > 0.5) brush.light(disc(side * (60 + 150 * t), -6 - Math.sin(t * Math.PI) * (120 + 190 * luck(i + 3)), r), i % 3 ? LAVA[1] : ROCK.dark);
    }
  } else if (act !== 'fall') {
    // Sparks that rise from it all the time.
    for (let i = 0; i < 4; i++) {
      const up = cycle(time, i / 4);
      brush.faint(1 - up, () => { brush.light(disc((luck(i) - 0.5) * 220, -180 - up * 190, 6 * (1 - up * 0.6)), LAVA[1]); });
    }
  }
}

/** How far one round of each walk goes, in the units of the drawing. */
export const FORM_STRIDES = { tideShaman: 190, magmaGolem: 168 } as const;
