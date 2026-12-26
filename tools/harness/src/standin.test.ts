import { DEFAULT_CONFIG, type RockType } from '@digdug/config';
import { type Action, applyAction, boardFromText, createGame, type GameState, hexId, rulesOf } from '@digdug/core';
import { describe, expect, it } from 'vitest';

import { type StandIn, standInAction, standInStartingTools } from './standin.ts';

const { standin: knobs } = DEFAULT_CONFIG.engineering;
const rules = rulesOf(DEFAULT_CONFIG.game);

/** A game in its first turn with these tools for each seat, and this market of rocks and prices. */
function game(text: string, tools: RockType[][], market: [RockType, number][] = [], money = 50): GameState {
  const start = createGame({
    rules,
    board: boardFromText(text),
    tools: tools.map((): RockType[] => ['sand', 'sand']),
    market: ['sand', 'sand', 'sand', 'sand', 'sand'],
  });
  return {
    ...start,
    players: tools.map((own) => ({ money, tools: own.map((rock) => ({ rock, used: false })) })),
    market: start.market.map((offer, spot) => {
      const [rock, price] = market[spot] ?? ['sand', 10];
      return { ...offer, rock, price };
    }),
  };
}

function act(state: GameState, kind: StandIn = 'uses-all'): Action {
  return standInAction(state, kind, knobs);
}

/** The dig of a hex, by column and row from 1, with a tool named by its owner and place. */
function dig(state: GameState, col: number, row: number, owner: number, tool: number): Action {
  return { type: 'dig', hex: hexId(state.board, col - 1, row - 1), owner, tool };
}

describe('a stand-in with a nugget in reach', () => {
  // The nugget at column 2, row 2 is one dig of slate away, or two of sand; another lies far below.
  const board = `
sa    gr    gr
   sl    gr
sa    gr    gr
   Au    gr
gr    gr    gr
   gr    gr
gr    gr    gr
   gr    gr
gr    gr    gr
   gr    gr
gr    gr    Au
   gr    gr
`;

  it('takes the way that costs least, though it is longer', () => {
    const state = game(board, [['sand', 'sand'], ['slate']]);
    expect(act(state)).toEqual(dig(state, 1, 1, 0, 0));
  });

  it('takes the shortest of those that cost the same', () => {
    const state = game(board, [['sand', 'sand', 'slate'], []]);
    expect(act(state)).toEqual(dig(state, 2, 1, 0, 2));
  });

  it('uses someone else’s tool for the fee, unless it is one that never does', () => {
    const state = game(board, [['basalt'], ['slate']], [['slate', 3]]);
    expect(act(state)).toEqual(dig(state, 2, 1, 1, 0));
    expect(act(state, 'own-only')).toEqual({ type: 'buy', spot: 0, discard: null });
  });

  it('buys a tool that costs more than the nugget, when it has none this turn', () => {
    const state = game(board, [['basalt'], []], [['clay', 1], ['slate', 9]]);
    expect(act(state)).toEqual({ type: 'buy', spot: 1, discard: null });
  });

  it('cannot spend what it does not have', () => {
    const state = game(board, [['basalt'], ['slate']], [['slate', 9]], 0);
    expect(act(state)).toEqual({ type: 'endTurn' });
  });

  it('gets rid of the tool with the least rock left, but for those it needs', () => {
    // Two hexes of sand on the only way, three of ice, four of clay; it needs the sand tool it has and one more.
    const state = game(`
sa    li    li
   sl    li
sa    li    li
   Au    li
li    cl    ic
   cl    ic
li    cl    ic
   cl    li
li    li    Au
   li    li
`, [['sand', 'clay', 'ice', 'clay', 'clay'], []], [['sand', 2]]);
    expect(act(state)).toEqual({ type: 'buy', spot: 0, discard: 2 });
  });
});

describe('a stand-in that has collected a nugget this turn', () => {
  // Digging column 1, row 1 collects the first nugget. The slate under it is beside the second.
  const board = `
sa    gr    gr
   Au    gr
gr    gr    gr
   sl    gr
gr    gr    gr
   Au    gr
gr    gr    gr
   gr    gr
gr    gr    Au
   gr    gr
`;
  const after = (slate: number): GameState => {
    const state = game(board, [['sand'], []], [['slate', slate]]);
    return applyAction(state, act(state)).state;
  };

  it('buys a tool for another only when that pays', () => {
    expect(act(after(4))).toEqual({ type: 'buy', spot: 0, discard: null });
    expect(act(after(5))).toEqual({ type: 'endTurn' });
  });
});

describe('a stand-in with no nugget in reach', () => {
  // Seven digs down column 1, or six down column 5 and over: further than it looks for a run.
  const deep = `
sa    gr    cl
   gr    gr
sa    gr    cl
   gr    gr
sa    gr    cl
   gr    gr
sa    gr    cl
   gr    gr
sa    gr    cl
   gr    gr
sa    gr    gr
   gr    gr
sa    gr    gr
   gr    gr
Au    gr    gr
   gr    gr
`;

  it('digs towards one with its own tools', () => {
    const state = game(deep, [['clay', 'sand'], ['sand', 'sand']]);
    const first = act(state);
    expect(first).toEqual(dig(state, 1, 1, 0, 1));
    // Its one sand tool is used, and it does not go on with anyone else's.
    expect(act(applyAction(state, first).state)).toEqual({ type: 'endTurn' });
  });

  it('buys the tool it lacks on the way that needs the least buying', () => {
    const state = game(deep, [['basalt'], []], [['clay', 2], ['sand', 7], ['sand', 6]]);
    expect(act(state)).toEqual({ type: 'buy', spot: 2, discard: null });
  });

  it('buys the cheapest tool for a rock it has none for, when every way is closed', () => {
    const state = game(deep, [['basalt'], []], [['basalt', 1], ['clay', 4], ['ice', 3], ['ice', 3], ['basalt', 2]]);
    expect(act(state)).toEqual({ type: 'buy', spot: 2, discard: null });
  });

  it('passes when there is nothing for it to do', () => {
    const state = game(deep, [['basalt'], ['sand']], [['basalt', 1], ['basalt', 1], ['basalt', 1], ['basalt', 1], ['basalt', 1]]);
    expect(act(state)).toEqual({ type: 'endTurn' });
  });
});

describe('the starting tools of stand-ins', () => {
  it('are for the two rocks there are most of in the top quarter', () => {
    const board = boardFromText(`
cl    ic    cl
   ic    cl
ic    gr    cl
   sa    cl
sa    sa    sa
   sa    sa
sa    sa    sa
   sa    sa
sa    sa    sa
   sa    sa
sa    sa    sa
   sa    sa
sa    sa    sa
   sa    sa
sa    sa    Au
   sa    sa
`);
    expect(standInStartingTools(board, 3, DEFAULT_CONFIG)).toEqual(new Array(3).fill(['clay', 'ice']));
  });
});
