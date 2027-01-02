import { LANE_LENGTH } from './constants';
import { BEATS, type ElementType } from './data/elements';
import { type Line, LINES } from './data/lines';
import type { Rules } from './data/rules';
import {
  type CombatantType,
  type CombatStats,
  isGiant,
  isSummon,
  roleOf,
  type UnitType,
} from './data/units';
import { BUDS } from './data/tree';
import { isLodge } from './buildings';
import {
  addEmbers,
  burn,
  emberOf,
  hasTrick,
  isWalled,
  joinEmbers,
  type NewEmbers,
  nextAttack,
  pushBack,
  rest,
  rootedPercent,
  stand,
  wearOff,
} from './tricks';
import { isDevoted } from './powers';
import { nextInt, type RngState } from './rng';
import {
  type ChampionStrength,
  createEffects,
  type DeepReadonly,
  type PlayerState,
  type SimState,
  type Unit,
} from './state';
import { isSwooping, type Place, swoop } from './swoop';
import { healByStaff, lineOf, shapeOf } from './forms';
import { holdUp, wallLimit } from './fruit';
import { frenzyOf, hasBud, isCarried, isFollower, type Owner } from './tree';

type ReadonlyRules = DeepReadonly<Rules>;

/** What decides the stats of a unit, besides its owner. */
export type UnitKind = DeepReadonly<Pick<Unit, 'type' | 'level' | 'infusion'>> & {
  /** Only for a beast. Without it, one counts as the smallest. */
  readonly beast?: { readonly size: number } | null;
  /** A second gift that lasts. */
  readonly second?: ElementType | null;
  /** Buds don't help copies. */
  readonly copy?: boolean;
  /** A giant of Walking Mountain. Everyone can see that, so it needs no bud. */
  readonly mountain?: boolean;
};

/** More enemies than can ever be on the road. */
const EVERYONE = 1_000;
/**
 * However strong a Tailwind is, nobody runs faster. Two of these together stay below the shortest
 * range in `TUNABLES`, so that nobody walks past an enemy.
 */
const TOP_SPEED = 960;
/** How far the pieces of a Magma Golem are behind each other. */
const PIECES_APART = 1_200;

interface Hits {
  /** What each enemy unit that was hit takes from all attacks together. */
  damage: Map<Unit, number>;
  embers: Map<Unit, NewEmbers>;
  /** How far each unit is pushed back. */
  pushes: Map<Unit, number>;
  baseDamage: number;
  baseEmbers: NewEmbers | undefined;
  /** What each target of a champion with a Tide Staff took. */
  staff: number[];
}

/**
 * What everyone can know about a unit: its stats, including how strong the champion is by now.
 * That only matters for the champion itself. The rules use `unitStats`, which adds the owner's hidden upgrades.
 */
export function combatStats(
  unit: UnitKind,
  strength: DeepReadonly<ChampionStrength>,
  rules: ReadonlyRules,
): CombatStats {
  if (!isGiant(unit.type)) return unitCombatStats(unit.type, unit, strength, rules);
  if (isSummon(unit.type)) {
    const { health, attack, attackInterval, range, speed, targets } =
      rules.ritual.summons[unit.type];
    return { health, attack, attackInterval, range, speed, targets };
  }
  // A beast takes the strength the champion had when it hatched, and multiplies that.
  const growth = unit.type === 'beast' ? unit.level - 1 : strength.growth;
  const { stats, ...added } = rules.champion;
  const raise = (value: number, growthPercent: number) =>
    Math.floor((value * (100 + growthPercent * growth)) / 100);
  const health = raise(stats.health, added.growthHealthPercent);
  const attack = raise(stats.attack, added.growthAttackPercent);
  if (unit.type === 'champion' || unit.type === 'smallGolem') {
    const shape = unit.type === 'champion' ? shapeOf(strength) : 'magmaGolem';
    if (shape === null) {
      const { lanceTargets } = rules.forms.mammothRider;
      const { spearRange } = rules.forms.thunderbird;
      const relic = strength.form?.type;
      return {
        ...stats,
        health,
        attack,
        range: relic === 'thunderbird' ? spearRange : stats.range,
        targets: relic === 'mammothRider' ? lanceTargets : stats.targets,
      };
    }
    const { healthPercent, attackPercent, range, speed } = rules.forms[shape];
    const part = unit.type === 'champion' ? 100 : rules.forms.magmaGolem.piecePercent;
    return {
      ...stats,
      range,
      speed,
      targets: shape === 'mammothRider' ? rules.forms.mammothRider.lanceTargets : stats.targets,
      health: Math.max(1, Math.floor((health * healthPercent * part) / 10_000)),
      attack: Math.max(1, Math.floor((attack * attackPercent * part) / 10_000)),
    };
  }
  const { healthPercents, attackPercents, biteReach } = rules.huts.beastNest;
  const size = (unit.beast?.size ?? 1) - 1;
  return {
    ...stats,
    health: Math.floor((health * (healthPercents[size] ?? 100)) / 100),
    attack: Math.floor((attack * (attackPercents[size] ?? 100)) / 100),
    range: biteReach,
    targets: EVERYONE,
  };
}

/** Every level multiplies health and damage again. Tricks and a Devotion can add to that. */
function unitCombatStats(
  type: UnitType,
  unit: UnitKind,
  strength: DeepReadonly<ChampionStrength>,
  rules: ReadonlyRules,
): DeepReadonly<CombatStats> {
  const { element, ...stats } = rules.units[type];
  const { riptideTargets } = rules.tricks;
  let { health, attack, targets } = stats;
  if (hasTrick(unit, strength, 'riptide', rules)) targets = Math.max(targets, riptideTargets);
  for (let reached = 1; reached < unit.level; reached++) {
    health = Math.floor((health * rules.levels.strengthPercent) / 100);
    attack = Math.floor((attack * rules.levels.strengthPercent) / 100);
  }
  if (isDevoted(strength, 'unbowed', element)) {
    health = Math.floor((health * (100 + rules.devotions.unbowedHealthPercent)) / 100);
  }
  if (unit.mountain === true) health *= rules.tree.mountainHealth;
  const { attackInterval, range, speed } = stats;
  return { health, attack, attackInterval, range, speed, targets };
}

export function championStats(strength: DeepReadonly<ChampionStrength>, rules: ReadonlyRules) {
  return combatStats({ type: 'champion', level: 1, infusion: null }, strength, rules);
}

/** As they really are, including what grew on the owner's tree. `marchSpeed` knows how fast they run. */
export function unitStats(
  unit: UnitKind,
  owner: Owner & DeepReadonly<{ champion: ChampionStrength }>,
  rules: ReadonlyRules,
): CombatStats {
  const stats = combatStats(unit, owner.champion, rules);
  const { type, copy = false } = unit;
  if (!hasBud(owner, 'thickHides') || !isFollower({ type, copy })) return stats;
  const percent = 100 + rules.tree.thickHidesPercent;
  return { ...stats, health: Math.floor((stats.health * percent) / 100) };
}

/** How far a unit moves in a tick. */
export function marchSpeed(
  unit: DeepReadonly<Unit>,
  owner: Owner & DeepReadonly<{ champion: ChampionStrength }>,
  rules: ReadonlyRules,
): number {
  const { speed: usual } = unitStats(unit, owner, rules);
  const faster = Math.floor((usual * (100 + rules.tree.tailwindPercent)) / 100);
  const speed = isCarried(unit, owner) ? Math.max(usual, Math.min(TOP_SPEED, faster)) : usual;
  return Math.ceil((speed * (100 - (unit.slowed?.percent ?? 0))) / 100);
}

/** Both sides choose targets before any damage lands, so units can kill each other. */
export function fight(
  { players: [a, b], clock }: Pick<SimState, 'players' | 'clock'>,
  rules: ReadonlyRules,
): void {
  const hitsOnB = attack(a, b, clock, rules);
  const hitsOnA = attack(b, a, clock, rules);
  applyHits(b, hitsOnB, rules);
  applyHits(a, hitsOnA, rules);
  // After all damage, so that nobody who fell stands up again.
  healByStaff(a, hitsOnB.staff, rules);
  healByStaff(b, hitsOnA.staff, rules);
  removeDead([a, b], rules);
}

/** Once a second, embers hurt whoever they burn on. That can be a castle. */
export function burnUnits({ players }: Pick<SimState, 'players'>, rules: ReadonlyRules): void {
  for (const player of players) {
    for (const unit of player.units) {
      if (unit.embers === null) continue;
      const { left, damage } = burn(unit.embers, rules);
      unit.embers = left;
      if (damage > 0) unit.health -= reduceByToughness(damage, unit, player, rules);
    }
    if (player.baseEmbers === null) continue;
    const { left, damage } = burn(player.baseEmbers, rules);
    player.baseEmbers = left;
    player.baseHealth = Math.max(0, player.baseHealth - damage);
  }
  removeDead(players, rules);
}

/**
 * Moves every unit that has nobody within reach, in front of it or behind it. Some also fly over the
 * enemy's front line, or walk past everyone.
 */
export function march(players: readonly [PlayerState, PlayerState], rules: ReadonlyRules): void {
  const [a, b] = players;
  // Both before anyone moves, so that the order of the players never matters.
  const [placesA, placesB] = [placesOf(a), placesOf(b)];
  marchUnits(a, b, placesB, rules);
  marchUnits(b, a, placesA, rules);
}

/**
 * Whom an attack hits, closest first, in front of the unit or behind it. Empty if nobody is in range, and
 * for those who never attack units. */
export function targetsOf<U extends DeepReadonly<Unit>>(
  { type, progress }: DeepReadonly<Pick<Unit, 'type' | 'progress'>>,
  { range, targets }: Pick<CombatStats, 'range' | 'targets'>,
  enemies: readonly U[],
): U[] {
  if (roleOf(type) !== 'fighter') return [];
  const away = (enemy: U) => Math.abs(LANE_LENGTH - progress - enemy.progress);
  return enemies
    .filter((enemy) => away(enemy) <= range)
    .sort((a, b) => away(a) - away(b))
    .slice(0, targets);
}

/**
 * Whom someone can strike at all. A Thunderbird flies too high for the units of a front line. Giants,
 * and everyone who fights from afar or flies, can reach it.
 */
export const reachable = <U extends DeepReadonly<Pick<Unit, 'high'>>>(
  type: CombatantType,
  enemies: readonly U[],
): readonly U[] => (isLow(type) ? enemies.filter(({ high }) => !high) : enemies);

const isLow = (type: CombatantType): boolean => !isGiant(type) && LINES[type] === 'front';

const placesOf = ({ units, champion }: PlayerState): Place[] =>
  units.map(({ id, type, progress, high }) => ({
    id,
    progress,
    high,
    line: lineOf(type, champion),
  }));

function attack(
  attacker: PlayerState,
  defender: PlayerState,
  clock: number,
  rules: ReadonlyRules,
): Hits {
  const hits: Hits = {
    damage: new Map(),
    embers: new Map(),
    pushes: new Map(),
    baseDamage: 0,
    baseEmbers: undefined,
    staff: [],
  };
  const struck: number[] = [];

  for (const unit of attacker.units) {
    // `mendFriends` has their turn.
    if (roleOf(unit.type) === 'healer' || unit.frozen > 0 || unit.transforming > 0) continue;
    if (unit.gust > 0) unit.gust -= 1;
    if (unit.ticksUntilAttack > 0) unit.ticksUntilAttack -= 1;
    if (unit.ticksUntilAttack > 0 || isSwooping(unit)) continue;

    const stats = unitStats(unit, attacker, rules);
    const targets = targetsOf(unit, stats, reachable(unit.type, defender.units));
    if (targets.length === 0 && LANE_LENGTH - unit.progress > stats.range) continue;
    const wild = 100 + frenzyOf(unit, attacker, rules);
    const hit = (percent: number) => rollDamage(attacker.rng, stats.attack, [percent, wild], rules);

    const ember = emberOf(unit, attacker.champion, rules);
    const heals = unit.type === 'champion' && attacker.champion.form?.type === 'tideShaman';

    if (targets.length > 0) {
      const pushes =
        hasTrick(unit, attacker.champion, 'whirlwind', rules) &&
        (unit.attacks + 1) % rules.tricks.whirlwindEvery === 0;
      for (const target of targets) {
        const damage = hit(counterPercent(unit.type, target.type, defender.champion, rules));
        addDamage(hits, target, damage);
        if (heals) hits.staff.push(damage);
        for (const one of thunderOf(unit, attacker, defender, rules)) {
          addDamage(hits, one, damage);
          struck.push(one.id);
        }
        if (ember) hits.embers.set(target, joinEmbers(hits.embers.get(target), ember));
        if (pushes && !isGiant(target.type)) {
          const push = (hits.pushes.get(target) ?? 0) + rules.tricks.whirlwindPush;
          hits.pushes.set(target, push);
        }
      }
    } else {
      const damage = hit(100);
      hits.baseDamage += damage;
      if (heals) hits.staff.push(damage);
      if (ember) hits.baseEmbers = joinEmbers(hits.baseEmbers, ember);
    }
    unit.ticksUntilAttack = nextAttack(unit, stats.attackInterval, attacker.champion, rules);
    unit.attacks += 1;
  }
  if (struck.length > 0) attacker.tree.lightning = { clock, struck };
  return hits;
}

function addDamage({ damage }: Hits, target: Unit, amount: number): void {
  damage.set(target, (damage.get(target) ?? 0) + amount);
}

/** Counts a hit, and returns the enemies that lightning strikes because of it. */
function thunderOf(
  unit: Unit,
  { tree }: PlayerState,
  { units }: PlayerState,
  rules: ReadonlyRules,
): Unit[] {
  if (!hasBud({ tree }, 'thunder') || !isFollower(unit)) return [];
  tree.hits += 1;
  if (tree.hits % rules.tree.thunderEvery !== 0) return [];
  const away = ({ progress }: Unit) => Math.abs(LANE_LENGTH - unit.progress - progress);
  return [...units].sort((x, y) => away(x) - away(y)).slice(0, rules.tree.thunderTargets);
}

export function findChampion<U extends DeepReadonly<Unit>>(units: readonly U[]): U | undefined {
  return units.find((unit) => unit.type === 'champion');
}

/** Damage against a target, as a percentage of normal. `null` is a base. */
export function counterPercent(
  attacker: CombatantType,
  target: CombatantType | null,
  /** Of the target's owner. */
  strength: DeepReadonly<ChampionStrength>,
  rules: ReadonlyRules,
): number {
  if (isGiant(attacker) || target === null) return 100;
  return counterFactor(rules.units[attacker].element, target, strength, rules);
}

/** The same for anything of this element, such as a hut. */
export function counterFactor(
  element: ElementType,
  target: CombatantType,
  strength: DeepReadonly<ChampionStrength>,
  rules: ReadonlyRules,
): number {
  if (isGiant(target)) return 100;
  const beaten = rules.units[target].element;
  if (BEATS[element] !== beaten || isDevoted(strength, 'unbowed', beaten)) return 100;
  return rules.counterPercent;
}

/** Damage of one hit, including luck. Every percentage multiplies it, and 100 changes nothing. */
export function rollDamage(
  rng: RngState,
  attack: number,
  percents: readonly [number, number],
  rules: ReadonlyRules,
): number {
  const variance = rules.damageVariancePercent;
  const luck = 100 - variance + nextInt(rng, 2 * variance + 1);
  const [a, b] = percents;
  return Math.max(1, Math.floor((attack * a * b * luck) / 1_000_000));
}

/** Embers and pushes come after the hits. Whoever died is still there. */
function applyHits(defender: PlayerState, hits: Hits, rules: ReadonlyRules): void {
  defender.baseHealth = Math.max(0, defender.baseHealth - hits.baseDamage);
  if (hits.baseEmbers) {
    defender.baseEmbers = addEmbers(defender.baseEmbers, hits.baseEmbers, rules);
  }
  for (const [target, damage] of hits.damage) {
    target.health -= reduceByToughness(damage, target, defender, rules);
  }
  for (const [target, added] of hits.embers) {
    target.embers = addEmbers(target.embers, added, rules);
  }
  // Last, because a unit's position decides who protects it.
  for (const [target, distance] of hits.pushes) {
    pushBack(target, distance);
  }
}

/** What is left of the damage to a unit that is Rooted, or near a Living Wall. */
export function reduceByToughness(
  damage: number,
  unit: Unit,
  { units, champion }: PlayerState,
  rules: ReadonlyRules,
): number {
  // Nothing touches a champion while it takes its form.
  if (unit.transforming > 0) return 0;
  const less = (amount: number, percent: number) => Math.ceil((amount * (100 - percent)) / 100);
  const own = less(damage, rootedPercent(unit, champion, rules));
  return isWalled(unit, units, rules) ? less(own, rules.tricks.livingWallPercent) : own;
}

/**
 * Removes everyone who has fallen. Some explode, which can make others fall, on both sides. So this
 * goes on until nobody does. Each round looks at both sides first, so their order never matters.
 */
export function removeDead(
  players: readonly [PlayerState, PlayerState],
  rules: ReadonlyRules,
): void {
  const [a, b] = players;
  for (;;) {
    holdUp(a);
    holdUp(b);
    const [fallenA, fallenB] = [countFallen(a), countFallen(b)];
    const blastsOnB = removeFallen(a, rules);
    const blastsOnA = removeFallen(b, rules);
    takeSpoils(a, fallenB, rules);
    takeSpoils(b, fallenA, rules);
    hurryLodges(a, fallenB, rules);
    hurryLodges(b, fallenA, rules);
    if (blastsOnA.length === 0 && blastsOnB.length === 0) return;
    explode(a, blastsOnA, rules);
    explode(b, blastsOnB, rules);
  }
}

const countFallen = ({ units }: PlayerState): number =>
  units.filter(({ health }) => health <= 0).length;

/** What the enemies who fell bring to whoever has that bud. */
function takeSpoils({ tree, resources }: PlayerState, fallen: number, rules: ReadonlyRules): void {
  if (hasBud({ tree }, 'spoils')) {
    resources[BUDS.spoils.element] += fallen * rules.tree.spoilsAmount;
  }
}

/** Bloodlust: every enemy who falls brings the next units closer. */
function hurryLodges({ tree, buildings }: PlayerState, fallen: number, rules: ReadonlyRules): void {
  if (fallen === 0 || !hasBud({ tree }, 'bloodlust')) return;
  for (const building of buildings) {
    if (building === null || !isLodge(building)) continue;
    const sooner = building.ticksUntilDone - fallen * rules.tree.bloodlustTicks;
    building.ticksUntilDone = Math.max(0, sooner);
  }
}

interface Blast {
  /** As progress of the unit that exploded. */
  at: number;
  damage: number;
}

/** Hurts everyone near these explosions of the enemy. */
function explode(player: PlayerState, blasts: readonly Blast[], rules: ReadonlyRules): void {
  for (const unit of player.units) {
    const damage = blasts
      .filter(({ at }) => Math.abs(LANE_LENGTH - at - unit.progress) <= rules.tricks.nearby)
      .reduce((sum, blast) => sum + blast.damage, 0);
    if (damage > 0) unit.health -= reduceByToughness(damage, unit, player, rules);
  }
}

/**
 * Returns the explosions this causes.
 * Only call this after a tick's spawn phase, which counts down the champion's return.
 */
function removeFallen(player: PlayerState, rules: ReadonlyRules): Blast[] {
  if (player.units.every((unit) => unit.health > 0)) return [];
  const { champion } = player;
  const isChampion = ({ type }: Unit) => type === 'champion' || type === 'smallGolem';
  const wasThere = player.units.some(isChampion);
  const pieces = player.units.flatMap((unit) => breakApart(unit, player, rules));
  const blasts = player.units
    .filter((unit) => unit.health <= 0 && hasTrick(unit, champion, 'lastBlaze', rules))
    .map((unit) => {
      const { attack } = unitStats(unit, player, rules);
      const damage = Math.floor((attack * rules.tricks.lastBlazePercent) / 100);
      return { at: unit.progress, damage };
    });
  player.units = player.units.flatMap((unit) => {
    if (unit.health > 0) return [unit];
    const risen = riseAgain(unit, player, rules);
    return risen === null ? [] : [risen];
  });
  player.units.push(...pieces);
  if (wasThere && !player.units.some(isChampion)) {
    // One less, because the next tick already counts.
    champion.ticksUntilReturn = rules.champion.returnTicks - 1;
  }
  return blasts;
}

/** A Magma Golem that falls breaks into smaller ones, which fight on where it stood. */
function breakApart(unit: Unit, player: PlayerState, rules: ReadonlyRules): Unit[] {
  if (unit.health > 0 || unit.type !== 'champion') return [];
  if (shapeOf(player.champion) !== 'magmaGolem') return [];
  const type = 'smallGolem';
  const { health } = unitStats({ type, level: 1, infusion: null }, player, rules);
  return Array.from({ length: rules.forms.magmaGolem.pieces }, (_, i) => {
    const id = player.nextUnitId;
    player.nextUnitId += 1;
    return {
      ...unit,
      ...createEffects(rules),
      id,
      type,
      health,
      progress: Math.max(0, unit.progress - i * PIECES_APART),
      // They don't all strike at once.
      ticksUntilAttack: 10 + i * 5,
      attacks: 0,
    };
  });
}

/** Return of the Tide: one of so many who fall stands up again, as someone new. */
function riseAgain(unit: Unit, player: PlayerState, rules: ReadonlyRules): Unit | null {
  const { tree } = player;
  if (!hasBud({ tree }, 'returnOfTheTide') || !isFollower(unit) || unit.risen) return null;
  tree.fallen += 1;
  if (tree.fallen % rules.tree.returnEvery !== 0) return null;
  const { health, attackInterval } = unitStats(unit, player, rules);
  const id = player.nextUnitId;
  player.nextUnitId += 1;
  return {
    ...unit,
    id,
    health: Math.max(1, Math.floor((health * rules.tree.returnPercent) / 100)),
    ticksUntilAttack: attackInterval,
    // It has fought before, so no Tailwind carries it, and it doesn't fly a second time.
    attacks: Math.max(1, unit.attacks),
    swoop: unit.swoop && { ...unit.swoop, ticksLeft: 0 },
    landsIn: null,
    risen: true,
    ...createEffects(rules),
    second: unit.second,
  };
}

function marchUnits(
  player: PlayerState,
  foe: PlayerState,
  enemies: readonly Place[],
  rules: ReadonlyRules,
): void {
  const isFront = ({ type }: Unit) => lineOf(type, player.champion) === 'front';
  // The front goes first, so that the others keep an exact distance.
  const frontLine = player.units.filter(isFront);
  const others = player.units.filter((unit) => !isFront(unit));
  for (const unit of [...frontLine, ...others]) {
    if (unit.frozen > 0 || unit.transforming > 0) continue;
    const { range } = unitStats(unit, player, rules);
    if (swoop(unit, range, enemies, rules)) {
      unit.stood = 0;
      rest(unit, rules);
      continue;
    }
    const { progress } = unit;
    const isBusy =
      LANE_LENGTH - progress <= range ||
      (roleOf(unit.type) !== 'breaker' &&
        enemies.some(
          ({ progress: at, high }) =>
            Math.abs(LANE_LENGTH - progress - at) <= range && !(high && isLow(unit.type)),
        ));
    if (isBusy) {
      stand(unit, rules);
      continue;
    }
    rest(unit, rules);
    const next = Math.min(progress + marchSpeed(unit, player, rules), wallLimit(foe, progress));
    // Nobody walks back to their line.
    unit.progress = Math.max(
      progress,
      Math.min(next, placeInLine(unit, lineOf(unit.type, player.champion), frontLine, rules)),
    );
    if (unit.progress > progress) unit.stood = 0;
  }
  for (const unit of player.units) wearOff(unit);
}

/** How far a unit may walk without leaving its line behind. */
function placeInLine(
  { progress }: DeepReadonly<Unit>,
  line: Line,
  frontLine: readonly DeepReadonly<Unit>[],
  { lines }: ReadonlyRules,
): number {
  if (line === 'front' || line === 'none') return Infinity;
  // Not those far ahead, or someone who charges would drag the others with them.
  const near = frontLine
    .map((one) => one.progress)
    .filter((at) => at >= progress && at - progress < lines.follow);
  return near.length === 0 ? Infinity : Math.max(...near) - lines[line];
}
