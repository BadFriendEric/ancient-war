// What a champion becomes. Simple on purpose: a clear outline and one clear colour each, with a walk and an attack that
// are easy to read. Champions get new drawings with Beast Cloaks 4, see docs/experiments/CHAMPION-FORMS.md.
import { clamp, lerp } from '../draw';
import { STRIKE } from '../poses';
import { blob, both, BONE, Brush, CLOTHS, cycle, DARK, disc, furry, type Glow, luck, type Point, poly, TAU, tube, WOOD, wave } from './brush';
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

const EARTH = CLOTHS.earth;
const FUR = { light: '#c08a58', main: '#98623c', mid: '#754830', dark: '#523226' };

/** A rider on a mammoth. Its back is a hill of fur, and its tusks are the first thing you see. */
export function drawMammothRider(g: G, act: Act, t: number): void {
  const brush = new Brush(g);
  const time = act === 'idle' ? t * 2 : t;
  const hit = act === 'attack' ? swing(t) : 0;
  const fore = Math.max(0, hit);
  const step = act === 'walk' ? t * TAU : null;
  const grown = act === 'arrive' ? Math.max(0.02, pop(t)) : 1;
  const falls = act === 'fall' ? t : 0;
  const breath = act === 'idle' ? wave(time) * 3 : 0;
  const bob = step === null ? 0 : Math.abs(Math.sin(step)) * 10;
  brush.halo(0, -170, 240, 0.26 * Math.min(1, grown) * (1 - falls), EARTH.halo);

  brush.faint(1 - clamp((falls - 0.6) / 0.4), () => {
    // It sinks to its side.
    brush.at([hit * 20, falls * falls * 30], falls * falls * 0.5, () => {
      const leg = (x: number, k: number, isBack: boolean) => {
        const a = step === null ? 0 : step + k;
        const foot: Point = [x + (step === null ? 0 : Math.cos(a) * 34), step === null ? 0 : -Math.max(0, -Math.sin(a)) * 26];
        brush.fill(tube([[x, -150 - bob], [(x + foot[0]) / 2, -74 - bob * 0.5], [foot[0], foot[1] - 18]], [66, 58, 56]), isBack ? FUR.dark : FUR.mid, { size: 0.9 });
        brush.fill(poly([[foot[0] - 32, foot[1] - 20], [foot[0] + 30, foot[1] - 20], [foot[0] + 36, foot[1] + 2], [foot[0] - 34, foot[1] + 2]]), FUR.dark, { size: 0.6 });
        for (const dx of [-8, 8, 24]) brush.light(disc(foot[0] + dx, foot[1] - 3, 7, 6), isBack ? '#b99a78' : BONE);
      };
      leg(-88, Math.PI * 0.5, true);
      leg(72, Math.PI * 1.5, true);

      brush.at([0, -bob + breath], -0.09 * hit, () => {
        // A short tail.
        brush.stroke([[-158, -214], [-186, -176 + wave(time) * 6], [-180, -138]], FUR.dark, 13);
        brush.fill(furry([[-162, -182], [-150, -250], [-92, -296], [-10, -300], [64, -276], [112, -222], [110, -144], [60, -104], [-60, -96], [-142, -118]], 20, [-0.1, 0.55], 3), FUR.main, { to: FUR.mid, axis: [0, -300, 0, -90], size: 1.3 });
      });
      leg(-116, Math.PI * 1.5, false);
      leg(44, Math.PI * 0.5, false);

      brush.at([0, -bob + breath], -0.09 * hit, () => {
        // A blanket in the colours of Earth, with a zigzag.
        brush.fill(poly([[-96, -302], [22, -304], [44, -168], [20, -150], [-4, -168], [-30, -148], [-56, -166], [-82, -150], [-112, -170]]), EARTH.main, {
          to: EARTH.dark, axis: [0, -300, 0, -150],
          inside: () => { for (const y of [-196, -222]) brush.stroke([[-120, y], [-90, y - 18], [-60, y], [-30, y - 18], [0, y], [30, y - 18], [60, y]], EARTH.light, 8, 0.95); },
        });
        rider(brush, time, hit);
        // Its head hangs low, and comes up in a blow.
        brush.at([116, -222], -0.34 * fore + 0.2 * Math.max(0, -hit) + wave(time, 1) * 0.02, () => {
          const trunk = (wave(time, 2) * 10) + fore * 40;
          brush.fill(tube([[34, 8], [66, 64], [58 + trunk * 0.5, 126 - fore * 30], [84 + trunk, 156 - fore * 70]], [50, 38, 27, 19]), FUR.mid, { size: 0.8 });
          for (const k of [0.35, 0.5, 0.65]) brush.stroke([[34 + 40 * k, 30 + 96 * k], [72 + 8 * k, 24 + 92 * k]], FUR.dark, 4, 0.6);
          brush.horn([[12, 44], [62, 104], [128, 96], [150, 42]], [24, 23, 17, 3], { rings: 2, color: '#e9d6b4' });
          brush.fill(furry([[-42, 8], [-38, -50], [0, -88], [44, -72], [66, -20], [52, 34], [8, 46], [-30, 38]], 15, [0, 0.4], 3), FUR.light, { to: FUR.main, axis: [0, -90, 0, 40], size: 1 });
          brush.fill(blob([[-58, -42], [-26, -48], [-10, -12], [-22, 36], [-50, 30], [-68, -6]]), FUR.main, { to: FUR.mid, axis: [0, -40, 0, 30], size: 0.7 });
          brush.horn([[0, 50], [48, 122], [124, 122], [158, 66]], [28, 27, 20, 3], { rings: 3 });
          brush.eyes([[34, -18, 10]], 15, 1.1, EARTH.glow, EARTH.halo);
          brush.stroke([[-10, -66], [18, -52], [44, -62]], EARTH.main, 11);
          brush.light(disc(18, -54, 9), EARTH.glow[1]);
        });
      });
    }, [lerp(1.25, 1, Math.min(1, grown)), grown]);
  });

  const blow = act === 'attack' ? clamp((t - STRIKE) / 0.34) : 0;
  if ((blow > 0 && blow < 1) || act === 'arrive' || act === 'fall') {
    const k = act === 'attack' ? blow : t;
    for (let i = 0; i < 12; i++) {
      const side = (i / 11) * 2 - 1;
      const r = (10 + luck(i) * 12) * (1 - k);
      const from = act === 'attack' ? 190 : 0;
      if (r > 0.5) brush.light(disc(from + side * (50 + 140 * k) * (act === 'attack' ? 0.6 : 1), -6 - Math.sin(k * Math.PI) * (40 + 110 * luck(i + 3)), r), i % 3 ? '#cda874' : EARTH.main);
    }
  }
}

/** The champion on the back of its mammoth: antlers, a skull and a long lance. */
function rider(brush: Brush, time: number, hit: number): void {
  const fore = Math.max(0, hit);
  const sway = wave(time, 1) * 4;
  brush.at([-36, -292], 0.12 * hit, () => {
    brush.fill(poly([[-30, -78], [-62 - sway, 6], [-34, -4], [-14, 22], [8, 0], [34, 12], [30, -74]]), EARTH.mid, { to: EARTH.dark, axis: [0, -80, 0, 20], size: 0.8 });
    brush.fill(furry([[-38, -62], [-30, -86], [4, -94], [34, -82], [38, -58], [0, -46]], 11, [0, 0.5], 3), FUR.light, { size: 0.6 });
    both((side) => {
      const at = (x: number, y: number): Point => [side * x + 6, y];
      brush.fill(tube([at(12, -142), at(38, -166), at(42, -196)], [11, 9, 3]), BONE, { size: 0.4 });
      brush.fill(tube([at(34, -162), at(58, -170)], [8, 3]), BONE, { size: 0.3 });
    });
    brush.fill(blob([[-20, -98], [-22, -130], [4, -150], [32, -138], [54, -110], [48, -94], [20, -88]]), BONE, { to: '#d9b483', axis: [0, -150, 0, -88], size: 0.7 });
    brush.eyes([[18, -120, 12]], 12, 1, EARTH.glow, EARTH.halo);
    brush.at([lerp(28, 62, fore) - Math.max(0, -hit) * 34, -48], -0.1 + 0.16 * fore - 0.1 * Math.max(0, -hit), () => { drawGreatLance(brush, time, fore); });
    brush.fill(tube([[-4, -66], [16, -40], [lerp(28, 62, fore) - Math.max(0, -hit) * 34, -48]], [22, 20, 17]), EARTH.main, { size: 0.5 });
  });
}

/** Along the x axis, held at 0. */
export function drawGreatLance(brush: Brush, time: number, power = 0): void {
  brush.fill(tube([[-96, 0], [0, 0], [112, 0]], [10, 13, 11]), WOOD, { size: 0.5 });
  for (const x of [-70, -56, 40, 54]) brush.fill(tube([[x, -8], [x + 2, 8]], [7, 7]), EARTH.light, { size: 0.3 });
  const flutter = wave(time) * 8;
  brush.fill(poly([[62, 4], [96, 4], [84 - flutter, 52], [72, 38], [56 - flutter, 50]]), EARTH.main, { to: EARTH.dark, axis: [0, 0, 0, 50], size: 0.5 });
  brush.halo(150, 0, 62 + 24 * power, 0.45 + 0.3 * power, EARTH.halo);
  // A tusk as its point.
  brush.fill(poly([[96, -22], [126, -15], [206, 0], [126, 15], [96, 22], [108, 0]]), BONE, { to: '#d9b483', axis: [0, -20, 0, 22], size: 0.6 });
  brush.crack([[112, -4], [138, 4], [164, -2]], 6, EARTH.glow);
}

const SPARK: Glow = ['#ffffff', '#e2dcff', '#9a7bff'];
const SPARK_HALO = '#a98cff';
/** Feathers like a dark sky, with light at their tips. */
const STORM = { light: '#c9f2ea', main: '#6f86c4', mid: '#46549a', dark: '#2f3672' };

/** A flash from one point to another, in so many bends. */
function flash(brush: Brush, [ax, ay]: Point, [bx, by]: Point, width: number, seed: number): void {
  const points = Array.from({ length: 6 }, (_, i): Point => {
    const k = i / 5;
    const off = i === 0 || i === 5 ? 0 : (luck(seed + i) - 0.5) * width * 5;
    return [ax + (bx - ax) * k + off * 0.5, ay + (by - ay) * k + off];
  });
  brush.stroke(points, SPARK[2], width * 2, 0.35);
  brush.stroke(points, SPARK[2], width);
  brush.stroke(points, SPARK[0], width * 0.45);
}

/** A huge bird of storm, always in the air. 0,0 is the ground below it. */
export function drawThunderbird(g: G, act: Act, t: number): void {
  const brush = new Brush(g);
  const time = act === 'idle' ? t * 2 : t;
  const hit = act === 'attack' ? swing(t) : 0;
  const fore = Math.max(0, hit);
  const grown = act === 'arrive' ? Math.max(0.02, pop(t)) : 1;
  const falls = act === 'fall' ? t : 0;
  // Up and down once a second. A blow holds them high, and throws them down.
  const beat = act === 'attack' ? lerp(Math.sin(time * TAU), hit < 0 ? 1 : -1, Math.abs(hit)) : Math.sin(time * TAU);
  const high = -236 - beat * -9 + falls * falls * 200;
  const seed = Math.floor(time * 6);
  brush.halo(0, high, 230, 0.34 * Math.min(1, grown) * (1 - falls), SPARK_HALO);

  brush.faint(1 - clamp((falls - 0.65) / 0.35), () => {
    brush.at([hit * 16, high], 0.16 * hit + falls * 0.9 + (act === 'walk' ? 0.12 : 0), () => {
      const wing = (side: -1 | 1) => {
        const isFar = side < 0;
        const lift = beat * 92;
        const root: Point = [isFar ? 20 : -14, -18];
        const bend: Point = [root[0] + (isFar ? 74 : -84), root[1] - 44 - lift * 0.7];
        const tip: Point = [root[0] + (isFar ? 150 : -186), root[1] - 20 - lift * 1.5];
        // Feathers hang from the arm of the wing, the longest at its end.
        for (let i = 7; i >= 0; i--) {
          const k = i / 7;
          const from = k < 0.5 ? between2(root, bend, k * 2) : between2(bend, tip, k * 2 - 1);
          const long = 66 + 58 * k;
          const lean = (isFar ? 0.5 : -0.62) * k - (isFar ? 0.1 : -0.1);
          const end: Point = [from[0] + Math.sin(lean) * long - 8, from[1] + Math.cos(lean) * long * (0.9 - beat * 0.18)];
          brush.fill(tube([from, between2(from, end, 0.55), end], [27, 31, 6]), isFar ? STORM.dark : i % 2 ? STORM.mid : STORM.main, { to: isFar ? STORM.mid : STORM.light, axis: [...from, ...end], size: 0.55 });
          brush.light(disc(...end, 6), SPARK[1]);
        }
        brush.fill(tube([root, bend, tip], [46, 36, 12]), isFar ? STORM.dark : STORM.mid, { size: 0.8 });
        brush.stroke([root, bend, tip], SPARK[1], 6, 0.8);
      };
      wing(-1);
      // A fan as its tail.
      for (const [turn, color] of [[-0.3, STORM.dark], [0.24, STORM.dark], [-0.03, STORM.mid]] as const) brush.at([-52, 14], turn, () => { brush.fill(poly([[0, -15], [-70, -24], [-138, 0], [-70, 24], [0, 15]]), color, { to: STORM.light, axis: [0, 0, -138, 0], size: 0.7 }); });
      // Talons, which reach forward in a blow.
      for (const dx of [-6, 22]) {
        const foot: Point = [dx + 10 + fore * 50, 76 + fore * 10];
        brush.stroke([[dx, 36], foot], BONE, 11);
        for (const a of [-12, 2, 16]) brush.fang(foot[0] + a, foot[1] - 2, 6, 22, -0.5);
      }
      brush.fill(blob([[-72, 4], [-44, -38], [12, -50], [60, -40], [72, 0], [44, 42], [-14, 48], [-58, 30]]), STORM.main, {
        to: STORM.dark, axis: [0, -50, 0, 48],
        inside: () => { for (const [x, y] of [[-26, 8], [2, 16], [30, 10], [-10, 32], [20, 34]] as const) brush.stroke([[x - 11, y - 6], [x, y + 4], [x + 11, y - 6]], STORM.light, 5, 0.7); },
      });
      brush.crack([[6, -26], [22, -8], [12, 8], [32, 26]], 9, SPARK);
      wing(1);
      // The skull of a great hawk, with a crest.
      brush.at([74, -44], 0.1 + 0.16 * fore, () => {
        for (const [x, y, turn] of [[-22, -34, -0.9], [-8, -42, -0.5], [-32, -18, -1.25]] as const) brush.at([x, y], turn, () => { brush.fill(poly([[-9, 6], [0, -62], [9, 6]]), STORM.light, { to: STORM.main, axis: [0, -60, 0, 6], size: 0.5 }); });
        brush.fill(blob([[-38, 8], [-36, -30], [-4, -48], [32, -38], [46, -12], [32, 14], [-8, 24]]), BONE, { to: '#d9b483', axis: [0, -48, 0, 24], size: 0.8 });
        brush.fill(poly([[26, -34], [74, -22], [92, 8], [86, 34], [70, 12], [34, 12]]), '#f2b84a', { to: '#c9812f', axis: [0, -34, 0, 30], size: 0.7 });
        brush.light(blob([[-4, -22], [14, -32], [30, -20], [20, -4], [2, -4]]), DARK);
        brush.eyes([[13, -17, 12]], 15, 1.15, SPARK, SPARK_HALO);
      });
      if (act !== 'fall') {
        flash(brush, [-100, -40 - beat * 60], [-40, -14], 6, seed);
        flash(brush, [96, -50 - beat * 50], [46, -22], 5, seed + 20);
      }
    }, [lerp(1.25, 1, Math.min(1, grown)), grown]);
  });

  if (act === 'attack' && t > STRIKE - 0.06 && t < STRIKE + 0.26) {
    const k = (t - STRIKE + 0.06) / 0.32;
    brush.faint(1 - k * 0.8, () => {
      flash(brush, [70, -200], [232, -70], 15 * (1 - k * 0.5), Math.floor(t * 20));
      brush.halo(232, -70, 80, 0.7, SPARK_HALO);
    });
  }
  if (act === 'arrive' || act === 'fall') {
    for (let i = 0; i < 12; i++) {
      const side = (i / 11) * 2 - 1;
      const r = (7 + luck(i) * 9) * (1 - t);
      if (r > 0.5) brush.light(disc(side * (50 + 160 * t), high + (luck(i + 4) - 0.5) * 190, r, r * 1.7), i % 2 ? SPARK[1] : STORM.mid);
    }
  }
}

const between2 = ([ax, ay]: Point, [bx, by]: Point, k: number): Point => [lerp(ax, bx, k), lerp(ay, by, k)];

/** A spear of lightning along the x axis, held at 0. */
export function drawLightningSpear(brush: Brush, time: number, power = 0): void {
  const seed = Math.floor(time * 6);
  brush.halo(40, 0, 110 + 30 * power, 0.5 + 0.25 * power, SPARK_HALO);
  flash(brush, [-96, 0], [124, 0], 13 + 4 * power, seed);
  brush.fill(tube([[-16, 0], [16, 0]], [17, 17]), STORM.dark, { size: 0.5 });
  brush.light(poly([[112, -19], [188, 0], [112, 19], [128, 0]]), SPARK[2]);
  brush.light(poly([[118, -11], [174, 0], [118, 11], [130, 0]]), SPARK[0]);
}

/** How far one round of each walk goes, in the units of the drawing. */
export const FORM_STRIDES = { tideShaman: 190, magmaGolem: 168, mammothRider: 150, thunderbird: 260 } as const;
