import { describe, expect, it } from 'vitest';
import {
  type Command,
  createSim,
  DEFAULT_RULES,
  eachElement,
  levelCost,
  refund,
  type SimState,
  step,
  unitStats,
} from '../../src/sim';

const { units, levels, lodgePrice } = DEFAULT_RULES;

function send(state: SimState, command: Command): void {
  step(state, [{ tick: state.tick, player: 0, command }]);
}

/** A match in which the first player owns one lodge and has plenty of everything. */
function withLodge(type: 'melee' | 'stormcaller' = 'melee') {
  const state = createSim(1);
  const [player] = state.players;
  // Keep champions out of it.
  for (const { champion } of state.players) champion.ticksUntilReturn = Infinity;
  player.resources = eachElement(() => 1000);
  player.upgrades = type === 'stormcaller' ? ['stormcaller'] : [];
  send(state, { type: 'build', building: type, slot: 0 });
  const lodge = player.buildings[0];
  if (!lodge) throw new Error('Not built');
  return { state, player, lodge };
}

describe('levels of a lodge', () => {
  it('cost the second element, and then both', () => {
    const { state, player, lodge } = withLodge();
    const { element, infusion } = units.melee;
    if (infusion === null) throw new Error('No infusion');
    const spent = (command: Command) => {
      const before = { ...player.resources };
      const income = { ...player.fractions };
      send(state, command);
      // Nothing came in on this tick.
      expect(player.fractions).toEqual(income);
      return eachElement((one) => before[one] - player.resources[one]);
    };
    const nothing = eachElement(() => 0);
    expect(lodge.infusion).toBeNull();
    expect(spent({ type: 'levelUp', slot: 0 })).toEqual({ ...nothing, [infusion]: lodgePrice });
    expect(lodge.infusion).toBe(infusion);
    expect(spent({ type: 'levelUp', slot: 0 })).toEqual({
      ...nothing,
      [element]: lodgePrice,
      [infusion]: lodgePrice,
    });
    expect(lodge).toMatchObject({ level: 3, infusion });
    expect(lodge.paid).toEqual({
      ...nothing,
      [element]: 2 * lodgePrice,
      [infusion]: 2 * lodgePrice,
    });
    expect(refund(lodge, DEFAULT_RULES)).toEqual({
      ...nothing,
      [element]: lodgePrice,
      [infusion]: lodgePrice,
    });
  });

  it('end at the third', () => {
    const { state, player, lodge } = withLodge();
    for (let i = 0; i < 3; i++) send(state, { type: 'levelUp', slot: 0 });
    expect(lodge.level).toBe(3);
    expect(player.buildings.filter(Boolean)).toHaveLength(1);
  });

  it('need enough elements and a lodge', () => {
    const { state, player, lodge } = withLodge();
    player.resources = eachElement(() => 0);
    send(state, { type: 'levelUp', slot: 0 });
    send(state, { type: 'levelUp', slot: 1 });
    expect(lodge.level).toBe(1);
  });

  it('do not exist for the Stormcaller', () => {
    const { state, lodge } = withLodge('stormcaller');
    send(state, { type: 'levelUp', slot: 0 });
    expect(lodge.level).toBe(1);
  });

  it('are cheaper with the Earth upgrade', () => {
    const lodge = { type: 'armored', level: 2, infusion: 'water' } as const;
    const full = levelCost(lodge, { upgrades: [] }, DEFAULT_RULES);
    const reduced = levelCost(lodge, { upgrades: ['building'] }, DEFAULT_RULES);
    expect(reduced?.earth).toBeLessThan(full?.earth ?? 0);
  });

  it('apply to the unit in progress, but not to units on the road', () => {
    const { state, player, lodge } = withLodge();
    while (player.units.length === 0) step(state, []);
    // Almost done already.
    lodge.ticksUntilDone = 1;
    send(state, { type: 'levelUp', slot: 0 });
    while (player.units.length === 1) step(state, []);
    const [old, grown] = player.units;
    expect([old?.level, grown?.level]).toEqual([1, 2]);
    expect([old?.infusion, grown?.infusion]).toEqual([null, units.melee.infusion]);
    const { health } = units.melee;
    expect([old?.health, grown?.health]).toEqual([
      health,
      Math.floor((health * levels.strengthPercent) / 100),
    ]);
  });

  it('multiply health and damage each time, and nothing else', () => {
    const at = (level: number) =>
      unitStats(
        { type: 'armored', level, infusion: null },
        { upgrades: [], champion },
        DEFAULT_RULES,
      );
    const { champion } = createSim(1).players[0];
    const grow = (value: number) => Math.floor((value * levels.strengthPercent) / 100);
    const [first, second, third] = [at(1), at(2), at(3)];
    expect(second).toEqual({
      ...first,
      health: grow(first.health),
      attack: grow(first.attack),
    });
    expect(third.health).toBe(grow(second.health));
    expect(third.attack).toBe(grow(second.attack));
  });
});
