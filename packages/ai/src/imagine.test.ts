import { type Action, createRng, type GameState } from '@digdug/core';
import { describe, expect, it } from 'vitest';

import { at, buy, digAt, END_TURN, gameOn, play } from '../../core/src/testing.ts';
import { imagine } from './imagine.ts';

const numbers = { runDigsMax: 4, imaginedChoices: 3 };
const DEAR = [['basalt', 9], ['granite', 9], ['slate', 9], ['limestone', 9], ['ice', 9]] as const;

/** All that a player does here with one roll of the dice or another. */
function everything(state: GameState): Action[][] {
  const seen = new Map<string, Action[]>();
  for (let i = 0; i < 60; i++) {
    const actions = [...imagine(state, createRng(`dice-${i}`), numbers)];
    seen.set(JSON.stringify(actions), actions);
  }
  return [...seen.values()];
}

// Four nuggets under a hex of sand, clay, ice and limestone.
const board = `
sa    gr    cl    gr    ic    gr    li
   gr    gr    gr    gr    gr    gr
Au    gr    Au    gr    Au    gr    Au
   gr    gr    gr    gr    gr    gr
`;

describe('a player in an imagined game (Q33, part b)', () => {
  it('takes one of the three cheapest nuggets that pay, any of them', () => {
    const state = gameOn(board, { tools: [['sand', 'clay', 'ice', 'basalt'], ['limestone', 'basalt']], market: DEAR });
    // Its own three cost nothing. The fourth would pay too, at a coin, and is never taken.
    expect(everything(state)).toHaveLength(3);
    expect(everything(state)).toEqual(
      expect.arrayContaining([[digAt(state, 1, 1)], [digAt(state, 5, 1)], [digAt(state, 9, 1)]]),
    );
  });

  it('takes none that does not pay while others do', () => {
    const state = gameOn(board, { tools: [['sand', 'basalt'], ['basalt', 'basalt']], market: DEAR });
    expect(everything(state)).toEqual([[digAt(state, 1, 1)]]);
  });

  it('ends the turn when it is ahead and nothing pays', () => {
    const state = gameOn(board, { tools: [['basalt', 'basalt'], ['basalt', 'basalt']], market: DEAR, money: [51, 50] });
    expect(everything(state)).toEqual([[END_TURN]]);
  });

  it('takes the cheapest at a loss when it is not ahead and has none yet', () => {
    const market = [['basalt', 9], ['granite', 9], ['clay', 8], ['limestone', 9], ['ice', 9]] as const;
    const state = gameOn(board, { tools: [['basalt', 'basalt'], ['basalt', 'basalt']], market, money: [50, 50] });
    expect(everything(state)).toEqual([[buy(2), digAt(state, 5, 1)]]);
  });

  it('takes no second one at a loss', () => {
    const start = gameOn(board, { tools: [['sand', 'basalt'], ['basalt', 'basalt']], market: DEAR, money: [40, 50] });
    const { state } = play(start, digAt(start, 1, 1));
    // The rock beside it would lead on to the next nugget, for more than that brings.
    expect(everything(state)).toEqual([[END_TURN]]);
  });

  it('ends the turn with nothing in reach', () => {
    const state = gameOn(board, { tools: [['basalt', 'basalt'], ['basalt', 'basalt']], market: DEAR, money: [3, 50] });
    expect(everything(state)).toEqual([[END_TURN]]);
  });

  it('passes to win, whatever it could still collect', () => {
    const state = gameOn(board, { tools: [['sand', 'basalt'], ['basalt', 'basalt']], market: DEAR, money: [51, 50] });
    expect(everything({ ...state, passesInARow: 1 })).toEqual([[END_TURN]]);
    // Not when that would share the win, or when someone would still move after it.
    const level = gameOn(board, { tools: [['sand', 'basalt'], ['basalt', 'basalt']], market: DEAR, money: [50, 50] });
    expect(everything({ ...level, passesInARow: 1 })).toEqual([[{ type: 'dig', hex: at(state, 1, 1) }]]);
    expect(everything(state)).toEqual([[{ type: 'dig', hex: at(state, 1, 1) }]]);
  });
});
