import { type HutType, TICK_MS } from '../sim';

/** Which movement of a hut's pictures to show, and how far through it, from 0 up to 1. */
export interface HutMove {
  movement: string;
  phase: number;
}

/**
 * What a hut does when it acts, how long that takes, and how long it winds up before the moment
 * when something really happens, in milliseconds of play.
 */
export const ACTS: Readonly<
  Partial<Record<HutType, { movement: string; ms: number; windUp: number }>>
> = {
  watchfire: { movement: 'throw', ms: 900, windUp: 360 },
  healingPool: { movement: 'heal', ms: 1_000, windUp: 0 },
  warDrums: { movement: 'beat', ms: 1_200, windUp: 576 },
  beastNest: { movement: 'hatch', ms: 2_500, windUp: 0 },
  mirrorPool: { movement: 'copy', ms: 1_500, windUp: 0 },
  skySling: { movement: 'throw', ms: 1_200, windUp: 552 },
};

/** How long the fire of a Watchfire flies. Whole ticks, so that it lands with its damage. */
export const BOLT_MS = 250;
/** How long a giant takes to stand up, and to lie down again. */
export const WAKE_MS = 1_200;
/** Everything that goes on all the time takes this long for one round. */
const LOOP_SECONDS = 2;
/** In the pictures, a fist lands after 20% of a round, and the other one after 70%. */
const FISTS = [0.2, 0.7] as const;
/** How long a fist is raised before it lands, and how long the giant recovers after that. */
const RAISE_MS = 300;
const RECOVER_MS = 500;
/** From stage 3 on it can hatch, and from 5 on it soon does by itself. */
const EGG = ['idle', 'warm', 'cracked', 'cracked', 'opening', 'opening'] as const;

/** As a cloud grows. Once it can be released, it is `ready`, and while it crosses the valley, `gone`. */
const CLOUDS = ['idle', 'growing', 'dark', 'ready', 'gone'] as const;

/** How many ticks before something happens its wind-up starts. */
export function windUpTicks(type: HutType, more = 0): number {
  return Math.round(((ACTS[type]?.windUp ?? 0) + more) / TICK_MS);
}

export interface HutMoment {
  type: HutType;
  /** As in `Hut`, and for how many milliseconds of play it has been like this. */
  stage: number;
  stageAge: number;
  /** Whether it only waits for something to act on. */
  ready: boolean;
  /** Milliseconds of play since it began to act, or `null`. */
  acting: number | null;
  /** Match time. Whole seconds are when damage lands. */
  seconds: number;
  /** Time between two blows of a giant, in milliseconds. */
  blowMs: number;
  /** In the calm version, only what matters moves. */
  calm: boolean;
}

export function hutMove(moment: HutMoment): HutMove {
  const { type, stage, stageAge, ready, acting, seconds, calm } = moment;
  const loop = (movement: string, faster = 1): HutMove => ({
    movement,
    phase: calm ? 0 : ((seconds * faster) / LOOP_SECONDS) % 1,
  });
  if (type === 'sleepingGiant') {
    const risen = stageAge / WAKE_MS;
    if (stage === 0) {
      return risen < 1 ? { movement: 'wake', phase: Math.min(0.99, 1 - risen) } : loop('idle');
    }
    if (stage === 1 && risen < 1) return { movement: 'wake', phase: risen };
    // Its stage says how many blows have landed, and they take turns.
    const [landed, next] = stage % 2 === 0 ? FISTS : [FISTS[1], FISTS[0]];
    if (stage === 1) {
      const raised = Math.min(1, (stageAge - WAKE_MS) / RAISE_MS);
      return { movement: 'awake', phase: FISTS[0] * raised };
    }
    const lifts = Math.max(0, (stageAge - (moment.blowMs - RAISE_MS)) / RAISE_MS);
    const way = 0.25 * Math.min(1, stageAge / RECOVER_MS) + 0.25 * Math.min(1, lifts);
    return { movement: 'awake', phase: way >= 0.5 ? next : (landed + way) % 1 };
  }
  const act = ACTS[type];
  if (act !== undefined && acting !== null && acting < act.ms) {
    return { movement: act.movement, phase: acting / act.ms };
  }
  if (type === 'beastNest') {
    // In its last seconds, it trembles faster.
    return loop(EGG[stage] ?? 'idle', stage === EGG.length - 1 ? 2 : 1);
  }
  if (type === 'thunderhead') return loop(CLOUDS[stage] ?? 'idle');
  return loop(type === 'mirrorPool' && ready ? 'ready' : 'idle');
}
