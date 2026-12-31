import { counterFactor, unitStats } from './combat';
import type { HutType } from './data/huts';
import type { Rules } from './data/rules';
import type { DeepReadonly, Hut, PlayerState, Unit } from './state';

/** What a hut knows when it acts, and how it changes the match. */
export interface HutTurn {
  hut: Hut;
  slot: number;
  /** Where it stands, as distance from its owner's castle. */
  at: number;
  owner: PlayerState;
  enemy: DeepReadonly<PlayerState>;
  /** Enemies on its stretch of road, closest to the hut first. Empty for a village hut. */
  near: readonly Unit[];
  /** More than 100 with a helper, for huts that then do more. */
  power: number;
  rules: DeepReadonly<Rules>;
  /**
   * Notes damage to an enemy. It lands after every hut of both players has had its turn, so their
   * order never matters. Never change the enemy directly.
   */
  hurt: (unit: Unit, damage: number) => void;
}

export interface HutBehaviour {
  /** Once a second. */
  everySecond?: (turn: HutTurn) => void;
  /** When its timer has run out. It starts again if this returns `true`, and waits otherwise. */
  act?: (turn: HutTurn) => boolean;
}

/** What each hut does. Everything else about huts is in `huts.ts`. */
export const HUT_BEHAVIOUR: Readonly<Record<HutType, HutBehaviour>> = {
  watchfire: {
    everySecond: (turn) => {
      const { near, rules, enemy, hurt } = turn;
      const [target] = near;
      if (target === undefined) return;
      const { element, percent, giantPercent } = rules.huts.watchfire;
      const counter = counterFactor(element, target.type, enemy.champion, rules);
      hurt(target, share(turn, target, (percent * counter) / 100, giantPercent));
    },
  },
};

/** A part of an enemy's full health, which is less for giants. */
function share(
  { enemy, power, rules }: HutTurn,
  unit: Unit,
  percent: number,
  giantPercent: number,
): number {
  const { health: full } = unitStats(unit, enemy, rules);
  const giant = unit.type === 'champion' ? giantPercent : 100;
  return Math.max(1, Math.floor((full * percent * power * giant) / 1_000_000));
}
