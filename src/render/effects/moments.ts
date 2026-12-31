import { type CombatantType, combatStats, type DeepReadonly, LANE_LENGTH } from '../../sim';
import { showOf } from './abilityShows';
import type { ChampionStrength, PlayerId, PlayerView, Power, Rules } from '../../sim';

/** Something in the battle that deserves an effect. Units are named by their id. */
export type Moment =
  | { kind: 'attack'; player: PlayerId; id: number; type: CombatantType; target: number | 'base' }
  | { kind: 'hit'; player: PlayerId; id: number; type: CombatantType }
  | { kind: 'death'; player: PlayerId; id: number; type: CombatantType }
  | Use;

/** A power of a champion at work: an ability, or getting back up. */
export interface Use {
  kind: 'use';
  player: PlayerId;
  /** The champion. */
  id: number;
  type: 'champion';
  ability: Power;
  progress: number;
  /** The enemies that were hit, the own units that were healed, or the champion itself. */
  touched: number[];
}

type Unit = PlayerView['own']['units'][number];

/** What one side looked like after a tick. A copy, because the state changes in place. */
export interface Snapshot {
  units: Unit[];
  strength: ChampionStrength;
  /** When each ability was last used, and when the champion got back up. */
  uses: { type: Power; lastUsed: number | null }[];
}

type Both<T> = readonly [T, T];

export function snapshot({ own, enemy }: PlayerView): Both<Snapshot> {
  const copy = (
    units: readonly Unit[],
    { growth, passives, risenAt }: PlayerView['enemy']['champion'],
    abilities: PlayerView['enemy']['abilities'],
  ) => ({
    units: units.map((unit) => ({ ...unit })),
    strength: { growth, passives: [...passives] },
    uses: [
      ...abilities.map(({ type, lastUsed }) => ({ type, lastUsed })),
      { type: 'unbroken' as const, lastUsed: risenAt },
    ],
  });
  return [
    copy(own.units, own.champion, own.champion.abilities),
    copy(enemy.units, enemy.champion, enemy.abilities),
  ];
}

/** What happened in one tick, by comparing it with the one before. Abilities come first, deaths last. */
export function battleMoments(
  before: Both<Snapshot>,
  after: Both<Snapshot>,
  rules: DeepReadonly<Rules>,
): Moment[] {
  const attacks: Moment[] = [];
  const hits: Moment[] = [];
  const deaths: Moment[] = [];
  for (const player of [0, 1] as const) {
    const known = new Map(before[player].units.map((unit) => [unit.id, unit]));
    const { strength } = before[player];
    // Everyone attacks the closest enemy, which is the one furthest along the road.
    const target = front(before[player === 0 ? 1 : 0].units);

    for (const { id, type, health, ticksUntilAttack } of after[player].units) {
      const old = known.get(id);
      known.delete(id);
      if (old === undefined) continue;
      if (health < old.health) hits.push({ kind: 'hit', player, id, type });
      // The countdown only jumps up when the unit attacks.
      if (ticksUntilAttack <= old.ticksUntilAttack) continue;
      const { range } = combatStats(type, strength, rules);
      const reaches = target !== undefined && LANE_LENGTH - old.progress - target.progress <= range;
      attacks.push({ kind: 'attack', player, id, type, target: reaches ? target.id : 'base' });
    }
    for (const { id, type } of known.values()) deaths.push({ kind: 'death', player, id, type });
  }
  return [...abilityUses(before, after, rules), ...attacks, ...hits, ...deaths];
}

function abilityUses(
  before: Both<Snapshot>,
  after: Both<Snapshot>,
  rules: DeepReadonly<Rules>,
): Use[] {
  const uses: Use[] = [];
  for (const player of [0, 1] as const) {
    const champion = before[player].units.find(({ type }) => type === 'champion');
    if (champion === undefined) continue;
    const { id, progress } = champion;
    for (const { type: ability, lastUsed } of after[player].uses) {
      const show = showOf(ability);
      if (show === undefined || lastUsed === null) continue;
      const known = before[player].uses.find(({ type }) => type === ability);
      if (known?.lastUsed === lastUsed) continue;
      const other = player === 0 ? 1 : 0;
      const strikes = show.touches === 'enemies';
      const near = before[strikes ? other : player].units.filter((unit) => {
        if (show.touches === 'itself') return unit.id === id;
        const at = strikes ? LANE_LENGTH - unit.progress : unit.progress;
        return Math.abs(at - progress) <= rules.abilities.range && (strikes || unit.id !== id);
      });
      const touched = near.map((unit) => unit.id);
      uses.push({ kind: 'use', player, id, type: 'champion', ability, progress, touched });
    }
  }
  return uses;
}

function front(units: readonly Unit[]): Unit | undefined {
  return units.reduce<Unit | undefined>(
    (best, unit) => (best === undefined || unit.progress > best.progress ? unit : best),
    undefined,
  );
}
