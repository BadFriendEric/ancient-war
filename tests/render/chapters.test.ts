import { describe, expect, it } from 'vitest';
import { chapterNews } from '../../src/render/chapters';
import { createSim, DEFAULT_RULES, viewFor } from '../../src/sim';

const SECOND = DEFAULT_RULES.ascensions.times[1] ?? 0;

describe('chapterNews', () => {
  it('says once what is new, after the choice', () => {
    const state = createSim(1);
    const news = (clock: number) => {
      state.clock = clock;
      return chapterNews(viewFor(state, 0), DEFAULT_RULES);
    };
    expect(news(0)).toEqual([]);
    expect(news(SECOND - 1)).toEqual([]);
    expect(news(SECOND)).toEqual([
      'Your ritual circle is awake, across the river',
      'New lodges: Spirit Healer, Hawk Riders, Moss Ram',
      'New buildings: Thunderhead, Sleeping Giant, Mirror Pool, Sky Sling',
    ]);
    expect(news(SECOND + 200)).toEqual([]);
  });
});
