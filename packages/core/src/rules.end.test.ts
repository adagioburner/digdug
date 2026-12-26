import { GDD_RULES } from '@digdug/config';
import { describe, expect, it } from 'vitest';

import { legalActions, whyIllegal } from './legal.ts';
import { richest } from './state.ts';
import { buy, digs, END_TURN, gameOn, marketOf, moneyOf, nuggetsStillThere, play } from './testing.ts';

/** GDD §7, statement by statement. */

/** One nugget left, under column 2. */
const LAST = `
sa    sa    sa
   sa    sa
sa    sa    sa
   Au    sa
sa    sa    sa
   sa    sa
`;

describe(GDD_RULES.endOnTheLastNugget, () => {
  it('ends with the last nugget, and the most money wins', () => {
    const state = gameOn(LAST, { money: [47, 50] });
    const { state: after, events } = play(state, digs(2, 1));
    expect(after.result).toEqual({ reason: 'last nugget', winners: [0] });
    expect(events.at(-1)).toEqual({ type: 'gameEnded', reason: 'last nugget', winners: [0] });
  });

  it('can be won by someone other than the one who collects it', () => {
    const { state } = play(gameOn(LAST, { money: [30, 50, 20] , tools: [['sand'], [], []] }), digs(2, 1));
    expect(state.result?.winners).toEqual([1]);
  });

  it('goes on while a nugget is left', () => {
    const { state } = play(gameOn(`
sa    sa    sa
   Au    sa
sa    sa    sa
   sa    sa
sa    sa    Au
   sa    sa
`), digs(1, 1));
    expect(state.nuggetsLeft).toBe(1);
    expect(state.result).toBeNull();
  });
});

describe(GDD_RULES.collectedIsDugOut, () => {
  it('counts the nuggets not yet collected, chains included', () => {
    const { state } = play(gameOn(`
sa    sa    sa
   Au    sa
sa    sa    sa
   Au    sa
sa    sa    Au
   sa    sa
`), digs(1, 1));
    expect(state.nuggetsLeft).toBe(1);
    expect(state.nuggetsLeft).toBe(nuggetsStillThere(state));
  });
});

describe(GDD_RULES.endsAtOnce, () => {
  it('ends in the middle of the turn, with nothing more to do', () => {
    const { state } = play(gameOn(LAST, { tools: [['sand', 'sand'], ['sand']] }), digs(2, 1));
    expect(state).toMatchObject({ onTurn: 0, turn: { number: 1 } });
    expect(legalActions(state)).toEqual([]);
    for (const action of [END_TURN, buy(0)]) expect(whyIllegal(state, action)).toBe('the game is over');
    expect(() => play(state, END_TURN)).toThrow('the game is over');
  });

  it('drops no price after it', () => {
    const { state } = play(gameOn(LAST), digs(2, 1));
    expect(marketOf(state).map(([, price]) => price)).toEqual([10, 10, 10, 10, 10]);
  });
});

describe(GDD_RULES.endWhenEveryonePasses, () => {
  it('ends with nuggets left, and the most money wins', () => {
    const { state, events } = play(gameOn(LAST, { money: [50, 52] }), END_TURN, END_TURN);
    expect(state.result).toEqual({ reason: 'everyone passed', winners: [1] });
    expect(events.at(-1)).toEqual({ type: 'gameEnded', reason: 'everyone passed', winners: [1] });
  });
});

describe(GDD_RULES.countOfPasses, () => {
  it('takes as many passes in a row as there are players', () => {
    for (const players of [2, 3, 4, 5, 6]) {
      let state = gameOn(LAST, { tools: new Array(players).fill(['sand']) });
      for (let pass = 1; pass < players; pass++) {
        state = play(state, END_TURN).state;
        expect(state.result).toBeNull();
      }
      expect(play(state, END_TURN).state.result?.reason).toBe('everyone passed');
    }
  });

  it('starts counting again after a turn in which something was done', () => {
    const three = gameOn(LAST, { tools: [['sand'], ['sand'], ['sand']] });
    const { state } = play(three, END_TURN, END_TURN, digs(5, 1), END_TURN, END_TURN, END_TURN);
    expect(state.passesInARow).toBe(2);
    expect(state.result).toBeNull();
    // The third pass in a row belongs to the player who dug before.
    expect(play(state, END_TURN).state).toMatchObject({ onTurn: 2, result: { reason: 'everyone passed' } });
  });

  it('drops no price after the last of them', () => {
    const { state } = play(gameOn(LAST), END_TURN, END_TURN);
    expect(marketOf(state).map(([, price]) => price)).toEqual([9, 9, 9, 9, 9]);
  });
});

describe(GDD_RULES.mayPass, () => {
  it('lets a player end their turn having done nothing, whatever they could have done', () => {
    const { state, events } = play(gameOn(LAST), END_TURN);
    expect(events[0]).toEqual({ type: 'turnEnded', seat: 0, passed: true });
    expect(state).toMatchObject({ onTurn: 1, turn: { number: 2 } });
  });
});

describe(GDD_RULES.whatAPassIs, () => {
  it('is a turn with no dig and no purchase', () => {
    const passed = (...moves: Parameters<typeof play>[1][]): boolean => {
      const { events } = play(gameOn(LAST, { tools: [['sand'], ['sand']] }), ...moves, END_TURN);
      return events.some((event) => event.type === 'turnEnded' && event.passed);
    };
    expect(passed()).toBe(true);
    expect(passed(digs(5, 1))).toBe(false);
    expect(passed(buy(0))).toBe(false);
  });

  it('does not end the game while someone buys', () => {
    const { state } = play(gameOn(LAST), END_TURN, buy(0), END_TURN, END_TURN);
    expect(state.result).toBeNull();
  });
});

describe(GDD_RULES.tieIsShared, () => {
  it('has everyone with the most money win', () => {
    const { state } = play(gameOn(LAST, { money: [45, 50, 20, 50], tools: [['sand'], [], [], []] }), digs(2, 1));
    expect(moneyOf(state)).toEqual([50, 50, 20, 50]);
    expect(state.result?.winners).toEqual([0, 1, 3]);
  });
});

describe(GDD_RULES.toolsCountForNothing, () => {
  it('has more tools win nothing', () => {
    const state = gameOn(LAST, { money: [50, 51], tools: [['basalt', 'basalt', 'granite', 'slate'], []] });
    expect(play(state, END_TURN, END_TURN).state.result?.winners).toEqual([1]);
    expect(richest(play(state, END_TURN, END_TURN).state.players)).toEqual([1]);
  });
});
