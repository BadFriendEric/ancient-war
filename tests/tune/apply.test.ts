import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { checkStat, DEFAULT_RULES, readStat, type Rules, TUNABLES, withStats } from '../../src/sim';
import { applyToSources, mismatches, parseTuning, type Sources } from '../../tune/apply';

const files = import.meta.glob<string>('../../src/sim/data/*.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const SOURCES: Sources = Object.fromEntries(
  Object.entries(files).map(([path, text]) => [path.slice(path.lastIndexOf('/') + 1), text]),
);

/** Compiles the files and runs them, to read the rules they really contain. */
async function load(sources: Sources): Promise<Rules> {
  const urlOf = (name: string): string => {
    const { outputText } = ts.transpileModule(sources[name] ?? '', {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2023 },
    });
    const linked = outputText.replace(
      /from '\.\/(\w+)'/g,
      (_, other: string) => `from '${urlOf(`${other}.ts`)}'`,
    );
    return `data:text/javascript,${encodeURIComponent(linked).replaceAll("'", '%27')}`;
  };
  const module = (await import(/* @vite-ignore */ urlOf('rules.ts'))) as { DEFAULT_RULES: Rules };
  return module.DEFAULT_RULES;
}

/** Another allowed value for every number, different for each. */
const everything = Object.fromEntries(
  TUNABLES.map(({ path, min, max, step }, i) => {
    const steps = Math.floor((max - min) / step);
    const options = [i % steps, (i + 1) % steps].map((count) => min + count * step);
    return [path, options.find((value) => value !== readStat(DEFAULT_RULES, path)) ?? min];
  }),
);

describe('applyToSources', () => {
  it('can change every value at once', async () => {
    for (const [path, value] of Object.entries(everything)) {
      expect(checkStat(path, value)).toBeNull();
      expect(value).not.toBe(readStat(DEFAULT_RULES, path));
    }
    const rules = await load(applyToSources(SOURCES, everything));
    expect(rules).toEqual(withStats(DEFAULT_RULES, everything));
    expect(mismatches(rules, everything)).toEqual([]);
  });

  it('changes nothing else, such as comments', () => {
    const after = applyToSources(SOURCES, { 'units.melee.health': 1_000 });
    const lines = (sources: Sources) => sources['units.ts']?.split('\n') ?? [];
    const changed = lines(after).filter((line, i) => line !== lines(SOURCES)[i]);
    expect(changed).toEqual(['    health: 1_000,']);
    expect(lines(after)).toHaveLength(lines(SOURCES).length);
    expect({ ...after, 'units.ts': '' }).toEqual({ ...SOURCES, 'units.ts': '' });
  });

  it('writes recipes with only the elements they use, and imports what it needs', () => {
    const after = applyToSources(SOURCES, {
      'units.melee.buildingCost.fire': 45,
      'units.melee.buildingCost.earth': 0,
      'units.melee.buildingCost.air': 25,
      'units.ranged.buildingCost.fire': 30,
      'units.ranged.buildingCost.water': 30,
      'units.ranged.buildingCost.earth': 30,
      'units.ranged.buildingCost.air': 30,
    });
    expect(after['units.ts']).toContain('buildingCost: recipe({ fire: 45, air: 25 })');
    expect(after['units.ts']).toContain('buildingCost: eachElement(() => 30)');
    expect(after['units.ts']).toContain(
      "import { type Elements, recipe, eachElement } from './elements';",
    );
  });

  it('leaves files alone that already have the value', () => {
    expect(
      applyToSources(SOURCES, { 'units.melee.health': DEFAULT_RULES.units.melee.health }),
    ).toEqual(SOURCES);
  });
});

describe('parseTuning', () => {
  it('accepts what testing mode exports', () => {
    expect(parseTuning('{ "units.melee.health": 120 }')).toEqual({ 'units.melee.health': 120 });
  });

  it('names every wrong value', () => {
    const json = '{ "units.melee.health": 121, "units.dragon.health": 5, "baseHealth": 500 }';
    expect(() => parseTuning(json)).toThrow(/units\.melee\.health.*\n.*units\.dragon\.health/);
    expect(() => parseTuning(json)).not.toThrow(/baseHealth/);
  });

  it.each(['', '[]', 'null', '5'])('refuses %j', (json) => {
    expect(() => parseTuning(json)).toThrow();
  });
});
