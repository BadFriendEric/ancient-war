import {
  arrivalPlace,
  circleOpensAt,
  danceShare,
  type DeepReadonly,
  isSandbox,
  MOST_DANCERS,
  type PlayerId,
  type PlayerView,
  type Rules,
  STONES,
  type SummonType,
  TICK_RATE,
} from '../sim';
import { formatClock } from './format';
import { PLACES, type Point, roadPosition } from './map';
import { SUMMON_NAMES } from './summonInfo';

const TAU = Math.PI * 2;
/** Around the middle of the circle. All of it is flatter than it is wide, because you look from above. */
const STONE_RING = { x: 94, y: 42 };
const DANCE_RING = { x: 52, y: 20 };
/** Seconds for one round of the dance, and for one hop. */
const ROUND = 7;
const HOP = { seconds: 0.6, up: 13 };
/** In each of these, half of the time everyone raises their arms. */
const FIGURE = 2.4;

/** Where each stone stands, in the order they wake. None is in front of the middle. */
export const STONE_SPOTS: readonly Point[] = Array.from({ length: STONES }, (_, i) => {
  const angle = Math.PI + (i * TAU) / STONES;
  return { x: Math.cos(angle) * STONE_RING.x, y: Math.sin(angle) * STONE_RING.y };
});

export interface Step extends Point {
  /** How high they are in their hop, in pixels. */
  up: number;
  facingLeft: boolean;
  /** Whether they raise their arms now, or take their steps. */
  raises: boolean;
}

/** Where a dancer is, from the middle of the circle. Everyone moves in step, and nobody in the calm version. */
export function danceStep(place: number, seconds: number, calm: boolean): Step {
  const time = calm ? 0 : seconds;
  const angle = ((place % MOST_DANCERS) / MOST_DANCERS + time / ROUND) * TAU + Math.PI / 2;
  const hop = (time / HOP.seconds) % 1;
  return {
    x: Math.cos(angle) * DANCE_RING.x,
    y: Math.sin(angle) * DANCE_RING.y,
    up: 4 * HOP.up * hop * (1 - hop),
    facingLeft: Math.sin(angle) > 0,
    raises: calm || time % FIGURE < FIGURE / 2,
  };
}

/** Gives everyone who dances a place of their own, and keeps it for as long as they dance. */
export function dancePlaces(
  before: ReadonlyMap<number, number>,
  dancers: readonly number[],
): Map<number, number> {
  const kept = new Map(
    dancers.flatMap((id) => {
      const place = before.get(id);
      return place === undefined ? [] : [[id, place] as const];
    }),
  );
  for (const id of dancers) {
    if (kept.has(id)) continue;
    const taken = new Set(kept.values());
    let place = 0;
    while (taken.has(place)) place += 1;
    kept.set(id, place);
  }
  return kept;
}

/** The stone that lights up next, in the order they wake. */
export interface Charge {
  stone: number;
  /** How much of its light it has, from 0 to 1. */
  share: number;
  /** Until it is awake. */
  ticks: number;
}

/** `null` while all of your stones are awake. */
export function nextStone({ own, clock }: PlayerView, rules: DeepReadonly<Rules>): Charge | null {
  const { stones, nextStoneIn } = own.ritual;
  if (stones >= STONES || isSandbox(rules)) return null;
  const opens = circleOpensAt(rules);
  // Until the circle opens, they wake by the clock of the match.
  const isOpen = clock >= opens;
  const whole = isOpen ? rules.ritual.stoneTicks : opens / STONES;
  const ticks = isOpen ? nextStoneIn : (stones + 1) * whole - clock;
  return { stone: stones, share: Math.min(1, Math.max(0, 1 - ticks / whole)), ticks };
}

/** What a circle shows now, for either player. */
export interface CircleLook {
  stones: number;
  /** How strong its light is, from 0 to 1. The enemy's only says that someone dances. */
  light: number;
  /** Whose colours the light has. `null` as long as that is a secret. */
  summon: SummonType | null;
  /** In ticks, or `null` while nothing is on its way yet. */
  comesIn: number | null;
}

export function circleLook({ own, enemy }: PlayerView, player: PlayerId): CircleLook {
  if (player === 1) {
    const { stones, dancing, coming } = enemy.ritual;
    return {
      stones,
      light: coming !== null ? 1 : dancing ? 0.5 : 0,
      summon: coming?.summon ?? null,
      comesIn: coming?.comesIn ?? null,
    };
  }
  const { stones, rite } = own.ritual;
  return {
    stones,
    light: rite === null ? 0 : rite.comesIn === null ? 0.4 + 0.5 * danceShare(rite) : 1,
    summon: rite?.summon ?? null,
    comesIn: rite?.comesIn ?? null,
  };
}

/** In whole seconds. 0 if it waits for an enemy. */
const secondsLeft = (comesIn: number): number => Math.ceil(Math.max(0, comesIn - 1) / TICK_RATE);

/** The name of what comes, and how soon, such as "Sand Worm 7". */
export function comingText(summon: SummonType, comesIn: number): string {
  const seconds = secondsLeft(comesIn);
  return seconds === 0 ? SUMMON_NAMES[summon] : `${SUMMON_NAMES[summon]} ${seconds}`;
}

/** Where on the screen a creature would arrive now, or `null` if it waits for an enemy. */
export function arrivalPoint(
  player: PlayerId,
  summon: SummonType,
  { own, enemy }: PlayerView,
  rules: DeepReadonly<Rules>,
): Point | null {
  const [mine, theirs] = player === 0 ? [own, enemy] : [enemy, own];
  const at = arrivalPlace(summon, mine.units, theirs.units, rules);
  return at === null ? null : roadPosition(player, at);
}

/** Below your circle: what is on its way, or nothing. */
export function circleStatus(view: PlayerView): string {
  const { rite } = view.own.ritual;
  if (rite === null) return '';
  return rite.comesIn === null ? SUMMON_NAMES[rite.summon] : comingText(rite.summon, rite.comesIn);
}

/** Above the cards of the circle. */
export function circleTitle(view: PlayerView, rules: DeepReadonly<Rules>): string {
  const { own, clock } = view;
  const { rite, stones } = own.ritual;
  if (rite !== null) {
    return rite.comesIn === null
      ? `Your gatherers dance for the ${SUMMON_NAMES[rite.summon]}`
      : `The ${SUMMON_NAMES[rite.summon]} is coming`;
  }
  const left = circleOpensAt(rules) - clock;
  if (left > 0) return `The ritual circle wakes up in ${formatClock(left)}`;
  const todo = 'Choose a creature';
  if (isSandbox(rules)) return todo;
  const next = nextStone(view, rules);
  if (next === null) return `${todo}. All ${STONES} stones are lit`;
  const seconds = Math.ceil(next.ticks / TICK_RATE);
  return `${todo}. ${stones} of ${STONES} stones are lit, the next in ${seconds} s`;
}

/** The middle of your circle. */
export const CIRCLE: Point = PLACES.circle;

/** The tip of the arrow above someone you can tap, bouncing. Without `seconds`, it stands still. */
export function callArrow(feet: Point, hasSeed: boolean, seconds: number | null): Point {
  const bounce = seconds === null ? 0.5 : Math.abs(Math.sin(seconds * 5));
  // A seed floats above their head.
  return { x: feet.x, y: feet.y - (hasSeed ? 92 : 68) - 14 * bounce };
}

/** A point on the leap from someone's head to the middle of the circle. `share` is from 0 to 1. */
export function callSpark(feet: Point, share: number): Point {
  const from = feet.y - 30;
  const far = Math.abs(CIRCLE.x - feet.x);
  return {
    x: feet.x + (CIRCLE.x - feet.x) * share,
    y: from + (CIRCLE.y - from) * share - 4 * share * (1 - share) * (20 + far * 0.1),
  };
}
