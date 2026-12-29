import { describe, expect, it } from 'vitest';

import { anotherSeed, newMarketSeed, secureDraw } from './random.ts';

describe('secureDraw', () => {
  it('gives each whole number below the count, and no other', () => {
    const drawn = new Set(Array.from({ length: 500 }, () => secureDraw(6)));
    expect([...drawn].sort()).toEqual([0, 1, 2, 3, 4, 5]);
  });
});

describe('the seeds', () => {
  it('are words that can be read out', () => {
    expect(anotherSeed(() => 0)).toBe('bababa');
    expect(anotherSeed((count) => count - 1)).toBe('papapa');
    expect(anotherSeed()).toMatch(/^([bdgklmnp][aiou]){3}$/);
    expect(newMarketSeed()).toMatch(/^([bdgklmnp][aiou]){6}$/);
  });
});
