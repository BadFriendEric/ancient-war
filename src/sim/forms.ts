import { isSandbox } from './buildings';
import { championStats, reduceByToughness, removeDead, rollDamage, unitStats } from './combat';
import { LANE_LENGTH, TICK_RATE } from './constants';
import { eachElement, type Elements } from './data/elements';
import { type ChampionForm, FORM_ELEMENTS, FORM_LINES } from './data/forms';
import { type Line, LINES } from './data/lines';
import type { Rules } from './data/rules';
import { type CombatantType, isGiant } from './data/units';
import type {
  ChampionStrength,
  DeepReadonly,
  Economy,
  PlayerState,
  SimState,
  TakenForm,
  Unit,
} from './state';
import { wallLimit } from './fruit';
import { isSwooping } from './swoop';
import { addEmbers, pushBack } from './tricks';

type ReadonlyRules = DeepReadonly<Rules>;
type Strength = DeepReadonly<ChampionStrength>;

/** Nobody is carried closer to an enemy than this, so that armies never pass each other. */
const GAP = 2_500;
/** Burning ground this close to where the golem stands now just keeps burning. */
const PATCH = 4_000;

/** Match time from which a champion can take a form. */
export const formsOpenAt = (rules: ReadonlyRules): number =>
  isSandbox(rules) ? 0 : rules.forms.opensAt;

/** The form a champion has transformed into. `null` also for one that only has a relic. */
export const shapeOf = ({ form }: Strength): ChampionForm | null =>
  form?.transformed === true ? form.type : null;

/** Whether this form could be bought next: any relic at first, and then only the same form. */
export const isNextForm = ({ form }: Strength, type: ChampionForm): boolean =>
  !form || (form.type === type && !form.transformed);

/** What the next step towards a form costs. */
export function formCost(type: ChampionForm, { form }: Strength, rules: ReadonlyRules): Elements {
  const { relicPrice, formPrice } = rules.forms;
  const price = isSandbox(rules) ? 0 : !form ? relicPrice : formPrice;
  return eachElement((element) => (element === FORM_ELEMENTS[type] ? price : 0));
}

/** Where someone stands in the army of a player with this champion. */
export function lineOf(type: CombatantType, strength: Strength): Line {
  if (type !== 'champion') return LINES[type];
  const shape = shapeOf(strength);
  if (shape !== null) return FORM_LINES[shape];
  // Spears are thrown over the heads of the front line.
  return strength.form?.type === 'thunderbird' ? 'middle' : LINES[type];
}

/** The relic, or the transformation if it has the relic already. Both only change their owner. */
export function takeForm(player: PlayerState, type: ChampionForm, rules: ReadonlyRules): void {
  const { champion, units } = player;
  const taken: TakenForm = { type, transformed: champion.form !== null };
  champion.form = taken;
  const onRoad = units.find((unit) => unit.type === 'champion');
  if (onRoad === undefined || !taken.transformed) return;
  onRoad.transforming = rules.forms.transformTicks;
  onRoad.high = type === 'thunderbird';
  onRoad.health = championStats(champion, rules).health;
  onRoad.embers = null;
  onRoad.frozen = 0;
  onRoad.slowed = null;
  onRoad.ticksUntilAttack = 0;
  const { firstPowerTicks } = rules.forms;
  onRoad.ticksUntilPower = Math.min(firstPowerTicks, powerTicks(champion, rules));
}

/** How long a form needs until its power is ready again. */
export function powerTicks(strength: Strength, { forms }: ReadonlyRules): number {
  switch (shapeOf(strength)) {
    case 'tideShaman':
      return forms.tideShaman.waveTicks;
    case 'mammothRider':
      return forms.mammothRider.chargeTicks;
    case 'thunderbird':
      return forms.thunderbird.diveTicks;
    default:
      return 0;
  }
}

/** The champion that can use its power now, if it has this form. Counts down otherwise. */
function readyAs(type: ChampionForm, { champion, units }: PlayerState): Unit | null {
  if (shapeOf(champion) !== type) return null;
  const unit = units.find((one) => one.type === 'champion');
  if (unit === undefined || unit.transforming > 0 || unit.frozen > 0) return null;
  if (unit.ticksUntilPower > 0) unit.ticksUntilPower -= 1;
  return unit.ticksUntilPower > 0 ? null : unit;
}

const onGround = (unit: DeepReadonly<Unit>) => unit.landsIn === null && !isSwooping(unit);

/** Everyone a great wave reaches, from the shaman on towards the enemy. Giants stand firm. */
export function inWave<U extends DeepReadonly<Unit>>(
  shaman: DeepReadonly<Unit>,
  own: readonly U[],
  enemies: readonly U[],
  rules: ReadonlyRules,
): { carried: U[]; washed: U[] } {
  const { waveReach } = rules.forms.tideShaman;
  const isNear = (at: number) => at >= shaman.progress && at - shaman.progress <= waveReach;
  const moves = (unit: U, at: number) => !isGiant(unit.type) && onGround(unit) && isNear(at);
  return {
    carried: own.filter((unit) => moves(unit, unit.progress)),
    washed: enemies.filter((unit) => moves(unit, LANE_LENGTH - unit.progress)),
  };
}

/** What transformed champions do besides fighting. Decided for both players before anyone moves. */
export function runForms(
  { players, clock }: Pick<SimState, 'players' | 'clock'>,
  rules: ReadonlyRules,
): void {
  const [a, b] = players;
  const sides = [
    [a, b],
    [b, a],
  ] as const;
  const dives = sides.map(([player, enemy]) => dive(player, enemy, rules));
  for (const one of dives) one.land();
  const ready = sides.map(([player]) => readyAs('mammothRider', player));
  const charges = sides.map(([player, enemy], i) =>
    charge(ready[i] ?? null, player, enemy, ready[1 - i] !== null, rules),
  );
  // First whoever is thrown, and then whoever rides along.
  for (const one of charges) one?.land();
  for (const one of charges) one?.run();
  if (dives.some(({ struck }) => struck) || charges.some((one) => one !== null)) {
    removeDead(players, rules);
  }
  const waves = sides.map(([player, enemy]) => wave(player, enemy, rules));
  for (const one of waves) for (const unit of one.washed) pushBack(unit, one.push);
  // Where everyone stands after that. If both armies are carried, they share the space between them.
  const places = sides.map(([, enemy]) =>
    enemy.units.filter(onGround).map(({ progress }) => LANE_LENGTH - progress),
  );
  const isBoth = waves.every(({ carried }) => carried.length > 0);
  sides.forEach(([, enemy], i) => {
    const { carried, push } = waves[i] ?? { carried: [], push: 0 };
    for (const unit of carried) {
      const ahead = (places[i] ?? []).filter((at) => at >= unit.progress);
      const room = Math.max(0, Math.min(LANE_LENGTH, ...ahead) - unit.progress - GAP);
      const way = Math.min(push, isBoth ? Math.floor(room / 2) : room);
      const to = Math.min(unit.progress + way, wallLimit(enemy, unit.progress));
      if (to <= unit.progress) continue;
      unit.progress = to;
      unit.stood = 0;
    }
  });
  for (const [player, enemy] of sides) burnGround(player, enemy, clock + 1, rules);
}

/** The shaman calls a wave as soon as it is ready and would wash someone away. */
function wave(player: PlayerState, enemy: PlayerState, rules: ReadonlyRules) {
  const nothing = { carried: [] as Unit[], washed: [] as Unit[], push: 0 };
  const shaman = readyAs('tideShaman', player);
  if (shaman === null) return nothing;
  const { carried, washed } = inWave(shaman, player.units, enemy.units, rules);
  if (washed.length === 0) return nothing;
  const { waveTicks, wavePush } = rules.forms.tideShaman;
  shaman.ticksUntilPower = waveTicks;
  shaman.powerAt = shaman.progress;
  return { carried, washed, push: wavePush };
}

/**
 * A Thunderbird dives at the closest enemy of the back line, or else of the middle, or else at anyone.
 * It strikes everyone around them, and is back above its army at once.
 */
function dive(player: PlayerState, enemy: PlayerState, rules: ReadonlyRules) {
  const nothing = { struck: false, land: () => {} };
  const bird = readyAs('thunderbird', player);
  if (bird === null) return nothing;
  const { diveReach, diveWidth, divePercent, diveTicks } = rules.forms.thunderbird;
  const ahead = ({ progress }: Unit) => LANE_LENGTH - progress - bird.progress;
  const near = enemy.units
    .filter((unit) => onGround(unit) && ahead(unit) >= 0 && ahead(unit) <= diveReach)
    .sort((x, y) => ahead(x) - ahead(y) || x.id - y.id);
  const inLine = (line: Line) => near.find(({ type }) => lineOf(type, enemy.champion) === line);
  const target = inLine('back') ?? inLine('middle') ?? near[0];
  if (target === undefined) return nothing;
  bird.ticksUntilPower = diveTicks;
  bird.powerAt = LANE_LENGTH - target.progress;
  const hits = enemy.units
    .filter((unit) => onGround(unit) && Math.abs(unit.progress - target.progress) <= diveWidth)
    .map((unit) => ({ unit, damage: powerHit(player, divePercent, rules) }));
  return {
    struck: true,
    land: () => {
      hurt(enemy, hits, rules);
    },
  };
}

/** What a power of this champion does to one enemy. */
function powerHit(player: PlayerState, percent: number, rules: ReadonlyRules): number {
  const { attack } = championStats(player.champion, rules);
  return rollDamage(player.rng, attack, [percent, 100], rules);
}

/** All damage is worked out before anyone loses health, because neighbours can protect each other. */
function hurt(
  player: PlayerState,
  hits: readonly { unit: Unit; damage: number }[],
  rules: ReadonlyRules,
): void {
  const losses = hits.map(({ unit, damage }) => reduceByToughness(damage, unit, player, rules));
  hits.forEach(({ unit }, i) => (unit.health -= losses[i] ?? 0));
}

/**
 * A mammoth runs through the enemy's front line and throws everyone in front of it, until a giant or
 * the castle stops it. The friends closest to it ride along.
 */
function charge(
  mammoth: Unit | null,
  player: PlayerState,
  enemy: PlayerState,
  /** Whether the other player may charge too, so that they share the space between them. */
  isBoth: boolean,
  rules: ReadonlyRules,
) {
  if (mammoth === null) return null;
  const { chargeReach, chargePercent, chargeTicks, riders, riderReach, range } =
    rules.forms.mammothRider;
  const from = mammoth.progress;
  const placeOf = ({ progress }: Unit) => LANE_LENGTH - progress;
  // Also those who are about to land from a Sky Sling, or it would run past them.
  const ahead = enemy.units.filter((unit) => !isSwooping(unit) && placeOf(unit) >= from);
  const isLight = ({ type }: Unit) => !isGiant(type);
  if (!ahead.some((unit) => isLight(unit) && placeOf(unit) - from <= chargeReach)) return null;
  const giants = ahead.filter((unit) => !isLight(unit)).map(placeOf);
  const room = Math.max(0, Math.min(LANE_LENGTH - range, ...giants.map((at) => at - GAP)) - from);
  const way = Math.min(chargeReach, isBoth ? Math.floor(room / 2) : room);
  const end = Math.max(from, Math.min(from + way, wallLimit(enemy, from)));
  const thrown = ahead.filter((unit) => isLight(unit) && placeOf(unit) <= end + GAP);
  const hits = thrown.map((unit) => ({ unit, damage: powerHit(player, chargePercent, rules) }));
  const aboard = player.units
    .filter((unit) => isLight(unit) && onGround(unit) && unit.progress < end)
    .filter((unit) => unit.frozen === 0 && Math.abs(unit.progress - from) <= riderReach)
    .sort((x, y) => Math.abs(x.progress - from) - Math.abs(y.progress - from) || x.id - y.id)
    .slice(0, riders);
  mammoth.ticksUntilPower = chargeTicks;
  mammoth.powerAt = from;
  return {
    land: () => {
      hurt(enemy, hits, rules);
      for (const unit of thrown) pushBack(unit, end + GAP - placeOf(unit));
    },
    run: () => {
      for (const unit of [mammoth, ...aboard]) {
        unit.progress = Math.max(unit.progress, Math.min(end, unit.progress + end - from));
        unit.stood = 0;
      }
    },
  };
}

/** The ground burns where a golem stands, and for a while where it stood. Embers come once a second. */
function burnGround(
  player: PlayerState,
  enemy: PlayerState,
  clock: number,
  rules: ReadonlyRules,
): void {
  const { groundTicks, groundReach } = rules.forms.magmaGolem;
  for (const patch of player.burning) patch.ticksLeft -= 1;
  const golem =
    shapeOf(player.champion) === 'magmaGolem'
      ? player.units.find(({ type }) => type === 'champion')
      : undefined;
  if (golem !== undefined && golem.transforming === 0) {
    const here = player.burning.find(({ at }) => Math.abs(at - golem.progress) <= PATCH);
    if (here) here.ticksLeft = groundTicks;
    else player.burning.push({ at: golem.progress, ticksLeft: groundTicks });
  }
  player.burning = player.burning.filter(({ ticksLeft }) => ticksLeft > 0);
  if (clock % TICK_RATE !== 0) return;
  for (const unit of enemy.units) {
    if (!onGround(unit) || unit.transforming > 0) continue;
    const at = LANE_LENGTH - unit.progress;
    if (!player.burning.some((patch) => Math.abs(patch.at - at) <= groundReach)) continue;
    unit.embers = addEmbers(unit.embers, { count: 1, heat: 100 }, rules);
  }
}

/** Who a Tide Staff heals: the friend with the smallest share of its health left. Never a giant. */
export function healByStaff(player: PlayerState, hits: readonly number[], rules: ReadonlyRules) {
  const { staffReach, staffPercent } = rules.forms.tideShaman;
  const shaman = player.units.find(({ type }) => type === 'champion');
  if (shaman === undefined) return;
  for (const hit of hits) {
    let worst: { unit: Unit; full: number } | null = null;
    for (const unit of player.units) {
      if (isGiant(unit.type) || unit.health <= 0) continue;
      if (Math.abs(unit.progress - shaman.progress) > staffReach) continue;
      const { health: full } = unitStats(unit, player, rules);
      if (unit.health >= full) continue;
      if (worst === null || unit.health * worst.full < worst.unit.health * full) {
        worst = { unit, full };
      }
    }
    if (worst === null) return;
    const healed = Math.floor((hit * staffPercent) / 100);
    worst.unit.health = Math.min(worst.full, worst.unit.health + healed);
  }
}

/** Whether a player can buy the next step towards a form now, apart from its price. */
export const canTakeForm = (
  { champion }: DeepReadonly<Pick<Economy, 'champion'>>,
  type: ChampionForm,
  clock: number,
  rules: ReadonlyRules,
): boolean => clock >= formsOpenAt(rules) && isNextForm(champion, type);
