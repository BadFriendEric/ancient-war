import { describe, expect, it } from 'vitest';
import { checkSets } from '../../src/dev/artFiles';
import { findArt, type Folder, pictureAt, readSet, setNames } from '../../src/render/artSets';
import { STRIKE } from '../../src/render/drawings/poses';

const INFO = { height: 120, feet: [50, 90], stride: 80, blow: 1 };
const files = (...paths: string[]) =>
  Object.fromEntries(paths.map((path) => [`../../art/sets/${path}`, `url:${path}`]));
const infos = (units: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(units).map(([unit, info]) => [`../../art/sets/${unit}/info.json`, info]),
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
    const { set, problems } = readSet('a', files(...DANCER), infos({ 'a/ember-dancer/1': INFO }));
    expect(problems).toEqual([]);
    expect(set.arts.get('ember-dancer/1')).toEqual({
      ...INFO,
      pictures: {
        idle: ['url:a/ember-dancer/1/idle/0.webp'],
        walk: ['url:a/ember-dancer/1/idle/0.webp'],
        attack: [0, 2, 10].map((i) => `url:a/ember-dancer/1/attack/${i}.webp`),
      },
    });
  });

  it('hold the last picture where what follows is missing', () => {
    const paths = [0, 1, 2].map((i) => `a/fire-basket/1/idle/${i}.webp`);
    const info = { height: 40, feet: [20, 38] };
    const { set } = readSet('a', files(...paths), infos({ 'a/fire-basket/1': info }));
    expect(set.arts.get('fire-basket/1')?.pictures['full']).toEqual([`url:${paths[2] ?? ''}`]);
  });

  it.each([
    ['a missing info.json', DANCER, {}],
    ['a blow after the last picture', DANCER, { 'a/ember-dancer/1': { ...INFO, blow: 3 } }],
    ['feet that are not two numbers', DANCER, { 'a/ember-dancer/1': { ...INFO, feet: [1] } }],
    ['an unknown unit', ['a/melee/1/idle/0.webp'], { 'a/melee/1': INFO }],
    ['an unknown level', ['a/champion/4/idle/0.webp'], { 'a/champion/4': INFO }],
    ['no idle pictures', ['a/champion/1/walk/0.webp'], { 'a/champion/1': INFO }],
  ])('leave out a unit with %s, and say so', (_, paths, given) => {
    const good = 'a/tide-spear/1';
    const { set, problems } = readSet(
      'a',
      files(...paths, `${good}/idle/0.webp`),
      infos({ ...given, [good]: { ...INFO, blow: 0 } }),
    );
    expect([...set.arts.keys()]).toEqual(['tide-spear/1']);
    expect(problems).toHaveLength(1);
  });

  it('use the closest lower level, and drawings where there is none', () => {
    const names = ['ember-dancer/1', 'ember-dancer/3', 'tide-spear/2'];
    const { set } = readSet(
      'a',
      files(...names.map((name) => `a/${name}/idle/0.webp`)),
      infos(Object.fromEntries(names.map((name) => [`a/${name}`, INFO]))),
    );
    const found = (folder: Folder, look: 1 | 2 | 3) => findArt(set, [folder], look)?.id ?? null;
    expect([found('ember-dancer', 1), found('ember-dancer', 2), found('ember-dancer', 3)]).toEqual([
      ...['ember-dancer/1', 'ember-dancer/1', 'ember-dancer/3'],
    ]);
    expect([found('tide-spear', 1), found('wind-slinger', 3)]).toEqual([null, null]);
  });

  it('take the first folder they have', () => {
    const names = ['gatherer/1', 'fire-gatherer/1'];
    const { set } = readSet(
      'a',
      files('a/land.webp', ...names.map((name) => `a/${name}/idle/0.webp`)),
      infos(Object.fromEntries(names.map((name) => [`a/${name}`, INFO]))),
    );
    expect(findArt(set, ['fire-gatherer', 'gatherer'], 1)?.id).toBe('fire-gatherer/1');
    expect(findArt(set, ['air-gatherer', 'gatherer'], 1)?.id).toBe('gatherer/1');
    expect(set.land).toBe('url:a/land.webp');
  });

  it('need no stride for what never walks, and name movements that do not exist', () => {
    const { set, problems } = readSet(
      'a',
      files('a/castle/1/idle/0.webp', 'a/castle/1/dance/0.webp'),
      infos({ 'a/castle/1': { height: 160, feet: [90, 150] } }),
    );
    expect(set.arts.has('castle/1')).toBe(true);
    expect(problems).toEqual([expect.stringContaining('dance')]);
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
