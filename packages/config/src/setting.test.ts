import { describe, expect, it } from 'vitest';

import { GAME_CONFIG } from './index.ts';
import { isNotDecided, NotDecidedError, read, type Setting } from './setting.ts';

/** A made-up part of a config: every number of the real one is decided today. */
const PART: { readonly decided: number; readonly waiting: Setting<number> } = {
  decided: 3,
  waiting: { not_decided: true, question: 'Q99' },
};

describe('read', () => {
  it('returns a value that is decided', () => {
    expect(read(GAME_CONFIG, 'starting_money')).toBe(50);
    expect(read(GAME_CONFIG, 'players')).toEqual({ min: 2, max: 6 });
  });

  it('refuses a number that is not decided, naming it and its question', () => {
    expect(() => read(PART, 'waiting')).toThrow(NotDecidedError);
    expect(() => read(PART, 'waiting')).toThrow('waiting has no value yet: it waits for Q99');
  });

  it('reads a candidate put in place of a number that is not decided', () => {
    expect(read({ ...PART, waiting: 6 }, 'waiting')).toBe(6);
  });
});

describe('isNotDecided', () => {
  it('tells a waiting number from any decided value', () => {
    expect(isNotDecided(PART.waiting)).toBe(true);
    for (const value of [0, 7, 'no limit', null, undefined, [1, 3], { min: 2, max: 6 }]) {
      expect(isNotDecided(value)).toBe(false);
    }
  });
});
