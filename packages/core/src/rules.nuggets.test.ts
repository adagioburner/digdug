import { GDD_RULES } from '@digdug/config';
import { describe, expect, it } from 'vitest';

import { legalActions, whyIllegal } from './legal.ts';
import { at, digs, gameOn, moneyOf, play } from './testing.ts';

/** GDD §5, statement by statement. */

/** A nugget at column 2, row 2, and another out of the way at the bottom. */
const BOARD = `
sa    sa    sa
   cl    sa
sa    sa    sa
   Au    sa
sa    sa    sa
   sa    sa
sa    sa    Au
   sa    sa
`;

describe(GDD_RULES.collectBesideAClearedHex, () => {
  it('collects the nugget the moment a hex next to it is cleared', () => {
    const { state, events } = play(gameOn(BOARD, { tools: [['sand', 'clay'], []] }), digs(2, 1));
    expect(state.empty[at(state, 2, 2)]).toBe(true);
    expect(state.nuggetsLeft).toBe(1);
    expect(events.slice(1)).toEqual([{ type: 'nuggetCollected', seat: 0, hex: at(state, 2, 2), coins: 5 }]);
  });

  it('collects nothing from two hexes away', () => {
    // Column 1, row 1 touches column 2, row 1, which touches the nugget.
    const { state } = play(gameOn(BOARD), digs(1, 1));
    expect(state.nuggetsLeft).toBe(2);
    expect(moneyOf(state)).toEqual([50, 50]);
  });

  it('gives it to the player on turn, whoever’s tool it was', () => {
    const { state } = play(gameOn(BOARD, { tools: [[], ['clay']] }), digs(2, 1));
    expect(moneyOf(state)).toEqual([50 - 1 + 5, 50 + 1]);
  });
});

describe(GDD_RULES.nuggetReward, () => {
  it('pays 5 coins', () => {
    const { state } = play(gameOn(BOARD), digs(2, 1));
    expect(moneyOf(state)).toEqual([55, 50]);
  });
});

describe(GDD_RULES.noToolDigsANugget, () => {
  it('refuses to dig one, exposed or not, with any tool', () => {
    const state = gameOn(`
Au    sa    sa
   sa    sa
sa    sa    sa
   sa    Au
`, { tools: [['sand', 'clay', 'ice', 'limestone', 'slate'], ['granite', 'basalt']] });
    for (const [col, row] of [[1, 1], [4, 2]] as const) {
      for (const [owner, tool] of [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [1, 0], [1, 1]] as const) {
        expect(whyIllegal(state, { type: 'dig', hex: at(state, col, row), owner, tool })).toBe('no tool digs a nugget');
      }
    }
    expect(legalActions(state).some((action) => action.type === 'dig' && action.hex === at(state, 1, 1))).toBe(false);
  });
});

describe(GDD_RULES.chainOfNuggets, () => {
  // Down column 2 and over to column 3: each nugget touches the next, and only the first touches column 1, row 1.
  const chain = `
sa    sa    sa
   Au    sa
sa    sa    sa
   Au    sa
sa    sa    sa
   sa    Au
sa    Au    sa
   sa    sa
sa    sa    sa
   sa    Au
`;

  it('collects all of a chain with one dig, and only what is joined to it', () => {
    const { state, events } = play(gameOn(chain), digs(1, 1));
    expect(events.filter(({ type }) => type === 'nuggetCollected')).toEqual([
      { type: 'nuggetCollected', seat: 0, hex: at(state, 2, 1), coins: 5 },
      { type: 'nuggetCollected', seat: 0, hex: at(state, 2, 2), coins: 5 },
    ]);
    expect(moneyOf(state)).toEqual([60, 50]);
    expect(state.nuggetsLeft).toBe(3);
  });

  it('empties every hex of the chain, as part of the turn’s one place', () => {
    const { state } = play(gameOn(chain), digs(1, 1));
    const emptied = [at(state, 1, 1), at(state, 2, 1), at(state, 2, 2)];
    expect(state.turn.cleared).toEqual(emptied);
    expect(state.empty.flatMap((is, hex) => (is ? [hex] : []))).toEqual([...emptied].sort((a, b) => a - b));
  });

  it('goes round a corner', () => {
    // Column 5, row 2 touches the nugget at column 4, row 2, and that one the nugget at column 3, row 3.
    const { state } = play(gameOn(`
..    ..    ..
   ..    sa
sa    sa    sa
   sa    Au
sa    Au    sa
   sa    sa
`, { tools: [['sand'], []] }), digs(5, 2));
    expect(state.turn.cleared).toEqual([at(state, 5, 2), at(state, 4, 2), at(state, 3, 3)]);
    expect(moneyOf(state)).toEqual([60, 50]);
  });
});

describe(GDD_RULES.twoNuggetsAtOnce, () => {
  it('collects both nuggets that touch the cleared hex, though they do not touch each other', () => {
    const { state } = play(gameOn(`
Au    Au    sa
   sa    sa
sa    sa    sa
   sa    Au
`), digs(2, 1));
    expect(moneyOf(state)).toEqual([60, 50]);
    expect(state.nuggetsLeft).toBe(1);
  });
});
