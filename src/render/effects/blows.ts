import {
  BEATS,
  type CombatantType,
  combatStats,
  type DeepReadonly,
  type ElementType,
  foesNear,
  hutReach,
  inBreath,
  isDevoted,
  isGiant,
  isSummon,
  LANE_LENGTH,
  ORDERS,
  PLOT_PLACES,
  type PlayerId,
  type Rules,
  spotDamage,
  TICK_RATE,
} from '../../sim';
import type { Moment, Snapshot } from './moments';

/** From the smallest to the largest. */
export const BLOW_SIZES = ['normal', 'double', 'huge'] as const;
export type BlowSize = (typeof BLOW_SIZES)[number];
/** What it sounds like: an element if it beats another one, gold for champions and all that is huge. */
export type BlowTone = ElementType | 'gold' | 'plain';

/** What one unit or castle lost in a tick, from everything that hit it together. */
export interface Blow {
  /** Whose unit or castle was hit. */
  player: PlayerId;
  /** `null` is the castle. */
  id: number | null;
  type: CombatantType | null;
  /** Never more than what was left. */
  damage: number;
  size: BlowSize;
  tone: BlowTone;
  /** What did most of the damage. Null for champions, beasts and whatever has no element. */
  element: ElementType | null;
  /** It fell. */
  fatal: boolean;
  /** Thrown towards its own castle, or towards the enemy's if it was hit from behind. */
  away: 1 | -1;
}

interface Cause {
  size: BlowSize;
  tone: BlowTone;
  element: ElementType | null;
  /** About how much damage it did, to know what mattered most. */
  weight: number;
  away?: 1 | -1;
}

type Unit = Snapshot['units'][number];

/** Compares two ticks, and finds out from `moments` and the huts what did the damage. */
export function blowsOf(
  before: readonly [Snapshot, Snapshot],
  after: readonly [Snapshot, Snapshot],
  moments: readonly Moment[],
  rules: DeepReadonly<Rules>,
): Blow[] {
  return ([0, 1] as const).flatMap((player) => {
    const causes = causesOn(player, before, after, moments, rules);
    const left = new Map(after[player].units.map(({ id, health }) => [id, health]));
    const blows = before[player].units.flatMap(({ id, type, health }): Blow[] => {
      const damage = health - Math.max(0, left.get(id) ?? 0);
      if (damage <= 0) return [];
      return [{ player, id, type, damage, fatal: !left.has(id), ...judge(causes.get(id) ?? []) }];
    });
    const damage = before[player].baseHealth - after[player].baseHealth;
    if (damage > 0) {
      const fatal = after[player].baseHealth <= 0;
      blows.push({ player, id: null, type: null, damage, fatal, ...judge(causes.get(null) ?? []) });
    }
    return blows;
  });
}

/** Anything huge decides at once. Otherwise, a blow is double if at least half of it was. */
function judge(causes: readonly Cause[]): Pick<Blow, 'size' | 'tone' | 'element' | 'away'> {
  const sum = (size: BlowSize) =>
    causes.reduce((all, cause) => all + (cause.size === size ? cause.weight : 0), 0);
  const isHuge = causes.some(({ size }) => size === 'huge');
  const size = isHuge
    ? 'huge'
    : sum('double') > 0 && sum('double') >= sum('normal')
      ? 'double'
      : 'normal';
  const [main] = causes.filter((cause) => cause.size === size).sort((a, b) => b.weight - a.weight);
  const { tone = 'plain', element = null, away = 1 } = main ?? {};
  return { size, tone, element, away };
}

function causesOn(
  player: PlayerId,
  before: readonly [Snapshot, Snapshot],
  after: readonly [Snapshot, Snapshot],
  moments: readonly Moment[],
  rules: DeepReadonly<Rules>,
): Map<number | null, Cause[]> {
  const other = player === 0 ? 1 : 0;
  const [attacker, victim] = [before[other], before[player]];
  const causes = new Map<number | null, Cause[]>();
  const add = (id: number | null, cause: Cause) => {
    causes.set(id, [...(causes.get(id) ?? []), cause]);
  };
  const units = new Map(victim.units.map((unit) => [unit.id, unit]));
  const fighters = new Map(attacker.units.map((unit) => [unit.id, unit]));
  /** Whether this element does more damage to this unit. */
  const beats = (element: ElementType, { type }: Unit): boolean => {
    if (isGiant(type)) return false;
    const beaten = rules.units[type].element;
    return BEATS[element] === beaten && !isDevoted(victim.strength, 'unbowed', beaten);
  };
  const byElement = (element: ElementType, unit: Unit, weight: number): Cause =>
    beats(element, unit)
      ? { size: 'double', tone: element, element, weight: (weight * rules.counterPercent) / 100 }
      : { size: 'normal', tone: 'plain', element, weight };
  const huge = (weight: number, element: ElementType | null): Cause => ({
    size: 'huge',
    tone: 'gold',
    element,
    weight,
  });

  for (const moment of moments) {
    if (moment.player !== other) continue;
    if (moment.kind === 'attack') {
      const fighter = fighters.get(moment.id);
      if (fighter === undefined) continue;
      const { type } = fighter;
      const { attack } = combatStats(fighter, attacker.strength, rules);
      const element = isGiant(type) ? null : rules.units[type].element;
      const plain: Cause = { size: 'normal', tone: 'plain', element, weight: attack };
      const own: Cause | null =
        type === 'beast' || isSummon(type)
          ? huge(attack, null)
          : type === 'champion'
            ? { ...plain, size: 'double', tone: 'gold' }
            : null;
      if (moment.targets.length === 0) add(null, own ?? plain);
      for (const id of moment.targets) {
        const unit = units.get(id);
        if (unit === undefined) continue;
        const cause = own ?? (element === null ? plain : byElement(element, unit, attack));
        const isBehind = fighter.progress > LANE_LENGTH - unit.progress;
        add(id, { ...cause, away: isBehind ? -1 : 1 });
      }
    } else if (moment.kind === 'use' && moment.ability !== 'sacredSprings') {
      const spot = attacker.spots.find((one) => ORDERS[one.element] === moment.ability);
      const weight = spot ? spotDamage(spot.element, attacker.strength, rules) : 0;
      for (const id of moment.touched) {
        const at = LANE_LENGTH - (units.get(id)?.progress ?? 0);
        const element = spot?.element ?? null;
        add(id, { ...huge(weight, element), away: at >= moment.progress ? 1 : -1 });
      }
    }
  }

  const isNew = before[0].clock !== after[0].clock;
  if (!isNew) return causes;
  const now = new Map(after[other].units.map((unit) => [unit.id, unit]));
  for (const { id: worm, type, progress: place } of after[other].units) {
    if (type !== 'sandWorm' || fighters.has(worm)) continue;
    const { burstReach, burstDamage } = rules.ritual;
    for (const { id, progress } of victim.units) {
      const at = LANE_LENGTH - progress;
      if (Math.abs(at - place) <= burstReach) add(id, huge(burstDamage, 'earth'));
    }
  }
  for (const beast of attacker.units) {
    const waits = now.get(beast.id)?.beast?.ticksUntilBreath ?? 0;
    if (beast.beast === null || waits <= beast.beast.ticksUntilBreath) continue;
    for (const { id, health } of inBreath(beast, victim.units, rules)) add(id, huge(health, null));
  }
  const ember: Cause = { size: 'normal', tone: 'plain', element: 'fire', weight: 1 };
  const burns = (embers: Unit['embers']) =>
    embers !== null && (embers.ticksLeft - 1) % TICK_RATE === 0;
  for (const { id, embers } of victim.units) if (burns(embers)) add(id, ember);
  for (const { type, slot, stage, struck, longArms } of after[other].huts) {
    const { element } = rules.huts[type];
    const was = attacker.huts.find((hut) => hut.slot === slot && hut.type === type);
    const reached = () =>
      foesNear(hutReach(type, longArms, rules), slot, attacker.units, victim.units);
    if (type === 'thunderhead') {
      for (const id of struck) if (was?.struck.includes(id) !== true) add(id, huge(1, element));
    } else if (type === 'sleepingGiant' && stage > Math.max(1, was?.stage ?? 0)) {
      const place = PLOT_PLACES[slot] ?? 0;
      for (const { id, progress } of reached()) {
        add(id, { ...huge(1, element), away: LANE_LENGTH - progress >= place ? 1 : -1 });
      }
    } else if (type === 'watchfire' && after[other].clock % TICK_RATE === 0) {
      const [target] = reached();
      const { percent } = rules.huts.watchfire;
      if (target) add(target.id, byElement(element, target, (target.health * percent) / 100));
    }
  }
  return causes;
}
