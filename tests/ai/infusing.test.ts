import { describe, expect, it } from 'vitest';
import { createPlayers, playMatch } from '../../balance/scenarios';
import { createOpponent, type Opponent } from '../../src/ai/opponents';
import { createGentleOpponent } from '../../src/ai/gentle';
import { chooseInfusion, INFUSION_ROLLS } from '../../src/ai/infusing';
import {
  createSim,
  DEFAULT_RULES,
  ELEMENTS,
  HUT_TYPES,
  infusionsFor,
  isSpecial,
  UNIT_TYPES,
  withStats,
} from '../../src/sim';

const ROLLS = Array.from({ length: INFUSION_ROLLS }, (_, roll) => roll);

describe('opponents and infusions', () => {
  it('give every possible infusion a chance, and prefer that of their playstyle', () => {
    for (const type of [...UNIT_TYPES, ...HUT_TYPES]) {
      const possible = infusionsFor(type, DEFAULT_RULES);
      for (const style of [null, ...ELEMENTS]) {
        const chosen = ROLLS.map((roll) => chooseInfusion(type, possible, style, roll));
        if (possible.length === 0) {
          expect(chosen.every((one) => one === null)).toBe(true);
          continue;
        }
        const share = (element: string) =>
          chosen.filter((one) => one === element).length / ROLLS.length;
        for (const element of possible) expect(share(element)).toBeGreaterThan(0.08);
        expect(chosen).not.toContain(null);
        if (style === null || !possible.includes(style)) continue;
        for (const element of possible) {
          expect(share(style)).toBeGreaterThanOrEqual(share(element) - 0.001);
        }
      }
    }
  });

  it('infuse special lodges and huts of all kinds', () => {
    const rules = withStats(DEFAULT_RULES, { sandbox: 1 });
    const infused = new Set<string>();
    const pairs = new Set<string>();
    for (let seed = 0; seed < 30; seed++) {
      const players = createPlayers(['adapter', 'adapter'], seed);
      const { state } = playMatch(createSim(seed, rules), players, rules);
      for (const building of state.players.flatMap(({ buildings }) => buildings)) {
        if (building === null || building.infusion === null) continue;
        infused.add(building.type);
        pairs.add(`${building.type} ${building.infusion}`);
      }
    }
    expect(HUT_TYPES.filter((type) => infused.has(type)).length).toBeGreaterThan(5);
    expect(UNIT_TYPES.filter((type) => isSpecial(type) && infused.has(type))).toHaveLength(4);
    expect(pairs.size).toBeGreaterThan(25);
  });

  it('infuse huts in usual matches too, and so does the gentle one', () => {
    const infuses = (create: (seed: number) => Opponent) =>
      Array.from({ length: 12 }, (_, seed) => {
        const players = [create(seed), create(seed + 100)] as const;
        return playMatch(createSim(seed), players).commands;
      })
        .flat()
        .some(({ command }) => command.type === 'infuse');
    expect(infuses((seed) => createOpponent('adapter', seed))).toBe(true);
    expect(infuses((seed) => createGentleOpponent(seed))).toBe(true);
  });
});
