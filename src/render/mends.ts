import {
  type DeepReadonly,
  isGiant,
  mostWounded,
  type PlayerId,
  type PlayerView,
  roleOf,
  type Rules,
  unitStats,
} from '../sim';
import { ownersOf } from './budMoments';

type Unit = PlayerView['own']['units'][number];

/** A healer that just helped a friend. Units are named by their id. */
export interface Mend {
  player: PlayerId;
  healer: number;
  friend: number;
  amount: number;
}

/** A copy of everyone on the road, because the state changes in place. */
export type Patients = readonly [Unit[], Unit[]];

export function patientsIn({ own, enemy }: PlayerView): Patients {
  const copy = (units: readonly Unit[]) => units.map((unit) => ({ ...unit }));
  return [copy(own.units), copy(enemy.units)];
}

/** Who healed whom in the last tick. */
export function mendsIn(before: Patients, view: PlayerView, rules: DeepReadonly<Rules>): Mend[] {
  const owners = ownersOf(view);
  return ([0, 1] as const).flatMap((player) => {
    const { units, champion } = player === 0 ? view.own : view.enemy;
    const owner = { ...owners[player], champion };
    const old = new Map(before[player].map((unit) => [unit.id, unit]));
    return units.flatMap((unit): Mend[] => {
      const healer = old.get(unit.id);
      if (healer && unit.type === 'champion' && champion.form?.type === 'tideShaman') {
        return staffMend(player, healer, unit, old, units, rules);
      }
      if (healer === undefined || roleOf(unit.type) !== 'healer') return [];
      // The countdown only jumps up when it heals.
      if (unit.ticksUntilAttack <= healer.ticksUntilAttack) return [];
      const friend = mostWounded(healer, before[player], owner, rules);
      if (friend === null) return [];
      const { health: full } = unitStats(friend, owner, rules);
      const amount = Math.min(full - friend.health, rules.units.spiritHealer.attack);
      return [{ player, healer: unit.id, friend: friend.id, amount }];
    });
  });
}

/** Whom the hit of a Tide Staff helped: a friend nearby who has more health than before. */
function staffMend(
  player: PlayerId,
  before: Unit,
  now: Unit,
  old: ReadonlyMap<number, Unit>,
  units: readonly Unit[],
  rules: DeepReadonly<Rules>,
): Mend[] {
  if (now.ticksUntilAttack <= before.ticksUntilAttack) return [];
  const { staffReach } = rules.forms.tideShaman;
  let best: Mend | null = null;
  for (const { id, type, progress, health } of units) {
    if (isGiant(type) || Math.abs(progress - now.progress) > staffReach) continue;
    const amount = health - (old.get(id)?.health ?? health);
    if (amount > (best?.amount ?? 0)) best = { player, healer: now.id, friend: id, amount };
  }
  return best === null ? [] : [best];
}
