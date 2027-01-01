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
  windMarket: { movement: 'trade', ms: 1_600, windUp: 0 },
  beastNest: { movement: 'hatch', ms: 2_500, windUp: 0 },
  mirrorPool: { movement: 'copy', ms: 1_500, windUp: 0 },
  skySling: { movement: 'throw', ms: 1_200, windUp: 552 },
};

/** How long the fire of a Watchfire flies. Whole ticks, so that it lands with its damage. */
export const BOLT_MS = 250;
/** How long a giant takes to stand up, and to lie down again. */
export const WAKE_MS = 1_500;
/** Everything that goes on all the time takes this long for one round. */
const LOOP_SECONDS = 2;
/** The fists land after 20% and 70% of a round, so once each second. */
const FIRST_BLOW = 0.2;
/** From stage 3 on it can hatch, and from 5 on it soon does by itself. */
const EGG = ['idle', 'warm', 'cracked', 'cracked', 'opening', 'opening'] as const;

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
    if (risen < 1) return { movement: 'wake', phase: risen };
    return { movement: 'awake', phase: (seconds / LOOP_SECONDS + FIRST_BLOW) % 1 };
  }
  const act = ACTS[type];
  if (act !== undefined && acting !== null && acting < act.ms) {
    return { movement: act.movement, phase: acting / act.ms };
  }
  if (type === 'beastNest') {
    // In its last seconds, it trembles faster.
    return loop(EGG[stage] ?? 'idle', stage === EGG.length - 1 ? 2 : 1);
  }
  return loop(type === 'mirrorPool' && ready ? 'ready' : 'idle');
}
