import type { PowerId } from '../../../sim';
import { type Limb, lerp, type Point, reach } from '../../drawings/draw';

/**
 * How a champion stands in the clash. Its hips are at 0,0, it faces right, and its head is about 90
 * high. Hands are measured from the chest, and `staff` is an angle: 0 points forward.
 */
export interface Pose {
  lean: number;
  head: number;
  /** How straight the legs are, from 0 to 1. */
  crouch: number;
  near: Point;
  far: Point;
  staff: number;
  /** How far the staff is pushed through the hand. */
  grip: number;
  /** Both hands on the staff. */
  both: boolean;
  feet: Point;
  lift: Point;
  roar: number;
  /** How bright its eyes are. */
  flare: number;
  /** How far its eyes are open. */
  lid: number;
  /** From 0, as on the road, to 1, fully awakened. */
  power: number;
}

const LEG = 84;
const TORSO = 78;
const SHOULDERS = 84;
const ARM = 90;

export const WAIT: Pose = {
  lean: 0.05,
  head: 0,
  crouch: 0.94,
  near: [-34, 40],
  far: [58, 34],
  staff: -1.8,
  grip: 0,
  both: false,
  feet: [-46, 44],
  lift: [0, 0],
  roar: 0.05,
  flare: 0.3,
  lid: 1,
  power: 0,
};
/** Deep in the knees, right before the leap. */
export const COILED: Pose = {
  ...WAIT,
  lean: 0.5,
  head: -0.3,
  crouch: 0.56,
  near: [-58, 26],
  far: [58, 48],
  staff: -2.65,
  feet: [-66, 50],
  roar: 0.7,
  flare: 1,
  power: 1,
};
/** In the air, with the weapon behind the head. */
export const RAISED: Pose = {
  ...WAIT,
  lean: -0.2,
  head: 0.05,
  crouch: 0.8,
  near: [-14, -58],
  far: [40, -50],
  staff: -2.35,
  grip: 20,
  both: true,
  feet: [-60, 22],
  lift: [22, 52],
  roar: 1,
  flare: 1,
  power: 1,
};
/** Weapon against weapon. */
export const CROSSED: Pose = {
  ...WAIT,
  lean: 0.2,
  head: -0.06,
  crouch: 0.8,
  near: [50, 16],
  far: [60, 0],
  staff: -0.92,
  grip: 26,
  both: true,
  feet: [-78, 52],
  roar: 0.4,
  flare: 0.7,
  power: 1,
};
/** Skidding back, right after they let go. */
export const THROWN: Pose = {
  ...WAIT,
  lean: -0.12,
  head: 0.12,
  crouch: 0.7,
  near: [-52, 20],
  far: [66, -10],
  staff: -2.1,
  feet: [-70, 66],
  roar: 0.3,
  flare: 0.8,
  power: 1,
};

const chosen = (pose: Partial<Pose>): Pose => ({
  ...THROWN,
  head: -0.18,
  roar: 1,
  flare: 1,
  ...pose,
});
const STRIKING = chosen({
  lean: -0.04,
  head: -0.12,
  crouch: 0.88,
  near: [-62, -58],
  far: [68, 6],
  staff: -1.3,
  grip: 10,
  feet: [-60, 54],
});
const LEADING = chosen({
  lean: 0,
  crouch: 0.96,
  near: [-64, 6],
  far: [76, -34],
  staff: -1.6,
  grip: 24,
  feet: [-44, 46],
  flare: 0.8,
});
const RECEIVING = chosen({
  lean: -0.02,
  head: -0.22,
  crouch: 0.96,
  near: [-56, 10],
  far: [62, -34],
  staff: -1.75,
  feet: [-40, 40],
  roar: 0.2,
});
const BRACED = chosen({
  lean: 0.02,
  head: -0.1,
  crouch: 0.84,
  near: [-66, 28],
  far: [72, 26],
  staff: -1.2,
  feet: [-68, 64],
});
const CHARGING = chosen({
  lean: 0.24,
  head: -0.26,
  crouch: 0.74,
  near: [-66, 4],
  far: [74, 18],
  staff: -2.1,
  feet: [-82, 58],
});
/** How each choice is shown at the reveal. */
export const CHOSEN: Record<PowerId, Pose> = {
  twinBirth: LEADING,
  unbowed: BRACED,
  trueNature: RECEIVING,
  eruption: STRIKING,
  sacredSprings: RECEIVING,
  stampede: CHARGING,
  skysWrath: STRIKING,
  earlyWisdom: RECEIVING,
  sixthSoul: LEADING,
  reforge: BRACED,
};

const between = (a: Point, b: Point, k: number): Point => [
  lerp(a[0], b[0], k),
  lerp(a[1], b[1], k),
];

export function blend(a: Pose, b: Pose, k: number): Pose {
  return {
    lean: lerp(a.lean, b.lean, k),
    head: lerp(a.head, b.head, k),
    crouch: lerp(a.crouch, b.crouch, k),
    near: between(a.near, b.near, k),
    far: between(a.far, b.far, k),
    staff: lerp(a.staff, b.staff, k),
    grip: lerp(a.grip, b.grip, k),
    both: k > 0.5 ? b.both : a.both,
    feet: between(a.feet, b.feet, k),
    lift: between(a.lift, b.lift, k),
    roar: lerp(a.roar, b.roar, k),
    flare: lerp(a.flare, b.flare, k),
    lid: lerp(a.lid, b.lid, k),
    power: lerp(a.power, b.power, k),
  };
}

/** Where every part of the body is. */
export interface Rig {
  head: Point;
  nearArm: Limb;
  farArm: Limb;
  nearLeg: Limb;
  farLeg: Limb;
}

/** How high the hips are above the ground. */
export const hipsAbove = ({ crouch }: Pose): number => LEG * crouch;

/** Both halves of every arm and leg always keep their length, so pictures of them only turn. */
export const UPPER = { arm: ARM * 0.5, leg: LEG * 0.54 };

export function solve(pose: Pose): Rig {
  const [c, s] = [Math.cos(pose.lean), Math.sin(pose.lean)];
  const leaning = (x: number, y: number): Point => [x * c - y * s, x * s + y * c];
  const chest = leaning(0, -TORSO * 0.84);
  const near: Point = [chest[0] + pose.near[0], chest[1] + pose.near[1]];
  const far: Point = pose.both
    ? [near[0] + Math.cos(pose.staff) * 34, near[1] + Math.sin(pose.staff) * 34]
    : [chest[0] + pose.far[0], chest[1] + pose.far[1]];
  const arm = (x: number, hand: Point, raised: boolean) =>
    reach(leaning(x, -TORSO * 0.82), hand, UPPER.arm, raised ? -1 : 1);
  const leg = (x: number, foot: number, lift: number) =>
    reach([x, 0], [foot, hipsAbove(pose) - 7 - lift], UPPER.leg, -1);
  return {
    head: leaning(4, -TORSO * 1.02),
    nearArm: arm(-SHOULDERS * 0.42, near, pose.near[1] < -20),
    farArm: arm(SHOULDERS * 0.38, far, pose.far[1] < -20 && !pose.both),
    nearLeg: leg(-10, pose.feet[0], pose.lift[0]),
    farLeg: leg(12, pose.feet[1], pose.lift[1]),
  };
}

/** The direction of a line, in radians. */
export const angleOf = ([ax, ay]: Point, [bx, by]: Point): number => Math.atan2(by - ay, bx - ax);
