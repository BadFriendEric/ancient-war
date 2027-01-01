import { powerId } from '../../../sim';
import { clamp, lerp, type Point } from '../../drawings/draw';
import { SHAKE } from '../../screenShake';
import type { CinematicMoment } from '../AscensionCinematic';
import {
  blend,
  CHOSEN,
  COILED,
  CROSSED,
  hipsAbove,
  type Pose,
  RAISED,
  THROWN,
  WAIT,
} from './champion';

// The first clash, "They meet", as plain numbers. The world is one place, in game pixels, and the
// camera moves. During the choice it stands still, so that everything is above the choices.

/** Seconds the scene is written for. If the rules change a phase, it plays faster or slower. */
export const LENGTHS = { clash: 3, choosing: 10, reveal: 1.5 } as const;
/** Where the movement of their cloaks is when they lock, so that it goes on without a jump. */
const LOCKED = 2.82;
export const WIDTH = 1280;
export const MIDDLE = 640;
export const GROUND = 400;
/** Size of the champions. */
export const SCALE = 1.12;
/** How far each is from the middle: when they arrive, are locked, and let go. */
export const APART = { start: 414, locked: 170, thrown: 300, calm: 270 } as const;
/** How high their weapons meet when they stand on the ground. */
export const MEET = 146;

/** Seconds into the clash. */
export const AT = { gazeEnds: 0.95, leap: 1.3, blow: 1.9, fall: 2.12, crash: 2.36 } as const;

export const part = (t: number, from: number, to: number): number =>
  clamp((t - from) / (to - from));
/** Slow, fast, slow. */
export const soft = (k: number): number => k * k * (3 - 2 * k);
/** Fast, then slow. */
export const ease = (k: number): number => 1 - (1 - clamp(k)) ** 3;
export const mirror = (player: 0 | 1, x: number): number => (player === 0 ? x : WIDTH - x);

export interface Stage {
  cut: 'gaze' | 'calm' | 'leap' | 'crash' | 'choosing' | 'reveal';
  /** Seconds since the phase began. */
  t: number;
  calm: boolean;
  /** Where the camera looks, always at the middle of the world. */
  camera: { zoom: number; y: number; shake: Point };
  /** How far the camera is up, which the moon and the hills follow. */
  rise: number;
  /** The cracks in the moon and in the ground, from 0 to 1, and how much they glow. */
  broken: number;
  crater: number;
  heat: number;
  /** Blue light on your side, and red light on the other. */
  sides: number;
  embers: number;
  /** How black the picture is, from 0 to 1. */
  dusk: number;
  /** How much of the scene covers the battle. */
  shown: number;
  champions: {
    /** Yours. The enemy is its mirror image, except for `push`. */
    x: number;
    /** How high the hips of each are. */
    y: Point;
    /** Both together, to the right. */
    push: number;
    /** Seconds, for hair, cloth and fire. */
    time: number;
    wind: number;
    poses: readonly [Pose, Pose];
  };
}

/** Height of a champion's hips when its feet are on the ground. */
export const standing = (pose: Pose): number => GROUND + 2 - hipsAbove(pose) * SCALE;

// ---------- The leap ----------

/** How far along the leap they are: up fast, a moment of hanging in the air, then the blow. */
export function leapt(t: number): number {
  if (t < AT.leap) return 0;
  if (t < 1.62) return 0.84 * (1 - (1 - part(t, AT.leap, 1.62)) ** 1.7);
  if (t < 1.8) return lerp(0.84, 0.92, part(t, 1.62, 1.8));
  return lerp(0.92, 1, part(t, 1.8, AT.blow) ** 2);
}

/** Where your champion is, at a share of its leap. */
export function leapPoint(k: number): Point {
  return [
    lerp(MIDDLE - APART.start, MIDDLE - APART.locked, k ** 1.15),
    GROUND - hipsAbove(RAISED) * SCALE - 262 * (1 - (1 - k) ** 2),
  ];
}
const HIGHEST = leapPoint(1)[1];
/** How high their weapons meet in the air. */
export const BLOW_Y = HIGHEST - standing(CROSSED) + MEET;

// ---------- The scenes ----------

const STILL: Omit<Stage, 't' | 'calm' | 'champions'> = {
  cut: 'choosing',
  camera: { zoom: 1, y: 360, shake: [0, 0] },
  rise: 0,
  broken: 0,
  crater: 0,
  heat: 0,
  sides: 0,
  embers: 0.8,
  dusk: 0,
  shown: 1,
};

/** Only their eyes, in two strips. */
function gaze(t: number): Stage {
  const pose: Pose = {
    ...WAIT,
    lean: 0.03,
    lid: soft(part(t, 0.44, 0.52)),
    flare: part(t, 0.48, 0.66),
    power: 0.75 * soft(part(t, 0.52, 0.72)),
  };
  return {
    ...STILL,
    cut: 'gaze',
    t,
    calm: false,
    dusk: part(t, 0.9, AT.gazeEnds),
    champions: { x: 0, y: [0, 0], push: 0, time: t, wind: 0, poses: [pose, pose] },
  };
}

/** They awaken, leap and strike. */
function leap(t: number): Stage {
  const k = leapt(t);
  const strike = part(t, 1.8, AT.blow) ** 2;
  const lifted = Math.min(1, k / 0.84);
  const power = k > 0 ? 1 : soft(part(t, 1.06, 1.24));
  const coil = soft(part(t, 1.04, 1.26));
  const moving =
    k === 0
      ? blend(WAIT, COILED, coil)
      : blend(blend(COILED, RAISED, Math.min(1, k * 2.4)), CROSSED, strike);
  const pose = { ...moving, power };
  const [x, y] = leapPoint(k);
  // From the ground into the air within a moment, without a jump in between.
  const height = lerp(standing(pose), y, Math.min(1, k * 6));
  return {
    ...STILL,
    cut: 'leap',
    t,
    calm: false,
    camera: {
      zoom: lerp(lerp(1, 1.08, part(t, AT.gazeEnds, AT.leap)), lerp(1.22, 1.42, strike), lifted),
      // Up with them.
      y: lerp(228, lerp(-32, -10, strike), lifted),
      shake: [0, 0],
    },
    rise: 230 * lifted,
    dusk: 1 - part(t, AT.gazeEnds, 1.04),
    champions: {
      x,
      y: [height, height],
      push: 0,
      time: t,
      wind: 0.15 + power * 0.2 + lifted * 0.6,
      poses: [pose, pose],
    },
  };
}

function shaking(t: number, from: number, seconds: number, size: number): Point {
  const left = t < from ? 0 : 1 - part(t, from, from + seconds);
  const now = SHAKE * size * left * left;
  return [Math.sin(t * 83) * now, Math.sin(t * 71 + 1) * now];
}

/** The blow, the fall, the crash into the ground, and back up into the lock. */
function crash(t: number): Stage {
  const falling = part(t, AT.fall, AT.crash) ** 2;
  const landed = t >= AT.crash;
  const back = soft(part(t, AT.crash, 2.92));
  const settle = part(t, AT.crash, 2.9);
  const dip = landed ? Math.sin(Math.min(1, settle * 1.6) * Math.PI) * (1 - settle) : 0;
  const air: Pose = { ...CROSSED, feet: [-62, 26], lift: [26, 46], roar: 1, flare: 1 };
  const down: Pose = { ...CROSSED, crouch: 0.8 - dip * 0.3, roar: lerp(1, 0.32, settle) };
  const calmed: Pose = { ...down, flare: lerp(1, 0.55, settle) };
  const pose = blend(air, calmed, landed ? 1 : falling * 0.6);
  const height = landed ? standing(pose) : lerp(HIGHEST, standing(CROSSED), falling);
  const [ax, ay] = shaking(t, AT.blow, 0.3, 15);
  const [bx, by] = shaking(t, AT.crash, 0.4, 17);
  return {
    ...STILL,
    cut: 'crash',
    t,
    calm: false,
    camera: {
      zoom: landed
        ? lerp(1.3, 1, back)
        : lerp(1.42 + 0.1 * (1 - part(t, AT.blow, 2.1)), 1.3, falling),
      y: landed ? lerp(250, 360, back) : lerp(-10, 250, falling),
      shake: [ax + bx, ay + by],
    },
    rise: landed ? 0 : lerp(230, 0, falling),
    broken: part(t, 1.92, 2.25),
    crater: part(t, AT.crash, 2.6),
    heat: 1 - back,
    sides: 0.2 * back,
    embers: 0.8 * back,
    champions: {
      x: MIDDLE - APART.locked,
      y: [height, height],
      push: 0,
      // The picture almost stops for a moment at the blow.
      time: t < 2.1 ? AT.blow + (t - AT.blow) * 0.1 : t - 0.18,
      wind: 0.35 + (landed ? -0.05 * settle : falling * 0.6),
      poses: [pose, pose],
    },
  };
}

/** A slow face-off that darkens into the lock. */
function calmClash(t: number): Stage {
  if (t >= 2.2) return { ...choosing(0, true), cut: 'calm', t, dusk: 1 - soft(part(t, 2.2, 2.9)) };
  const pose: Pose = {
    ...WAIT,
    lid: soft(part(t, 0.5, 1)),
    flare: 0.3 + 0.5 * part(t, 0.8, 1.6),
    power: soft(part(t, 0.7, 1.7)),
  };
  return {
    ...STILL,
    cut: 'calm',
    t,
    calm: true,
    camera: { zoom: 1.12, y: 268, shake: [0, 0] },
    embers: 0.6,
    dusk: soft(part(t, 1.7, 2.2)),
    shown: soft(part(t, 0, 0.6)),
    champions: {
      x: MIDDLE - APART.calm + t * 9,
      y: [standing(pose), standing(pose)],
      push: 0,
      time: t * 0.45,
      wind: 0.15,
      poses: [pose, pose],
    },
  };
}

/** They push back and forth evenly, always back to the middle. */
function choosing(t: number, calm: boolean): Stage {
  const tension = calm ? 0 : soft(part(t, LENGTHS.choosing - 2, LENGTHS.choosing));
  const beat = calm ? 0.7 : 1.7;
  const pose: Pose = {
    ...CROSSED,
    lean: CROSSED.lean + Math.sin(t * beat) * 0.02,
    crouch: 0.8 - tension * 0.03,
    roar: 0.32 + Math.sin(t * beat * 1.3) * 0.1 + tension * 0.6,
    flare: 0.55 + tension * 0.45,
  };
  return {
    ...STILL,
    t,
    calm,
    broken: calm ? 0 : 1,
    crater: calm ? 0 : 1,
    heat: tension,
    sides: 0.2 + tension * 0.18,
    champions: {
      x: MIDDLE - APART.locked,
      y: [standing(pose), standing(pose)],
      push: Math.sin(t * beat) * (calm ? 4 : 10) + Math.sin(t * 46) * tension * 4,
      time: calm ? t * 0.45 : LOCKED + t * (1 + tension * 0.25),
      wind: 0.3 + tension * 0.35,
      poses: [pose, pose],
    },
  };
}

/** They throw each other back, show their choice, and the road returns. */
function reveal(t: number, { own, enemy, calm }: CinematicMoment): Stage {
  const leaving = soft(part(t, 1.06, 1.42));
  const apart = calm ? soft(part(t, 0, 0.5)) : ease(part(t, 0, 0.3));
  const gain = showing(t, calm);
  const poseOf = (power: typeof own): Pose => {
    const thrown = blend(CROSSED, THROWN, calm ? apart : part(t, 0, 0.12));
    return power === null ? thrown : blend(thrown, CHOSEN[powerId(power)], gain);
  };
  const poses = [poseOf(own), poseOf(enemy)] as const;
  return {
    ...STILL,
    cut: 'reveal',
    t,
    calm,
    camera: {
      zoom: 1 + leaving * (calm ? 0 : 0.25),
      y: 360,
      shake: calm ? [0, 0] : shaking(t, 0, 0.25, 9),
    },
    broken: calm ? 0 : 1,
    crater: calm ? 0 : 1,
    heat: calm ? 0 : 1 - part(t, 0, 0.5),
    sides: 0.2,
    shown: 1 - leaving,
    champions: {
      x: MIDDLE - lerp(APART.locked, APART.thrown, apart),
      y: [standing(poses[0]), standing(poses[1])],
      push: 0,
      time: calm ? 3.15 + t * 0.4 : LOCKED + LENGTHS.choosing * 1.25 + t,
      wind: 0.25 + 0.4 * (1 - apart),
      poses,
    },
  };
}

/** How much of a choice shows during the reveal, from 0 to 1. */
export const showing = (t: number, calm: boolean): number =>
  soft(calm ? part(t, 0.25, 0.8) : part(t, 0.3, 0.5));

/** Everything the picture depends on. The same moment always gives the same stage. */
export function stageOf(moment: CinematicMoment): Stage {
  const { phase, calm } = moment;
  const t = clamp(moment.progress) * LENGTHS[phase];
  if (phase === 'choosing') return choosing(t, calm);
  if (phase === 'reveal') return reveal(t, moment);
  if (calm) return calmClash(t);
  if (t < AT.gazeEnds) return gaze(t);
  return t < AT.blow ? leap(t) : crash(t);
}
