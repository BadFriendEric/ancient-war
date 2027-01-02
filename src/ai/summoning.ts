import {
  canApply,
  canDance,
  circleOpensAt,
  type Command,
  createRng,
  type DeepReadonly,
  type Elements,
  isFollower,
  LANE_LENGTH,
  nextInt,
  type PlayerView,
  type Rules,
  SUMMON_TYPES,
  summonCost,
  type SummonType,
  takesDancers,
  TICK_RATE,
} from '../sim';

/** Any number, so that these rolls are unlike the others. */
const SUMMON_SEED = 0x7f4a7c15;
/** After this time, it looks forward to another creature. */
const WISH_TICKS = 50 * TICK_RATE;
/** It first builds so many buildings. */
const BUILT_FIRST = 5;
/** A Sand Worm is for so many enemies within its burst. */
const CROWD = 4;
/** A Frost Spirit is for an army of this size that has met an enemy this close to it. */
const ARMY = 4;
const CLOSE = 15_000;
/** A Grove Giant needs someone to heal. */
const FRIENDS = 3;
/** Once an enemy has come this far, a second gatherer dances. So it does from so many on. */
const HURRY_AT = 65_000;
const MANY_GATHERERS = 5;

type ReadonlyRules = DeepReadonly<Rules>;

/** What it would like to call now. Another wish every so often, so that it uses all of them. */
export function wishOf(seed: number, clock: number): SummonType {
  const rng = createRng(seed ^ SUMMON_SEED ^ Math.floor(clock / WISH_TICKS));
  return SUMMON_TYPES[nextInt(rng, SUMMON_TYPES.length)] ?? 'sandWorm';
}

/** Whether a creature would find what it needs, as far as anyone can tell so early. */
function isGoodMoment(
  summon: SummonType,
  { own, enemy }: PlayerView,
  rules: ReadonlyRules,
): boolean {
  const army = own.units.filter(isFollower);
  const places = enemy.units.map(({ progress }) => LANE_LENGTH - progress);
  if (summon === 'groveGiant') return army.length >= FRIENDS;
  if (summon === 'sandWorm') {
    const { burstReach } = rules.ritual;
    return places.some(
      (at) => places.filter((other) => Math.abs(other - at) <= burstReach).length >= CROWD,
    );
  }
  const front = Math.max(0, ...own.units.map(({ progress }) => progress));
  return army.length >= ARMY && places.some((at) => at - front <= CLOSE);
}

/**
 * Calls a creature, or sends another dancer. `cost` is what it should save for if it can't pay yet.
 * `busy` are gatherers that have something better to do.
 */
export function nextSummon(
  view: PlayerView,
  wish: SummonType,
  busy: readonly number[],
  rules: ReadonlyRules,
): { command: Command; cost: Elements | null } | null {
  const { own, enemy, clock } = view;
  if (clock < circleOpensAt(rules)) return null;
  const hurries =
    own.gatherers.length >= MANY_GATHERERS ||
    enemy.units.some(({ progress }) => progress >= HURRY_AT);
  const dancers = own.gatherers.filter(({ dancing }) => dancing !== null).length;
  const joins = takesDancers(own) && hurries && dancers < 2;
  const isBuilt = own.buildings.filter((building) => building !== null).length >= BUILT_FIRST;
  const calls = own.ritual.rite === null && isBuilt && isGoodMoment(wish, view, rules);
  if (!joins && !calls) return null;
  const free = own.gatherers.filter((one) => canDance(one) && !busy.includes(one.id));
  // Whoever gathers what it has most of is missed least.
  const plenty = ({ at }: (typeof free)[number]) => (at === null ? 0 : own.resources[at]);
  const [dancer] = [...free].sort((a, b) => plenty(b) - plenty(a) || a.id - b.id);
  if (dancer === undefined) return null;
  const command: Command = joins
    ? { type: 'dance', gatherer: dancer.id }
    : { type: 'summon', summon: wish, gatherer: dancer.id };
  if (canApply(view, command, rules)) return { command, cost: null };
  // Everything else can wait, as long as the stones are ready and there is nothing left to build.
  const waits = !joins && !own.buildings.includes(null);
  const isReady = own.ritual.stones >= rules.ritual.summons[wish].stones;
  return waits && isReady ? { command, cost: summonCost(wish, rules) } : null;
}
