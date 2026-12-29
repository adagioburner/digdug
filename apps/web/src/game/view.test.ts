import { legalActions } from '@digdug/core';
import { describe, expect, it } from 'vitest';

import { gameFrom, gameOnBoard, playAtRandom } from './testing.ts';
import { digsNow, offered, offers } from './view.ts';

const BOARD = `
sa    cl    ic
   sa    cl
sa    cl    ic
   Au    cl
sa    cl    ic
   sa    Au
`;

describe('what the screen offers', () => {
  it('is what the rules allow, no more and no less, all through whole games', () => {
    let states = 0;
    for (let i = 0; i < 24; i++) {
      const players = 2 + (i % 5);
      playAtRandom(gameFrom(`offered-${i}`, players), `play-${i}`, {
        actions: 120,
        look: (state) => {
          states++;
          expect(offered(state)).toEqual(legalActions(state));
        },
      });
    }
    expect(states).toBeGreaterThan(1500);
  });
});

describe('digsNow', () => {
  it("has every hex that can be dug, free with a tool of their own and for a coin with another player's", () => {
    const game = gameOnBoard(BOARD, [['sand', 'clay'], ['sand', 'ice']]);
    // The whole top of the board: sand, sand, clay, clay, and ice, which only Ben has a tool for.
    expect([...digsNow(game.view().state)]).toEqual([[0, 0], [1, 0], [2, 0], [3, 0], [4, 1]]);
  });

  it("has only what touches the turn's own digs once it has one, at what it costs by then", () => {
    const game = gameOnBoard(BOARD, [['sand', 'clay'], ['sand', 'ice']]);
    game.act({ type: 'dig', hex: 0 });
    // Beside the first column's top hex are the hex under it and the top of the second column, both sand: Ben's tool.
    expect([...digsNow(game.view().state)]).toEqual([[1, 1], [5, 1]]);
    game.act({ type: 'endTurn' });
    expect(digsNow(game.view().state).size).toBeGreaterThan(2);
  });
});

describe('offers', () => {
  it('asks for a tool to get rid of only when the excavator is full', () => {
    const game = gameOnBoard(BOARD, [['sand', 'clay'], ['sand', 'ice']]);
    expect(offers(game.view().state).map((offer) => offer?.purchases.map(({ discard }) => discard))).toEqual(new Array(5).fill([null]));
    // 2 tools and 3 more fill it; that is 30 of the 50 coins.
    for (let i = 0; i < 3; i++) game.act({ type: 'buy', spot: i, discard: null });
    expect(offers(game.view().state)[4]?.purchases.map(({ discard }) => discard)).toEqual([0, 1, 2, 3, 4]);
  });

  it('has nothing at the spot of a tool bought this turn, and no way to buy with too few coins', () => {
    const game = gameOnBoard(BOARD, [['sand', 'clay'], ['sand', 'ice']]);
    for (let i = 0; i < 5; i++) game.act({ type: 'buy', spot: i, discard: i < 3 ? null : 0 });
    expect(offers(game.view().state)).toEqual([null, null, null, null, null]);
    for (let turns = 0; turns < 2; turns++) game.act({ type: 'endTurn' });
    expect(offers(game.view().state)[4]).toMatchObject({ purchases: [] });
  });
});
