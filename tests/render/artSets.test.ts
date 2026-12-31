import { describe, expect, it } from 'vitest';
import { checkSets } from '../../src/dev/artFiles';
import { findPictures, pictureAt, readSet, setNames } from '../../src/render/artSets';
import { STRIKE } from '../../src/render/drawings/poses';

const INFO = { height: 120, feet: [50, 90], stride: 80, blow: 1 };
const files = (...paths: string[]) =>
  Object.fromEntries(paths.map((path) => [`../../art/sets/${path}`, `url:${path}`]));
const infos = (units: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(units).map(([unit, info]) => [`../../art/sets/${unit}/unit.json`, info]),
  );
const DANCER = [
  ...['a/ember-dancer/1/idle/0.webp', 'a/ember-dancer/1/attack/0.webp'],
  ...['a/ember-dancer/1/attack/10.webp', 'a/ember-dancer/1/attack/2.webp'],
];

describe('sets of pictures', () => {
  it('are all without mistakes', () => {
    for (const { name, problems } of checkSets()) expect([name, problems]).toEqual([name, []]);
  });

  it('are named after their folders', () => {
    expect(setNames(Object.keys(files('b/x/1/idle/0.webp', ...DANCER)))).toEqual(['a', 'b']);
  });

  it('sort pictures by number, and stand still for a missing movement', () => {
    const { units, problems } = readSet('a', files(...DANCER), infos({ 'a/ember-dancer/1': INFO }));
    expect(problems).toEqual([]);
    expect(units.get('ember-dancer/1')).toEqual({
      ...INFO,
      pictures: {
        idle: ['url:a/ember-dancer/1/idle/0.webp'],
        walk: ['url:a/ember-dancer/1/idle/0.webp'],
        attack: [0, 2, 10].map((i) => `url:a/ember-dancer/1/attack/${i}.webp`),
      },
    });
  });

  it.each([
    ['a missing unit.json', DANCER, {}],
    ['a blow after the last picture', DANCER, { 'a/ember-dancer/1': { ...INFO, blow: 3 } }],
    ['feet that are not two numbers', DANCER, { 'a/ember-dancer/1': { ...INFO, feet: [1] } }],
    ['an unknown unit', ['a/melee/1/idle/0.webp'], { 'a/melee/1': INFO }],
    ['an unknown level', ['a/champion/4/idle/0.webp'], { 'a/champion/4': INFO }],
    ['no idle pictures', ['a/champion/1/walk/0.webp'], { 'a/champion/1': INFO }],
  ])('leave out a unit with %s, and say so', (_, paths, given) => {
    const good = 'a/tide-spear/1';
    const { units, problems } = readSet(
      'a',
      files(...paths, `${good}/idle/0.webp`),
      infos({ ...given, [good]: { ...INFO, blow: 0 } }),
    );
    expect([...units.keys()]).toEqual(['tide-spear/1']);
    expect(problems).toHaveLength(1);
  });

  it('use the closest lower level, and drawings where there is none', () => {
    const names = ['ember-dancer/1', 'ember-dancer/3', 'tide-spear/2'];
    const { units } = readSet(
      'a',
      files(...names.map((name) => `a/${name}/idle/0.webp`)),
      infos(Object.fromEntries(names.map((name) => [`a/${name}`, INFO]))),
    );
    const found = (...[type, look]: [Parameters<typeof findPictures>[1], 1 | 2 | 3]) =>
      findPictures(units, type, look, 0)?.unit ?? null;
    expect([found('melee', 1), found('melee', 2), found('melee', 3)]).toEqual([
      ...['ember-dancer/1', 'ember-dancer/1', 'ember-dancer/3'],
    ]);
    expect([found('antiArmor', 1), found('ranged', 3)]).toEqual([null, null]);
  });

  it("let the enemy's champion have pictures of its own", () => {
    const names = ['champion/1', 'champion-enemy/1'];
    const { units } = readSet(
      'a',
      files(...names.map((name) => `a/${name}/idle/0.webp`)),
      infos(Object.fromEntries(names.map((name) => [`a/${name}`, INFO]))),
    );
    const champions = () =>
      ([0, 1] as const).map((player) => findPictures(units, 'champion', 1, player)?.unit);
    expect(champions()).toEqual(names);
    units.delete('champion-enemy/1');
    expect(champions()).toEqual(['champion/1', 'champion/1']);
  });
});

describe('pictureAt', () => {
  it('shows the blow at the moment it lands, and never leaves the list', () => {
    for (const count of [1, 3, 24]) {
      for (const blow of [0, Math.floor(count / 2), count - 1]) {
        expect(pictureAt('attack', STRIKE, count, blow)).toBe(blow);
        const shown = Array.from({ length: 200 }, (_, i) =>
          pictureAt('attack', i / 200, count, blow),
        );
        expect(shown).toEqual([...shown].sort((a, b) => a - b));
        expect(shown.at(-1)).toBeLessThan(count);
        if (blow > 0) expect(shown[0]).toBe(0);
      }
    }
  });

  it('spreads other movements evenly', () => {
    expect([0, 0.24, 0.25, 0.99].map((phase) => pictureAt('walk', phase, 4, 0))).toEqual([
      ...[0, 0, 1, 3],
    ]);
  });
});
