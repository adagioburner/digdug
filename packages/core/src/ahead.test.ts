import type { RockType } from '@digdug/config';
import { describe, expect, it } from 'vitest';

import { toolForDig, toolForRock, whyIllegal, whyNoTool } from './legal.ts';
import { endingIsAPass, passEndsTheGame } from './passing.ts';
import { at, buy, digAt, digs, END_TURN, gameOn, play } from './testing.ts';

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

describe('toolForRock and whyNoTool', () => {
  it('say what a dig of each rock takes, as toolForDig and whyIllegal say it of a hex', () => {
    const states = [
      gameOn(BOARD, { tools: TOOLS }),
      gameOn(BOARD, { tools: TOOLS, money: [0, 50, 50] }),
      play(gameOn(BOARD, { tools: TOOLS }), digs(3, 1), digs(2, 1), digs(1, 1)).state,
      play(gameOn(BOARD, { tools: TOOLS }), END_TURN).state,
    ];
    // Column by column along the top: sand, clay, ice, slate; the top of the lowered columns is their second line.
    const top = [[1, 'sand'], [3, 'clay'], [5, 'ice'], [7, 'slate'], [8, 'limestone']] as const;
    for (const state of states) {
      for (const [col, rock] of top) {
        const hex = at(state, col, 1);
        expect(toolForRock(state, rock)).toEqual(toolForDig(state, hex));
        // In the middle of a turn a hex can be refused for its place as well.
        const why = whyIllegal(state, digAt(state, col, 1));
        if (state.turn.cleared.length === 0) expect(whyNoTool(state, rock)).toBe(why);
      }
    }
  });

  it('tell a rock nobody has a tool for from one whose tools were used, and both from too few coins', () => {
    const state = gameOn(BOARD, { tools: TOOLS, money: [1, 50, 50] });
    expect(toolForRock(state, 'sand')).toEqual({ owner: 0, tool: 0, fee: 0 });
    expect(toolForRock(state, 'ice')).toEqual({ owner: 1, tool: 1, fee: 1 });
    expect(whyNoTool(state, 'ice')).toBeNull();
    expect(toolForRock(state, 'slate')).toBeNull();
    expect(whyNoTool(state, 'slate')).toBe('nobody has a tool for this rock');

    // Ann digs ice with Ben's tool for her only coin; Cat's ice tool is left, and she cannot pay for it.
    const poor = play(state, digs(5, 1)).state;
    expect(toolForRock(poor, 'ice')).toEqual({ owner: 2, tool: 0, fee: 1 });
    expect(whyNoTool(poor, 'ice')).toBe('too few coins for the fee');

    const used = play(gameOn(BOARD, { tools: [['clay'], ['sand']] }), digs(3, 1)).state;
    expect(toolForRock(used, 'clay')).toBeNull();
    expect(whyNoTool(used, 'clay')).toBe('every tool for this rock was already used this turn');
  });
});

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
