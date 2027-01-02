// Cloth and fire depend on what came before, but the game asks for single pictures. So a movement is played once from the
// start, and every picture of it is remembered. It goes round twice before that, so that the last one leads into the first.
import type { Movement } from '../../bake';
import { type Build, Chain, type ChainPlan, type Joints, type Pose, solve, STRIDE, TAU, type Wave } from './motion';
import type { G, Point } from './paint';

/** Where a flame is, and how large. */
export interface FirePlan { at: (j: Joints) => Point; root: (j: Joints) => Point; size: number; seed: number }
/** Where it has been, the latest first. */
export interface Trail extends FirePlan { past: readonly { tip: Point; root: Point }[] }

/** Someone in the middle of a movement: all that a drawing needs. */
export interface Moment {
  joints: Joints;
  lines: Readonly<Record<string, readonly Point[]>>;
  trails: readonly Trail[];
  action: string;
  /** From 0 up to 1. */
  phase: number;
  /** Seconds between two entries of a trail. */
  tick: number;
  /** How fast the ground goes by. */
  ground: number;
  wave: Wave;
  /** Something that happens again and again: how far it is from 0 to 1, and which one it is. */
  cycle: (perSecond: number, offset: number) => readonly [t: number, which: number];
}

/** What a head needs to know, on a body or over the door of a lodge. */
export type Worn = Pick<Moment, 'lines' | 'wave' | 'action' | 'phase'> & { joints: Pick<Joints, 'neck' | 'head'> };
/** What a fire needs to know. */
export type Air = Pick<Moment, 'tick' | 'wave' | 'ground' | 'cycle'>;

export interface Character {
  build: Build;
  chains: Readonly<Record<string, ChainPlan>>;
  fires: readonly FirePlan[];
  /** Where it hits, for a gift that sits there. */
  tips: (j: Joints) => readonly Point[];
  /** What stands around it, behind everything that it wears. */
  aura?: (g: G, moment: Moment) => void;
  poseAt: (action: string, phase: number) => Pose;
  /** Animals have a skeleton of their own, and only tell where cloth and gifts hang on them. */
  jointsAt?: (action: string, phase: number) => Joints;
  draw: (g: G, moment: Moment) => void;
}

const SECONDS_BEFORE = 2.4;
/** How long a trail is, in seconds. */
const MEMORY = 0.9;

function record({ build, chains, fires, poseAt, jointsAt = (action, phase) => solve(poseAt(action, phase), build) }: Character, action: string, seconds: number, count: number, isOnce: boolean): Moment[] {
  const each = Math.ceil((seconds * 120) / count);
  const ticks = each * count;
  const tick = seconds / ticks;
  const times = (perSecond: number) => Math.max(1, Math.round(perSecond * seconds));
  const joints = (phase: number) => jointsAt(action, phase);
  const chainList = Object.entries(chains).map(([name, plan], i) => ({ name, chain: new Chain(plan, i * 1.7, joints(0)) }));
  const ground = action === 'walk' ? (STRIDE * build.leg) / seconds : 0;
  const trails = fires.map((fire) => ({ ...fire, past: [] as { tip: Point; root: Point }[] }));
  const before = Math.ceil(SECONDS_BEFORE / seconds) * ticks;
  const out: Moment[] = [];
  for (let i = -before; i < ticks; i++) {
    // What happens once begins at rest, and its last picture is the very end.
    const phase = isOnce ? Math.max(0, i) / (ticks - each) : ((i % ticks) + ticks) % ticks / ticks;
    const j = joints(phase);
    const wave: Wave = (perSecond, offset = 0) => Math.sin(phase * times(perSecond) * TAU + offset);
    for (const { chain } of chainList) chain.step(tick, j, -110 - (action === 'walk' ? 560 : 0), wave);
    for (const trail of trails) {
      trail.past.unshift({ tip: trail.at(j), root: trail.root(j) });
      if (trail.past.length > MEMORY / tick) trail.past.pop();
    }
    if (i < 0 || i % each !== 0) continue;
    out.push({
      joints: j, action, phase, tick, ground, wave, lines: Object.fromEntries(chainList.map(({ name, chain }) => [name, chain.line])),
      trails: trails.map((trail) => ({ ...trail, past: [...trail.past] })),
      cycle: (perSecond, offset) => { const whole = phase * times(perSecond) + offset; return [whole % 1, Math.floor(whole) % times(perSecond)]; },
    });
  }
  return out;
}

/** A movement of this character, which goes round and round unless it happens `isOnce`. It is only played once someone asks for its first picture. */
export function recorded(who: Character, name: string, count: number, seconds: number, isOnce = false): Movement {
  let moments: Moment[] | undefined;
  return {
    name, count, paint: (g, phase) => {
      moments ??= record(who, name, seconds, count, isOnce);
      const moment = moments[Math.min(count - 1, Math.round(phase * count))];
      if (moment === undefined) return;
      who.aura?.(g, moment);
      who.draw(g, moment);
    },
  };
}
