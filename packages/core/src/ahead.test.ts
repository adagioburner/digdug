import type { RockType } from '@digdug/config';
import { describe, expect, it } from 'vitest';

import { toolForDig, toolsAtHand } from './legal.ts';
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

describe('toolsAtHand', () => {
  const NOBODY_DUG = [
    { owner: 1, fee: 0, canPay: true, tools: [{ place: 0, rock: 'sand' }, { place: 1, rock: 'ice' }] },
    { owner: 2, fee: 1, canPay: true, tools: [{ place: 0, rock: 'ice' }] },
    { owner: 0, fee: 1, canPay: true, tools: [{ place: 0, rock: 'sand' }, { place: 1, rock: 'clay' }] },
  ];

  it("has the player on turn's own for nothing, then everyone else's for the fee, round in turn order", () => {
    expect(toolsAtHand(play(gameOn(BOARD, { tools: TOOLS }), END_TURN).state)).toEqual(NOBODY_DUG);
  });

  it('leaves out a used tool whoever it belongs to, keeps an owner with none left, and has them all back the next turn', () => {
    const second = play(gameOn(BOARD, { tools: TOOLS }), END_TURN).state;
    // Ice with their own tool, then ice again with the third player's only one.
    const { state } = play(second, digs(5, 1), digs(5, 2));
    expect(toolsAtHand(state).map(({ owner, tools }) => [owner, tools])).toEqual([
      [1, [{ place: 0, rock: 'sand' }]],
      [2, []],
      [0, [{ place: 0, rock: 'sand' }, { place: 1, rock: 'clay' }]],
    ]);
    expect(toolsAtHand(play(state, END_TURN, END_TURN, END_TURN).state)).toEqual(NOBODY_DUG);
  });

  it("says that a player with no coins cannot pay for the others', and can use their own", () => {
    const state = gameOn(BOARD, { tools: TOOLS, money: [0, 50, 50] });
    expect(toolsAtHand(state).map(({ owner, canPay }) => [owner, canPay])).toEqual([[0, true], [1, false], [2, false]]);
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
