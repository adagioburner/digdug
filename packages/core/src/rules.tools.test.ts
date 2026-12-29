import { DEFAULT_CONFIG, GDD_RULES, ROCK_TYPES, type RockType } from '@digdug/config';
import { describe, expect, it } from 'vitest';

import { boardFromText } from './board.ts';
import { legalActions, whyIllegal } from './legal.ts';
import { createGame, type GameState } from './state.ts';
import { at, buy, digAt, digs, END_TURN, gameOn, moneyOf, play, RULES, toolsOf } from './testing.ts';

/** GDD §3, statement by statement. */

const BOARD = `
sa    cl    sa
   sa    cl
sa    cl    sa
   sa    cl
li    li    li
   li    li
li    li    Au
   li    li
`;

/** A new game with these starting tools, as `createGame` makes it. */
function start(...tools: RockType[][]): GameState {
  const market: RockType[] = ['ice', 'limestone', 'slate', 'granite', 'basalt'];
  return createGame({ rules: RULES, board: boardFromText(BOARD), tools, market });
}

describe(GDD_RULES.excavatorOfTools, () => {
  it('fills up to n_tools_max tools and no further', () => {
    const four = gameOn(BOARD, { tools: [['sand', 'sand', 'clay', 'clay'], ['sand']] });
    const five = play(four, buy(0)).state;
    expect(toolsOf(five, 0)).toHaveLength(DEFAULT_CONFIG.game.n_tools_max);
    expect(whyIllegal(five, buy(1))).toBe('the excavator is full, so a tool has to go first');
  });

  it('digs with each of its tools', () => {
    const { state } = play(gameOn(BOARD, { tools: [['sand', 'clay'], ['ice']] }), digs(2, 1), digs(3, 1));
    expect(state.turn.cleared).toEqual([at(state, 2, 1), at(state, 3, 1)]);
  });
});

describe(GDD_RULES.toolClearsOneRock, () => {
  it('digs its own rock and none of the others', () => {
    const everyRock = `
sa    ic    sl    ba
   cl    li    gr    Au
`;
    for (const rock of ROCK_TYPES) {
      const state = gameOn(everyRock, { tools: [[rock], []] });
      const dug = legalActions(state).flatMap((action) => (action.type === 'dig' ? [state.board.cells[action.hex]] : []));
      expect(dug, rock).toEqual([rock]);
    }
  });

  it('says so when nobody has a tool for the rock', () => {
    const state = gameOn(BOARD, { tools: [['clay'], []] });
    expect(whyIllegal(state, digAt(state, 1, 1))).toBe('nobody has a tool for this rock');
  });
});

describe(GDD_RULES.startOfPlay, () => {
  it('gives each player the tools they chose and starting_money', () => {
    const state = start(['ice', 'basalt'], ['clay', 'sand'], ['slate', 'granite']);
    expect([0, 1, 2].map((seat) => toolsOf(state, seat))).toEqual([['ice', 'basalt'], ['clay', 'sand'], ['slate', 'granite']]);
    expect(moneyOf(state)).toEqual([50, 50, 50]);
  });

  it('starts with seat 1, on an untouched board', () => {
    const state = start(['sand', 'clay'], ['sand', 'clay']);
    expect(state).toMatchObject({ onTurn: 0, turn: { number: 1, cleared: [], bought: 0 }, result: null, nuggetsLeft: 1 });
    expect(state.empty).not.toContain(true);
  });
});

describe(GDD_RULES.startingToolNumbers, () => {
  it('takes 2 tools for each player, no fewer and no more', () => {
    expect(() => start(['sand', 'clay'], ['sand'])).toThrow('a player starts with 2 tools, and seat 1 has 1');
    expect(() => start(['sand', 'clay', 'ice'], ['sand', 'clay'])).toThrow('a player starts with 2 tools, and seat 0 has 3');
  });

  it('leaves room for three more', () => {
    const { state } = play(start(['sand', 'clay'], ['sand', 'clay']), buy(0), buy(1), buy(2));
    expect(toolsOf(state, 0)).toHaveLength(5);
    expect(whyIllegal(state, buy(3))).toBe('the excavator is full, so a tool has to go first');
  });
});

describe(GDD_RULES.startingToolFreeAndAny, () => {
  it('lets every rock be chosen, by two players at once, at no cost', () => {
    for (const rock of ROCK_TYPES) {
      const state = start([rock, 'sand'], [rock, 'sand']);
      expect([toolsOf(state, 0), toolsOf(state, 1)]).toEqual([[rock, 'sand'], [rock, 'sand']]);
      expect(moneyOf(state)).toEqual([50, 50]);
    }
  });
});

describe(GDD_RULES.bothStartingTools, () => {
  it('lets the second tool be any of the seven too, for free', () => {
    for (const first of ROCK_TYPES) {
      for (const second of ROCK_TYPES) {
        const state = start([first, second], ['sand', 'clay']);
        expect(toolsOf(state, 0)).toEqual([first, second]);
        expect(moneyOf(state)).toEqual([50, 50]);
      }
    }
  });
});

describe(GDD_RULES.twoStartingToolsAlike, () => {
  it('starts with two tools for the same rock, and digs it twice in the first turn', () => {
    const { state } = play(start(['sand', 'sand'], ['clay', 'clay']), digs(1, 1), digs(2, 1));
    expect(state.turn.cleared).toHaveLength(2);
  });
});

describe(GDD_RULES.excavatorHasNoPlace, () => {
  it('lets any player dig at any side of the board, wherever they dug before', () => {
    const everywhere = play(gameOn(BOARD), digs(1, 1), END_TURN, digs(5, 1), END_TURN, digs(5, 2), END_TURN, digs(1, 2)).state;
    expect(everywhere.empty.filter(Boolean)).toHaveLength(4);
  });

  it('offers both players the same hexes', () => {
    const hexes = (state: GameState): Set<number> =>
      new Set(legalActions(state).flatMap((action) => (action.type === 'dig' ? [action.hex] : [])));
    const first = gameOn(BOARD);
    expect(hexes(play(first, END_TURN).state)).toEqual(hexes(first));
  });
});

describe(GDD_RULES.twoToolsAlike, () => {
  it('digs the same rock twice in a turn with them, and not a third time', () => {
    const state = gameOn(BOARD, { tools: [['sand', 'sand'], []] });
    const { state: twice } = play(state, digs(1, 1), digs(2, 1));
    expect(twice.players[0]?.tools).toEqual([
      { rock: 'sand', used: true },
      { rock: 'sand', used: true },
    ]);
    expect(whyIllegal(twice, digAt(twice, 1, 2))).toBe('every tool for this rock was already used this turn');
  });
});
