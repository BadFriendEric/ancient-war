import { describe, expect, it } from 'vitest';
import { playMatch } from '../../balance/scenarios';
import { formPlan } from '../../src/ai/forming';
import { createOpponent } from '../../src/ai/opponents';
import { CHAMPION_FORMS, createSim, DEFAULT_RULES } from '../../src/sim';

const SEEDS = [0, 1, 2, 3, 4, 5];
const play = (seed: number, preferences: Parameters<typeof createOpponent>[2]) =>
  playMatch(createSim(seed), [
    createOpponent('adapter', seed, preferences),
    createOpponent('adapter', seed + 100),
  ]).formed;

describe('opponents and champion forms', () => {
  it('choose the form of their element, or else any of them', () => {
    expect(SEEDS.every((seed) => formPlan(seed, 'water').form === 'tideShaman')).toBe(true);
    expect(SEEDS.every((seed) => formPlan(seed, 'fire').form === 'magmaGolem')).toBe(true);
    const others = Array.from({ length: 20 }, (_, seed) => formPlan(seed, null).form);
    expect(new Set(others).size).toBe(CHAMPION_FORMS.length);
  });

  it('take one in most matches, never before its time, and transform later', () => {
    const formed = SEEDS.flatMap((seed) => play(seed, {}));
    const relics = formed.flatMap(({ relicAt }) => (relicAt === null ? [] : [relicAt]));
    expect(relics.length).toBeGreaterThan(SEEDS.length);
    expect(Math.min(...relics)).toBeGreaterThanOrEqual(DEFAULT_RULES.forms.opensAt);
    expect(formed.some(({ transformedAt }) => transformedAt !== null)).toBe(true);
  });

  it('can be told which', () => {
    for (const form of [null, ...CHAMPION_FORMS]) {
      const chosen = [0, 1, 2].map((seed) => play(seed, { form })[0].form);
      expect(chosen.every((one) => one === form || one === null)).toBe(true);
      expect(chosen.some((one) => one === form)).toBe(true);
    }
  });
});
