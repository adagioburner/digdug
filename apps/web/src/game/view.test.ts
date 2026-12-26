import { legalActions, whyIllegal } from '@digdug/core';
import { describe, expect, it } from 'vitest';

import { gameFrom, gameOnBoard, playAtRandom } from './testing.ts';
import { digsNow, nextDigs, offered, offers, rockCosts, sightOf } from './view.ts';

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

describe('sightOf', () => {
  const game = gameOnBoard(BOARD, [['sand', 'clay'], ['sand', 'ice']]);
  const { state } = game.view();

  it('tells rock, gold and an empty hex apart', () => {
    expect(sightOf(state, 0)).toEqual({ kind: 'rock', rock: 'sand', tool: { owner: 0, tool: 0, fee: 0 }, refusal: null });
    expect(sightOf(state, 4)).toEqual({ kind: 'rock', rock: 'ice', tool: { owner: 1, tool: 1, fee: 1 }, refusal: null });
    expect(sightOf(state, 6)).toEqual({ kind: 'nugget', coins: 5 });
    const dug = gameOnBoard(BOARD, [['sand', 'clay'], ['sand', 'ice']]);
    dug.act({ type: 'dig', hex: 0 });
    expect(sightOf(dug.view().state, 0)).toEqual({ kind: 'empty' });
  });

  it('says why a hex cannot be dug, in the words of the rules', () => {
    for (const hex of [5, 10, 12]) {
      const sight = sightOf(state, hex);
      expect(sight).toMatchObject({ kind: 'rock', refusal: 'the hex is not exposed' });
      expect(whyIllegal(state, { type: 'dig', hex })).toBe('the hex is not exposed');
    }
  });
});

describe('nextDigs', () => {
  it('marks nothing before a turn digs, and then only where it can go on', () => {
    const game = gameOnBoard(BOARD, [['sand', 'clay'], ['sand', 'ice']]);
    expect(nextDigs(game.view().state)).toEqual([]);
    expect(digsNow(game.view().state)).toEqual([0, 1, 2, 3, 4]);
    game.act({ type: 'dig', hex: 0 });
    // Beside the first column's top hex are the hex under it and the top of the second column, both sand: Ben's tool.
    expect(nextDigs(game.view().state)).toEqual([1, 5]);
    game.act({ type: 'endTurn' });
    expect(nextDigs(game.view().state)).toEqual([]);
  });
});

describe('rockCosts', () => {
  it('has every rock once, from the top of the board down', () => {
    const game = gameOnBoard(BOARD, [['sand', 'clay'], ['sand', 'ice']]);
    const costs = rockCosts(game.view().state);
    expect(costs.map(({ rock }) => rock)).toEqual(['sand', 'clay', 'ice', 'limestone', 'slate', 'granite', 'basalt']);
    expect(costs.map(({ tool }) => tool?.fee)).toEqual([0, 0, 1, undefined, undefined, undefined, undefined]);
    expect(costs[3]?.refusal).toBe('nobody has a tool for this rock');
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

  it('has nothing at the spot of a tool bought this turn, and says when the coins are too few', () => {
    const game = gameOnBoard(BOARD, [['sand', 'clay'], ['sand', 'ice']]);
    for (let i = 0; i < 5; i++) game.act({ type: 'buy', spot: i, discard: i < 3 ? null : 0 });
    expect(offers(game.view().state)).toEqual([null, null, null, null, null]);
    for (let turns = 0; turns < 2; turns++) game.act({ type: 'endTurn' });
    expect(offers(game.view().state)[4]).toMatchObject({ purchases: [], refusal: 'too few coins for the price' });
  });
});
