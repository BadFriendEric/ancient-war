import { describe, expect, it } from 'vitest';
import { type Kept, releasable } from '../../src/render/sheetMemory';

const NOW = 100_000;
const sheet = (key: string, secondsAgo: number, stays = false): Kept => ({
  key,
  bytes: 10,
  usedAt: NOW - secondsAgo * 1000,
  stays,
});

describe('releasable', () => {
  const all = [sheet('seen', 0), sheet('old', 60), sheet('older', 90), sheet('recent', 3)];

  it('keeps everything that fits', () => {
    expect(releasable(all, NOW, 40)).toEqual([]);
  });

  it('lets go of no more than necessary, those unused for longest first', () => {
    expect(releasable(all, NOW, 30)).toEqual(['older']);
    expect(releasable(all, NOW, 25)).toEqual(['older', 'old']);
  });

  it('never touches what is on screen, was there a moment ago or has to stay', () => {
    expect(releasable([...all, sheet('always', 500, true)], NOW, 0)).toEqual(['older', 'old']);
  });
});
