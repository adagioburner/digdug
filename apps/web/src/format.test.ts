import { GAME_CONFIG, PLAY_CONFIG } from '@digdug/config';
import { describe, expect, it } from 'vitest';

import { inWords } from './format.ts';

describe('inWords', () => {
  it.each([
    [GAME_CONFIG.starting_money, '50'],
    [GAME_CONFIG.market_replacement_price, '0'],
    [GAME_CONFIG.purchases_per_turn_max, 'no limit'],
    [GAME_CONFIG.players, '2 to 6'],
    [GAME_CONFIG.rock_types, 'sand, clay, ice, limestone, slate, granite, basalt'],
    [PLAY_CONFIG.excavator_pictures, 'not decided yet (Q43)'],
    [GAME_CONFIG.board_height, '24 for 2, 36 for 3, 48 for 4, 60 for 5, 72 for 6'],
    [PLAY_CONFIG.online_game_days, 'choices 1, 3, 7, 14, start 3'],
    [PLAY_CONFIG.computer_thinking_seconds, '1 to 60, start 10'],
  ])('puts %j into words', (value, words) => {
    expect(inWords(value)).toBe(words);
  });
});
