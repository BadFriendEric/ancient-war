import { counterFactor, type UnitKind, unitStats } from './combat';
import { isLodge } from './buildings';
import { beastSize, CLOUD, giantAwakeTicks, type HutType, LARGEST_BEAST } from './data/huts';
import { neighboursOf } from './data/plots';
import { GIFTS } from './data/tricks';
import type { Rules } from './data/rules';
import { isGiant } from './data/units';
import { type Arrival, entrance } from './spawn';
import { frontOf } from './swoop';
import { LANE_LENGTH, TICK_RATE } from './constants';
import { lend } from './tricks';
import type { DeepReadonly, Hut, PlayerState, Unit } from './state';

/** What a hut knows when it acts, and how it changes the match. */
export interface HutTurn {
  hut: Hut;
  slot: number;
  /** Where it stands, as distance from its owner's castle. */
  at: number;
  owner: PlayerState;
  /** Never change it directly. Use `hurt` and `push`. */
  enemy: PlayerState;
  /** Enemies on its stretch of road, closest to the hut first. Empty for a village hut. */
  near: readonly Unit[];
  /** Your own units there, but no champion or beast. */
  friends: readonly Unit[];
  /** The same with them. */
  allies: readonly Unit[];
  /** More than 100 with a helper, for huts that then do more. */
  power: number;
  rules: DeepReadonly<Rules>;
  /**
   * Notes damage to an enemy. It lands after every hut of both players has had its turn, so their
   * order never matters. Never change the enemy directly.
   */
  hurt: (unit: Unit, damage: number) => void;
  /** Sends a unit of yours onto the road, also once every hut has had its turn. */
  send: (unit: UnitKind, arrival?: Arrival) => void;
  /** Leaves embers on an enemy, after all damage. */
  ignite: (unit: Unit, count: number) => void;
  /** Makes an enemy walk slower, also after that. Never champions and beasts. */
  slow: (unit: Unit, percent: number, ticks: number) => void;
  /** Throws an enemy back along the road, after all damage. Never moves champions and beasts. */
  push: (unit: Unit, distance: number) => void;
}

export interface HutBehaviour {
  /** Once a second. */
  everySecond?: (turn: HutTurn) => void;
  /**
   * When its timer has run out. It starts again if this returns `true`, or runs for this many ticks,
   * and waits otherwise.
   */
  act?: (turn: HutTurn) => boolean | number;
  /** On every tick while it is awake, after that time has counted down by one. */
  whileAwake?: (turn: HutTurn) => void;
  /** Whether its owner can also let it act now. Without this, it only acts by itself. */
  isReady?: (
    hut: DeepReadonly<Hut>,
    near: readonly DeepReadonly<Unit>[],
    /** Every enemy on the road. */
    enemies: readonly DeepReadonly<Unit>[],
  ) => boolean;
}

/** One more, so that what lasts until the next second never ends before it, not even on screen. */
const UNTIL_NEXT_SECOND = TICK_RATE + 1;

/** What the element it was infused with stands for. */
const giftOf = ({ infusion }: DeepReadonly<Hut>) => infusion && GIFTS[infusion];

/** What each hut does. Everything else about huts is in `huts.ts`. */
export const HUT_BEHAVIOUR: Readonly<Record<HutType, HutBehaviour>> = {
  watchfire: {
    everySecond: (turn) => {
      const { hut, near, rules, enemy, hurt, slow } = turn;
      const fire = rules.huts.watchfire;
      const { element, percent, giantPercent } = fire;
      if (giftOf(hut) === 'wellspring') healAllies(turn, turn.allies, fire);
      const [target] = near;
      if (target === undefined) return;
      const counter = counterFactor(element, target.type, enemy.champion, rules);
      hurt(target, share(turn, target, (percent * counter) / 100, giantPercent));
      // Until it burns someone again.
      if (giftOf(hut) === 'rooted') slow(target, fire.slowPercent, UNTIL_NEXT_SECOND);
    },
    act: ({ hut, near, rules, push }) => {
      const { gustInterval, gustPush } = rules.huts.watchfire;
      const thrown = giftOf(hut) === 'gust' ? near.filter(({ type }) => !isGiant(type)) : [];
      for (const unit of thrown) push(unit, gustPush);
      return thrown.length > 0 && gustInterval;
    },
  },

  healingPool: {
    everySecond: ({ hut, friends, owner, power, rules }) => {
      for (const unit of friends) {
        const { health: full } = unitStats(unit, owner, rules);
        const healed = Math.floor((full * rules.huts.healingPool.percent * power) / 10_000);
        const before = unit.health;
        unit.health = Math.min(full, before + Math.max(1, healed));
        hut.done += Math.max(0, unit.health - before);
        // Until this pool has its next turn.
        if (hut.infusion !== null) lend(unit, hut.infusion, UNTIL_NEXT_SECOND);
      }
    },
  },

  warDrums: {
    act: ({ hut, slot, owner, rules, send }) => {
      const lodges = neighboursOf(slot).flatMap((other) => {
        const lodge = owner.buildings[other] ?? null;
        return lodge !== null && isLodge(lodge) ? [{ lodge, arrival: entrance(owner) }] : [];
      });
      for (const { lodge, arrival } of lodges) {
        const count = rules.huts.warDrums.units * rules.units[lodge.type].pack;
        const { type, level, infusion } = lodge;
        // Its own gift comes on top of that of the lodge.
        const unit = { type, level, infusion, second: hut.infusion };
        for (let i = 0; i < count; i++) send(unit, arrival);
        hut.done += count;
      }
      // Without a lodge beside them, they wait.
      return lodges.length > 0;
    },
  },

  thunderhead: {
    whileAwake: (turn) => {
      const { hut, owner, enemy, rules, hurt, ignite, slow } = turn;
      const cloud = rules.huts.thunderhead;
      const front = stormFront(hut.awakeTicks, rules);
      for (const unit of enemy.units) {
        // Remembered, because units move too: nobody may slip through or be struck twice.
        if (LANE_LENGTH - unit.progress > front || hut.struck.includes(unit.id)) continue;
        hut.struck.push(unit.id);
        hurt(unit, share(turn, unit, cloud.percent, cloud.giantPercent));
        if (giftOf(hut) === 'embers') ignite(unit, cloud.embers);
        if (giftOf(hut) === 'rooted') slow(unit, cloud.slowPercent, cloud.slowTicks);
      }
      if (hut.infusion !== 'water') return;
      const passed = owner.units.filter(
        ({ id, progress }) => progress <= front && !hut.rained.includes(id),
      );
      hut.rained.push(...passed.map(({ id }) => id));
      healAllies(turn, passed, cloud);
    },
    act: ({ hut, enemy, rules }) => {
      // Also when it was tapped and the last enemy fell on this tick.
      if (hut.awakeTicks > 0 || enemy.units.length === 0) return false;
      hut.awakeTicks = rules.huts.thunderhead.crossTicks;
      hut.struck = [];
      hut.rained = [];
      return true;
    },
    isReady: ({ stage }, _near, enemies) => stage === CLOUD.ready && enemies.length > 0,
  },

  beastNest: {
    act: ({ hut, owner, enemy, rules, send, push }) => {
      const size = hut.ticksUntilDone === 0 ? LARGEST_BEAST : beastSize(hut.stage);
      if (size === 0) return false;
      const beast = { size };
      const level = owner.champion.growth + 1;
      send({ type: 'beast', level, infusion: null, second: hut.infusion, beast });
      for (const unit of enemy.units) push(unit, rules.huts.beastNest.roarPush);
      hut.done += 1;
      return true;
    },
    isReady: ({ stage }) => beastSize(stage) > 0,
  },

  mirrorPool: {
    act: ({ hut, at, near, enemy, rules, send }) => {
      const health = (unit: Unit) => unitStats(unit, enemy, rules).health;
      const [first, ...others] = near.filter(({ type }) => !isGiant(type));
      if (first === undefined) return false;
      // The closest of the strongest.
      const { type, level, infusion, second } = others.reduce(
        (best, unit) => (health(unit) > health(best) ? unit : best),
        first,
      );
      // In front of the enemy's army, not in the middle of it.
      const free = LANE_LENGTH - frontOf(enemy.units) - rules.huts.mirrorPool.gap;
      send(
        // In place of a second gift that it may have had.
        { type, level, infusion, second: hut.infusion ?? second },
        { progress: Math.max(0, Math.min(at, free)), copy: true },
      );
      hut.done += 1;
      return true;
    },
  },

  // `entrance` asks for it whenever a lodge sends out a unit.
  skySling: {},

  sleepingGiant: {
    whileAwake: (turn) => {
      const { hut, near, rules, hurt, push, ignite } = turn;
      const giant = rules.huts.sleepingGiant;
      if (giantBlows(hut.awakeTicks, rules) === giantBlows(hut.awakeTicks + 1, rules)) return;
      const further = giftOf(hut) === 'gust' ? giant.airPushPercent : 100;
      for (const unit of near) {
        hurt(unit, share(turn, unit, giant.percent, giant.giantPercent));
        push(unit, Math.floor((giant.push * further) / 100));
        if (giftOf(hut) === 'embers') ignite(unit, giant.embers);
      }
      if (giftOf(hut) === 'wellspring') healAllies(turn, turn.allies, giant);
    },
    act: ({ hut, near, rules }) => {
      const { wakesFor } = rules.huts.sleepingGiant;
      // It snores through single enemies, unless its owner wakes it.
      const isWorthIt =
        near.length >= (hut.unleashed ? 1 : wakesFor) || near.some(({ type }) => isGiant(type));
      if (hut.awakeTicks > 0 || !isWorthIt) return false;
      hut.awakeTicks = giantAwakeTicks(rules.huts.sleepingGiant);
      return true;
    },
    isReady: ({ ticksUntilDone, awakeTicks }, near) =>
      ticksUntilDone === 0 && awakeTicks === 0 && near.length > 0,
  },
};

/** How many blows a giant has done once it stays awake for this much longer. */
export function giantBlows(awakeTicks: number, rules: DeepReadonly<Rules>): number {
  const { firstBlowTicks, blowInterval, blows } = rules.huts.sleepingGiant;
  const left = Math.ceil((awakeTicks - firstBlowTicks) / blowInterval);
  return Math.max(0, Math.min(blows, blows - left));
}

/** How far a storm has come from its owner's castle, if it goes on for this much longer. */
export function stormFront(awakeTicks: number, rules: DeepReadonly<Rules>): number {
  const { crossTicks } = rules.huts.thunderhead;
  return Math.floor((LANE_LENGTH * (crossTicks - awakeTicks)) / crossTicks);
}

/** Heals units of the owner by a share of their full health, and giants by a part of that. */
function healAllies(
  { hut, owner, power, rules }: HutTurn,
  allies: readonly Unit[],
  { healPercent, giantPercent }: Readonly<{ healPercent: number; giantPercent: number }>,
): void {
  for (const unit of allies) {
    const { health: full } = unitStats(unit, owner, rules);
    const part = isGiant(unit.type) ? giantPercent : 100;
    const healed = Math.floor((full * healPercent * power * part) / 1_000_000);
    const before = unit.health;
    unit.health = Math.min(full, before + healed);
    hut.healed += Math.max(0, unit.health - before);
  }
}

/** A part of an enemy's full health, which is less for giants. */
function share(
  { enemy, power, rules }: HutTurn,
  unit: Unit,
  percent: number,
  giantPercent: number,
): number {
  const { health: full } = unitStats(unit, enemy, rules);
  const giant = isGiant(unit.type) ? giantPercent : 100;
  return Math.max(1, Math.floor((full * percent * power * giant) / 1_000_000));
}
