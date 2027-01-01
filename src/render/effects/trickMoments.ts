import {
  combatStats,
  type DeepReadonly,
  hasTrick,
  isWalled,
  LANE_LENGTH,
  type PlayerId,
  type Rules,
  isGiant,
} from '../../sim';
import { attackBy, type Moment, type Snapshot } from './moments';

/** Only a champion's strength would matter. */
const NOBODY = { growth: 0, powers: [] };

/** A trick of a unit at work. Units are named by their id. */
export type TrickMoment =
  /** It fell and exploded. `reached` are the enemies close enough. */
  | { kind: 'lastBlaze'; player: PlayerId; id: number; reached: number[] }
  /** An attack, with its targets closest first. Twin Blades only names the targets it adds. */
  | {
      kind: 'twinBlades' | 'whirlwind' | 'riptide';
      player: PlayerId;
      id: number;
      targets: number[];
    }
  /** Something that happens to this unit. */
  | { kind: 'stoneSkin' | 'livingWall'; player: PlayerId; id: number };

/**
 * Adds the tricks to what happened in a tick. Some take the place of an ordinary moment: Last Blaze
 * of a death, and Whirlwind of a shot. Burning lasts, so the view says who burns.
 */
export function withTricks(
  moments: readonly Moment[],
  before: readonly [Snapshot, Snapshot],
  after: readonly [Snapshot, Snapshot],
  rules: DeepReadonly<Rules>,
): (Moment | TrickMoment)[] {
  return moments.flatMap((moment): (Moment | TrickMoment)[] => {
    if (moment.kind === 'use') return [moment];
    const { kind, player, id } = moment;
    const other = player === 0 ? 1 : 0;
    const { units, strength } = before[player];
    const unit = units.find((one) => one.id === id);
    if (unit === undefined) return [moment];

    if (kind === 'death') {
      if (!hasTrick(unit, strength, 'lastBlaze', rules)) return [moment];
      const reached = before[other].units
        .filter(
          ({ progress }) => Math.abs(LANE_LENGTH - progress - unit.progress) <= rules.tricks.nearby,
        )
        .map((one) => one.id);
      return [{ kind: 'lastBlaze', player, id, reached }];
    }
    if (kind === 'hit') {
      if (!isWalled(unit, units, rules)) return [moment];
      return [moment, { kind: 'livingWall', player, id }];
    }

    const { targets, type } = moment;
    // Tricks only work against units, not against the castle.
    if (targets.length === 0 || isGiant(type)) return [moment];
    const struck = before[other].units.filter((one) => targets.includes(one.id));
    const shielded = struck.filter((one) =>
      hasTrick(one, before[other].strength, 'stoneSkin', rules),
    );
    // Without the gift, an attack hits this many.
    const usual = combatStats({ ...unit, infusion: null }, NOBODY, rules).targets;
    const added = hasTrick(unit, strength, 'twinBlades', rules) ? targets.slice(usual) : [];
    const attacks = after[player].units.find((one) => one.id === id)?.attacks ?? 0;
    const whirls =
      hasTrick(unit, strength, 'whirlwind', rules) && attacks % rules.tricks.whirlwindEvery === 0;
    const attack = { player, id, targets };
    return [
      whirls ? { kind: 'whirlwind' as const, ...attack } : moment,
      ...(added.length > 0
        ? [{ kind: 'twinBlades' as const, player, id, targets: [...added] }]
        : []),
      ...(hasTrick(unit, strength, 'riptide', rules)
        ? [{ kind: 'riptide' as const, ...attack }]
        : []),
      ...shielded.map(
        (one) => ({ kind: 'stoneSkin' as const, player: other, id: one.id }) as const,
      ),
    ];
  });
}

/**
 * What everyone who throws will do in this many ticks, if nothing changes until then. Their blades
 * leave early, so that they arrive together with the damage.
 */
export function throwsAhead(
  now: readonly [Snapshot, Snapshot],
  ticks: number,
  rules: DeepReadonly<Rules>,
): (Moment | TrickMoment)[] {
  const ready = ([0, 1] as const).flatMap((player) =>
    now[player].units
      .filter((unit) => unit.type === 'ranged' && unit.ticksUntilAttack === ticks)
      .flatMap((unit) => attackBy(player, unit, now, rules) ?? []),
  );
  if (ready.length === 0) return [];
  const next = ({ units, ...rest }: Snapshot): Snapshot => ({
    ...rest,
    units: units.map((unit) => ({ ...unit, attacks: unit.attacks + 1 })),
  });
  return withTricks(ready, now, [next(now[0]), next(now[1])], rules);
}

/** A part of the lane, as progress from a player's castle. */
export interface Span {
  from: number;
  to: number;
}

/** What several Living Walls protect together. They don't add up, so those that overlap are one. */
export function wallSpans(bearers: readonly number[], nearby: number): Span[] {
  const spans: Span[] = [];
  for (const progress of [...bearers].sort((a, b) => a - b)) {
    const from = Math.max(0, progress - nearby);
    const to = Math.min(LANE_LENGTH, progress + nearby);
    const last = spans.at(-1);
    if (last !== undefined && from <= last.to) last.to = to;
    else spans.push({ from, to });
  }
  return spans;
}
