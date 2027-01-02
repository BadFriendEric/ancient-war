import { canBeFortified, fortifierOf, isSandbox } from './buildings';
import { reduceByToughness, removeDead, unitStats } from './combat';
import { LANE_LENGTH, TICK_RATE } from './constants';
import { eachElement, type Elements } from './data/elements';
import { STONES, SUMMON_ELEMENTS } from './data/ritual';
import type { Rules } from './data/rules';
import { isGiant, type SummonType } from './data/units';
import { moveToEnd } from './gatherers';
import { spawnUnit } from './spawn';
import type { DeepReadonly, Economy, Gatherer, PlayerState, Ritual, SimState, Unit } from './state';
import { frontOf, isSwooping, staysInFront } from './swoop';
import { pushBack } from './tricks';

type ReadonlyRules = DeepReadonly<Rules>;
type Circle = DeepReadonly<Pick<Economy, 'ritual' | 'gatherers'>>;

/** At most so many dance at once. */
export const MOST_DANCERS = 3;

/** A whole dance. Large, so that any number of ticks divides it well enough to end on time. */
const WHOLE_DANCE = 10_000_000;

export function createRitual(rules: ReadonlyRules): Ritual {
  return { stones: 0, nextStoneIn: rules.ritual.stoneTicks, rite: null };
}

/** Match time at which the circle can be used. */
export function circleOpensAt(rules: ReadonlyRules): number {
  const { chapter } = rules.ritual;
  return chapter === 0 || isSandbox(rules) ? 0 : (rules.ascensions.times[chapter - 1] ?? 0);
}

/** What a summon costs: the same of both its elements. */
export function summonCost(type: SummonType, rules: ReadonlyRules): Elements {
  const price = isSandbox(rules) ? 0 : rules.ritual.summons[type].price;
  return eachElement((element) => (SUMMON_ELEMENTS[type].includes(element) ? price : 0));
}

/** Everyone who dances or is on the way to the circle. */
export function dancersOf<G extends DeepReadonly<Gatherer>>({
  gatherers,
}: {
  readonly gatherers: readonly G[];
}): G[] {
  return gatherers.filter(({ dancing }) => dancing !== null);
}

/** Whether a gatherer could go to the circle: everyone who isn't there or planting a seed. */
export const canDance = ({ dancing, planting }: DeepReadonly<Gatherer>): boolean =>
  dancing === null && planting === null;

/** Whether the dance that is under way has room for another dancer. */
export function takesDancers(own: Circle): boolean {
  const { rite } = own.ritual;
  return rite !== null && rite.comesIn === null && dancersOf(own).length < MOST_DANCERS;
}

/** How much of a dance is over, from 0 to 1. Only for the screen. */
export const danceShare = ({ danced }: DeepReadonly<Pick<NonNullable<Ritual['rite']>, 'danced'>>) =>
  Math.min(1, danced / WHOLE_DANCE);

/** In how many ticks the dance ends if nobody else comes, or `null` while nobody dances yet. */
export function danceEndsIn(own: Circle, rules: ReadonlyRules): number | null {
  const { rite } = own.ritual;
  const step = pace(own, rules);
  if (rite === null || rite.comesIn !== null || step === 0) return null;
  return Math.max(0, Math.ceil((WHOLE_DANCE - rite.danced) / step));
}

/** What those who have arrived add in a tick. */
function pace(own: Circle, rules: ReadonlyRules): number {
  const there = dancersOf(own).filter(({ dancing }) => dancing?.walkTicksLeft === 0).length;
  const ticks = rules.ritual.danceTicks[there - 1];
  return ticks === undefined ? 0 : Math.ceil(WHOLE_DANCE / ticks);
}

/** Stones fall asleep and the dance begins. Who dances is not decided here. */
export function beginRite(player: PlayerState, summon: SummonType, rules: ReadonlyRules): void {
  const { ritual } = player;
  const { stones } = rules.ritual.summons[summon];
  if (!isSandbox(rules)) {
    if (ritual.stones === STONES) ritual.nextStoneIn = rules.ritual.stoneTicks;
    ritual.stones = Math.max(0, ritual.stones - stones);
  }
  ritual.rite = { summon, danced: 0, comesIn: null, waited: 0 };
}

/** One tick of stones, dances and glowing circles. */
export function runCircles(state: SimState, rules: ReadonlyRules): void {
  const { players, clock } = state;
  for (const player of players) {
    wakeStones(player.ritual, clock + 1, rules);
    dance(player, rules);
  }
  arrive(state, rules);
}

function wakeStones(ritual: Ritual, clock: number, rules: ReadonlyRules): void {
  const opens = circleOpensAt(rules);
  const { stoneTicks } = rules.ritual;
  if (isSandbox(rules)) {
    ritual.stones = STONES;
  } else if (clock <= opens) {
    ritual.stones = Math.floor((clock * STONES) / opens);
    ritual.nextStoneIn = stoneTicks;
  } else if (ritual.stones < STONES) {
    ritual.nextStoneIn = Math.min(ritual.nextStoneIn, stoneTicks) - 1;
    if (ritual.nextStoneIn > 0) return;
    ritual.stones += 1;
    ritual.nextStoneIn = stoneTicks;
  }
}

function dance(player: PlayerState, rules: ReadonlyRules): void {
  const { rite } = player.ritual;
  if (rite === null || rite.comesIn !== null) return;
  rite.danced += pace(player, rules);
  for (const { dancing } of dancersOf(player)) {
    if (dancing === null || dancing.walkTicksLeft === 0) continue;
    const left = Math.min(dancing.walkTicksLeft, rules.gathererWalkTicks) - 1;
    dancing.walkTicksLeft = Math.max(0, left);
  }
  if (rite.danced < WHOLE_DANCE) return;
  // One more, because the creature arrives at the end of the tick in which this is 0.
  rite.comesIn = rules.ritual.glowTicks + 1;
  for (const gatherer of dancersOf(player)) sendBack(player, gatherer, rules);
}

/** To the building a dancer helped, if it still needs someone, or else to its site. */
function sendBack(player: PlayerState, gatherer: Gatherer, rules: ReadonlyRules): void {
  const slot = gatherer.dancing?.helped ?? null;
  const building = slot === null ? null : player.buildings[slot];
  gatherer.dancing = null;
  const ticks = rules.gathererWalkTicks;
  if (slot !== null && building && canBeFortified(building, rules) && !fortifierOf(player, slot)) {
    gatherer.fortifying = { slot, walkTicksLeft: ticks, arrived: false };
  } else if (gatherer.at !== null) {
    gatherer.walking = { from: 'circle', ticksLeft: ticks };
  }
  moveToEnd(player.gatherers, gatherer);
}

/** Enemies that stand on the road, and that a creature can reach. */
const onGround = (unit: DeepReadonly<Unit>) => unit.landsIn === null && !isSwooping(unit);

/** Enemies within this distance of a place, which is as for the owner of the circle. */
function near<U extends DeepReadonly<Unit>>(at: number, reach: number, enemies: readonly U[]): U[] {
  return enemies.filter(
    (unit) => onGround(unit) && Math.abs(LANE_LENGTH - unit.progress - at) <= reach,
  );
}

/** Whom a Frost Spirit would freeze: their foremost unit, and everyone close behind it. */
export function frontLineOf<U extends DeepReadonly<Unit>>(
  enemies: readonly U[],
  rules: ReadonlyRules,
): U[] {
  const line = enemies.filter((unit) => onGround(unit) && staysInFront(unit));
  const foremost = Math.max(...line.map(({ progress }) => progress));
  return line.filter(({ progress }) => foremost - progress <= rules.ritual.frostReach);
}

/** Where most enemies are together, as distance from the castle of whoever calls. */
function crowdIn(enemies: readonly DeepReadonly<Unit>[], rules: ReadonlyRules): number | null {
  const places = enemies
    .filter(onGround)
    .map(({ progress }) => LANE_LENGTH - progress)
    .map((at) => ({ at, many: near(at, rules.ritual.burstReach, enemies).length }));
  // Between equal crowds, the one that is closest to this player's castle.
  places.sort((a, b) => b.many - a.many || a.at - b.at);
  return places[0]?.at ?? null;
}

/**
 * Where a creature would arrive now, as distance from its owner's castle. `null` if it waits for an
 * enemy. The screen shows the same place, for both players.
 */
export function arrivalPlace(
  summon: SummonType,
  own: readonly DeepReadonly<Unit>[],
  enemies: readonly DeepReadonly<Unit>[],
  rules: ReadonlyRules,
): number | null {
  if (summon === 'sandWorm') return crowdIn(enemies, rules);
  if (summon === 'frostSpirit' && frontLineOf(enemies, rules).length === 0) return null;
  return Math.max(0, frontOf(own) - rules.ritual.behind);
}

/**
 * Creatures whose time has come arrive, of both players together. Everything they do is decided
 * before anything changes, so the order of the players never matters.
 */
function arrive({ players }: Pick<SimState, 'players'>, rules: ReadonlyRules): void {
  const [a, b] = players;
  const arrivals = (
    [
      [a, b],
      [b, a],
    ] as const
  ).flatMap(([player, enemy]) => {
    const { rite } = player.ritual;
    if (rite === null || rite.comesIn === null) return [];
    if (rite.comesIn > 0) rite.comesIn -= 1;
    if (rite.comesIn > 0) return [];
    const { summon } = rite;
    const at = arrivalPlace(summon, player.units, enemy.units, rules);
    if (at === null && rite.waited < rules.ritual.waitTicks) {
      rite.waited += 1;
      return [];
    }
    // Nobody came, so it arrives with its own army.
    const place = at ?? Math.max(0, frontOf(player.units) - rules.ritual.behind);
    const { burstReach } = rules.ritual;
    const burst = summon === 'sandWorm' ? near(place, burstReach, enemy.units) : [];
    const frozen = summon === 'frostSpirit' ? frontLineOf(enemy.units, rules) : [];
    return [{ player, enemy, summon, place, burst, frozen }];
  });
  if (arrivals.length === 0) return;

  const { burstDamage, burstPush, frostTicks, wormTicks, giantPercent } = rules.ritual;
  const blows = arrivals.flatMap(({ enemy, burst }) =>
    burst.map((unit) => ({ unit, damage: reduceByToughness(burstDamage, unit, enemy, rules) })),
  );
  for (const { unit, damage } of blows) unit.health -= damage;
  for (const { player, summon, place, burst, frozen } of arrivals) {
    for (const unit of burst) if (!isGiant(unit.type)) pushBack(unit, burstPush);
    for (const unit of frozen) {
      const percent = isGiant(unit.type) ? giantPercent : 100;
      unit.frozen = Math.max(unit.frozen, Math.floor((frostTicks * percent) / 100));
    }
    spawnUnit(player, { type: summon, level: 1, infusion: null }, rules, { progress: place });
    const arrived = player.units.at(-1);
    if (arrived && summon === 'frostSpirit') arrived.leavesIn = frostTicks;
    if (arrived && summon === 'sandWorm') arrived.leavesIn = wormTicks;
    player.ritual.rite = null;
  }
  removeDead(players, rules);
}

/** Some creatures only stay for a while. They don't fall, so nobody gains anything from it. */
export function leaveRoad(player: PlayerState): void {
  for (const unit of player.units) if (unit.leavesIn !== null) unit.leavesIn -= 1;
  player.units = player.units.filter(({ leavesIn }) => leavesIn === null || leavesIn > 0);
}

/** Once a second. Several Grove Giants in one place heal no more than one. */
export function healAtGroves(player: PlayerState, clock: number, rules: ReadonlyRules): void {
  if (clock % TICK_RATE !== 0) return;
  const { groveReach, grovePercent, giantPercent } = rules.ritual;
  const groves = player.units.filter(({ type }) => type === 'groveGiant');
  for (const unit of player.units) {
    const isNear = groves.some(
      ({ id, progress }) => id !== unit.id && Math.abs(progress - unit.progress) <= groveReach,
    );
    if (!isNear) continue;
    const { health: full } = unitStats(unit, player, rules);
    const percent = grovePercent * (isGiant(unit.type) ? giantPercent : 100);
    unit.health = Math.min(full, unit.health + Math.floor((full * percent) / 10_000));
  }
}
