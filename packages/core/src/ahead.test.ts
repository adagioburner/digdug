import type { RockType } from '@digdug/config';
import { describe, expect, it } from 'vitest';

import { toolForDig } from './legal.ts';
import { endingIsAPass, passEndsTheGame } from './passing.ts';
import { at, buy, digs, END_TURN, gameOn, play } from './testing.ts';

/** What the engine says before anything is played, for the screens to show. */

const BOARD = `
sa    cl    ic    sl
   sa    cl    ic    li
sa    cl    ic    sl
   sa    cl    ic    li
Au    cl    ic    sl
   sa    cl    ic    li
`;
const TOOLS: RockType[][] = [['sand', 'clay'], ['sand', 'ice'], ['ice']];

describe('toolForDig', () => {
  it('has no tool for a nugget, nor for a hex off the board', () => {
    const state = gameOn(BOARD, { tools: TOOLS });
    expect(toolForDig(state, at(state, 1, 3))).toBeNull();
    expect(toolForDig(state, 1000)).toBeNull();
  });
});

describe('endingIsAPass and passEndsTheGame', () => {
  it('say beforehand what ending the turn would be, and whether it would end the game', () => {
    let state = gameOn(BOARD, { tools: TOOLS });
    const seen: [boolean, boolean][] = [];
    const look = (): void => {
      seen.push([endingIsAPass(state), passEndsTheGame(state)]);
    };
    look();
    state = play(state, END_TURN).state;
    look();
    state = play(state, digs(1, 1)).state;
    look();
    state = play(state, END_TURN, END_TURN, END_TURN).state;
    look();
    state = play(state, buy(0)).state;
    look();
    expect(seen).toEqual([
      [true, false],
      [true, false],
      [false, false],
      // Two of three have passed in a row, so a third pass ends it, and a purchase does not.
      [true, true],
      [false, false],
    ]);
  });
});
