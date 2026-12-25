import { describe, expect, it } from 'vitest';

import { GAME_CONFIG, PLAY_CONFIG } from './index.ts';
import { isNotDecided, NotDecidedError, read } from './setting.ts';

describe('read', () => {
  it('returns a value that is decided', () => {
    expect(read(GAME_CONFIG, 'starting_money')).toBe(50);
    expect(read(GAME_CONFIG, 'players')).toEqual({ min: 2, max: 6 });
  });

  it.each([
    [GAME_CONFIG, 'board_width', 'Q13'],
    [GAME_CONFIG, 'board_height', 'Q13'],
    [GAME_CONFIG, 'lower_columns', 'Q41'],
    [PLAY_CONFIG, 'excavator_pictures', 'Q43'],
  ] as const)('refuses a number that is not decided, naming it and its question (%#)', (part, key, question) => {
    const attempt = (): unknown => read(part as object, key as never);
    expect(attempt).toThrow(NotDecidedError);
    expect(attempt).toThrow(`${key} has no value yet: it waits for ${question}`);
  });

  it('names the value to try first, where Andrei gave one', () => {
    expect(() => read(GAME_CONFIG, 'board_width')).toThrow('The value to try first is 10.');
  });

  it('reads a candidate put in place of a number that is not decided', () => {
    expect(read({ ...GAME_CONFIG, board_width: 12 }, 'board_width')).toBe(12);
  });
});

describe('isNotDecided', () => {
  it('tells a waiting number from any decided value', () => {
    expect(isNotDecided(GAME_CONFIG.board_width)).toBe(true);
    for (const value of [0, 7, 'no limit', null, undefined, [1, 3], { min: 2, max: 6 }]) {
      expect(isNotDecided(value)).toBe(false);
    }
  });
});
