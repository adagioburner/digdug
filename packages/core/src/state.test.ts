import { DEFAULT_CONFIG, GAME_CONFIG, type RockType } from '@digdug/config';
import { describe, expect, it } from 'vitest';

import { boardFromText } from './board.ts';
import { createGame, type GameSetup, richest, roundOf, RULE_NAMES, rulesOf } from './state.ts';
import { END_TURN, gameOn, play, RULES } from './testing.ts';

const BOARD = boardFromText(`
sa    sa    sa
   sa    sa
sa    sa    Au
   sa    sa
`);

const SETUP: GameSetup = {
  rules: RULES,
  board: BOARD,
  tools: [['sand', 'clay'], ['ice', 'basalt']],
  market: ['sand', 'clay', 'ice', 'slate', 'basalt'],
};

describe('the rules a game carries', () => {
  // GDD §9's numbers that only the making of a board, or the measuring of games, reads.
  const NOT_RULES_OF_PLAY = [
    'board_width',
    'board_height',
    'turns',
    'lower_columns',
    'n_rock_types',
    'nugget_distance_average',
    'nugget_distance_min',
    'nugget_free_rows',
    'cluster_columns',
    'cluster_size_max',
    'rocks_by_depth',
  ];

  it('are every number of the game but those about the board', () => {
    // A new row of GDD §9 fails here until it is put on one side or the other.
    expect([...RULE_NAMES, ...NOT_RULES_OF_PLAY].sort()).toEqual(Object.keys(GAME_CONFIG).sort());
    expect(rulesOf(DEFAULT_CONFIG.game)).toEqual(
      Object.fromEntries(Object.entries(GAME_CONFIG).filter(([name]) => !NOT_RULES_OF_PLAY.includes(name))),
    );
  });
});

describe('createGame', () => {
  it('starts every player with their tools and money, and the market at its starting price', () => {
    expect(createGame(SETUP)).toEqual({
      rules: RULES,
      board: BOARD,
      empty: new Array(10).fill(false),
      players: [
        { money: 50, tools: [{ rock: 'sand', used: false }, { rock: 'clay', used: false }] },
        { money: 50, tools: [{ rock: 'ice', used: false }, { rock: 'basalt', used: false }] },
      ],
      market: SETUP.market.map((rock) => ({ rock, price: 10 })),
      onTurn: 0,
      turn: { number: 1, cleared: [], bought: 0 },
      passesInARow: 0,
      nuggetsLeft: 1,
      result: null,
    });
  });

  it.each([
    ['one player', { tools: [['sand', 'clay']] }, 'a game takes 2 to 6 players, not 1'],
    ['seven players', { tools: new Array(7).fill(['sand', 'clay']) }, 'a game takes 2 to 6 players, not 7'],
    ['a rock that is no rock', { tools: [['sand', 'clay'], ['sand', 'nugget']] }, 'no rock called “nugget”'],
    ['a market with four tools', { market: SETUP.market.slice(1) }, 'the market has 5 tools, not 4'],
    ['a market with two tools for one rock', { market: ['sand', 'clay', 'ice', 'slate', 'clay'] }, 'this has two for clay'],
    ['a board with no nugget', { board: { ...BOARD, cells: BOARD.cells.map(() => 'sand') } }, 'has nothing to play for'],
  ] as [string, object, string][])('refuses %s', (_, wrong, message) => {
    const setup = { ...SETUP, ...wrong } as GameSetup;
    expect(() => createGame(setup)).toThrow(RangeError);
    expect(() => createGame(setup)).toThrow(message);
  });
});

describe('roundOf', () => {
  it('counts a round for every turn of all the players', () => {
    const rocks: RockType[] = ['sand'];
    let state = gameOn(`
sa    sa    sa
   sa    sa
sa    sa    sa
   sa    Au
`, { tools: [rocks, rocks, rocks] });
    const rounds = [roundOf(state)];
    for (let turn = 2; turn <= 7; turn++) {
      state = play(state, { type: 'buy', spot: 0, discard: null }, END_TURN).state;
      rounds.push(roundOf(state));
    }
    expect(rounds).toEqual([1, 1, 1, 2, 2, 2, 3]);
  });
});

describe('richest', () => {
  it('gives everyone with the most money', () => {
    const players = [3, 9, 0, 9].map((money) => ({ money, tools: [] }));
    expect(richest(players)).toEqual([1, 3]);
  });
});
