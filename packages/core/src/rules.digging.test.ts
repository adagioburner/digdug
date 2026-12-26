import { GDD_RULES, type RockType } from '@digdug/config';
import { describe, expect, it } from 'vitest';

import type { Dig } from './actions.ts';
import { exposedHexes, isExposed } from './exposure.ts';
import { legalActions, whyIllegal } from './legal.ts';
import type { GameState } from './state.ts';
import { at, digAt, digs, END_TURN, gameOn, moneyOf, play } from './testing.ts';

/** GDD §4, statement by statement. */

const BOARD = `
sa    sa    sa    sa
   cl    cl    cl
sa    sa    sa    sa
   cl    cl    cl
sa    sa    sa    sa
   cl    cl    cl
sa    sa    Au    sa
   cl    cl    cl
`;

const PLENTY: RockType[] = ['sand', 'sand', 'sand', 'clay', 'clay'];

const plenty = (): GameState => gameOn(BOARD, { tools: [PLENTY, PLENTY] });

/** A dig with a tool named outright, whether or not the rules allow it. */
function dig(state: GameState, col: number, row: number, owner: number, tool: number): Dig {
  return { type: 'dig', hex: at(state, col, row), owner, tool };
}

describe(GDD_RULES.diggingClearsAHex, () => {
  it('empties the hex, and leaves every other as it was', () => {
    const before = plenty();
    const { state, events } = play(before, digs(3, 1));
    expect(state.empty.flatMap((is, hex) => (is ? [hex] : []))).toEqual([at(state, 3, 1)]);
    expect(events).toEqual([{ type: 'dug', seat: 0, hex: at(state, 3, 1), rock: 'sand', owner: 0, tool: 0 }]);
  });

  it('cannot be done to a hex twice, or to one that is not there', () => {
    const { state } = play(plenty(), digs(3, 1));
    expect(whyIllegal(state, dig(state, 3, 1, 0, 1))).toBe('the hex is already empty');
    expect(whyIllegal(state, { type: 'dig', hex: 7 * 4, owner: 0, tool: 1 })).toBe('there is no such hex');
    expect(whyIllegal(state, { type: 'dig', hex: -1, owner: 0, tool: 1 })).toBe('there is no such hex');
  });
});

describe(GDD_RULES.onlyExposedHexes, () => {
  it('refuses a hex with rock all around it', () => {
    const state = plenty();
    expect(whyIllegal(state, dig(state, 3, 2, 0, 0))).toBe('the hex is not exposed');
  });

  it('exposes the hexes around a cleared one', () => {
    const before = plenty();
    const { state } = play(before, digs(3, 1));
    // Column 3 is a high one, so it touches the first rows of columns 2 and 4, already on the surface.
    expect(exposedHexes(state).filter((hex) => !isExposed(before, hex))).toEqual([at(state, 3, 2)]);
    const further = play(state, digs(4, 1)).state;
    expect(exposedHexes(further).filter((hex) => !isExposed(state, hex))).toEqual([
      at(state, 4, 2),
      at(state, 5, 2),
    ]);
  });
});

describe(GDD_RULES.surfaceIsTheTop, () => {
  it('starts with the top hex of every column, and nothing at the sides or the bottom', () => {
    const state = plenty();
    expect(exposedHexes(state)).toEqual([1, 2, 3, 4, 5, 6, 7].map((col) => at(state, col, 1)));
    for (const [col, row] of [[1, 2], [7, 3], [1, 4], [4, 4]] as const) {
      expect(whyIllegal(state, dig(state, col, row, 0, col % 2 === 1 ? 0 : 3)), `c${col} r${row}`).toBe('the hex is not exposed');
    }
  });
});

describe(GDD_RULES.whatIsExposed, () => {
  it('exposes what touches an empty hex, one whose nugget was collected included', () => {
    const state = gameOn(`
sa    ..    sa
   cl    cl
sa    ..    sa
   cl    ..
sa    sa    sa
   cl    Au
`);
    const exposed = [[1, 1], [2, 1], [4, 1], [5, 1], [2, 2], [5, 2], [3, 3], [5, 3]] as const;
    expect(exposedHexes(state)).toEqual(exposed.map(([col, row]) => at(state, col, row)).sort((a, b) => a - b));
  });

  it('exposes the hexes around a collected nugget', () => {
    const { state } = play(gameOn(`
sa    sa    sa
   Au    sa
sa    sa    sa
   sa    sa
sa    sa    Au
   sa    sa
`), digs(1, 1));
    expect(state.empty[at(state, 2, 1)]).toBe(true);
    expect([[1, 2], [3, 2], [2, 2]].every(([col, row]) => isExposed(state, at(state, col as number, row as number)))).toBe(true);
  });
});

describe(GDD_RULES.onePlaceATurn, () => {
  it('refuses a second place in the same turn, and allows it in the next', () => {
    const { state } = play(plenty(), digs(1, 1));
    expect(whyIllegal(state, dig(state, 7, 1, 0, 1))).toBe('the hex does not touch what was cleared this turn');
    expect(play(state, END_TURN, digs(7, 1)).state.empty[at(state, 7, 1)]).toBe(true);
  });

  it('counts a hex where a nugget was as part of the place', () => {
    // The nugget at column 3, row 2 joins column 3, row 1 to column 3, row 3.
    const state = gameOn(`
sa    sa    sa
   cl    cl
sa    Au    sa
   cl    cl
sa    sa    sa
   cl    cl
sa    sa    Au
   cl    cl
`, { tools: [['sand', 'sand'], []] });
    const { state: after } = play(state, digs(3, 1), digs(3, 3));
    expect(after.turn.cleared).toEqual([at(state, 3, 1), at(state, 3, 2), at(state, 3, 3)]);
  });
});

describe(GDD_RULES.onePlaceDigByDig, () => {
  it('lets each dig touch any hex emptied this turn, not only the last', () => {
    const { state } = play(plenty(), digs(3, 1), digs(4, 1), digs(2, 1), digs(1, 1));
    expect(state.turn.cleared).toHaveLength(4);
  });

  it('does not count what was emptied on earlier turns', () => {
    const { state } = play(plenty(), digs(1, 1), END_TURN, digs(5, 1));
    // Column 1, row 2 touches column 1, row 1, which the other player cleared a turn ago.
    expect(isExposed(state, at(state, 1, 2))).toBe(true);
    expect(whyIllegal(state, dig(state, 1, 2, 1, 1))).toBe('the hex does not touch what was cleared this turn');
  });
});

describe(GDD_RULES.toolOnceATurn, () => {
  it('refuses the same tool a second time, until the next turn', () => {
    const { state } = play(gameOn(BOARD, { tools: [['sand'], []] }), digs(1, 1));
    expect(whyIllegal(state, dig(state, 1, 2, 0, 0))).toBe('the tool was already used this turn');
    expect(play(state, END_TURN, END_TURN, digs(1, 2)).state.empty[at(state, 1, 2)]).toBe(true);
  });

  it('refuses it to the others as well, within the turn', () => {
    const { state } = play(gameOn(BOARD, { tools: [[], ['sand']] }), digs(1, 1));
    expect(whyIllegal(state, dig(state, 1, 2, 1, 0))).toBe('the tool was already used this turn');
  });
});

describe(GDD_RULES.noOtherLimit, () => {
  it('lets a player use every tool there is in one turn, their own and everyone else’s', () => {
    const tools: RockType[][] = [['sand', 'clay'], ['sand', 'clay'], ['sand', 'clay']];
    const state = gameOn(BOARD, { tools });
    // Down column 1 and column 2 side by side: sand, clay, sand, clay, sand, clay.
    const after = play(state, digs(1, 1), digs(2, 1), digs(1, 2), digs(2, 2), digs(1, 3), digs(2, 3)).state;
    expect(after.players.flatMap(({ tools: own }) => own).every(({ used }) => used)).toBe(true);
    expect(moneyOf(after)).toEqual([50 - 4, 50 + 2, 50 + 2]);
    expect(legalActions(after).some(({ type }) => type === 'dig')).toBe(false);
  });
});

describe(GDD_RULES.ownerCanStillUseIt, () => {
  it('gives the owner their tool back for their own turn', () => {
    const { state } = play(gameOn(BOARD, { tools: [[], ['sand']] }), digs(1, 1), END_TURN, digs(1, 2));
    expect(state.empty[at(state, 1, 2)]).toBe(true);
    expect(moneyOf(state)).toEqual([49, 51]);
  });
});

describe(GDD_RULES.payTheOwner, () => {
  it('moves 1 coin from the player to the owner, and none for a tool of one’s own', () => {
    const own = play(gameOn(BOARD), digs(1, 1));
    expect(moneyOf(own.state)).toEqual([50, 50]);

    const state = gameOn(BOARD, { tools: [[], [], ['sand']] });
    const { state: after, events } = play(state, digs(1, 1));
    expect(moneyOf(after)).toEqual([49, 50, 51]);
    expect(events).toContainEqual({ type: 'feePaid', from: 0, to: 2, coins: 1 });
  });
});

describe(GDD_RULES.feeForEachDig, () => {
  it('is paid again for a second dig with the same owner’s tools', () => {
    const { state } = play(gameOn(BOARD, { tools: [[], ['sand', 'clay']] }), digs(1, 1), digs(2, 1));
    expect(moneyOf(state)).toEqual([48, 52]);
  });
});

describe(GDD_RULES.feeWhenUsed, () => {
  const beside = `
sa    sa    sa
   Au    cl
sa    sa    sa
   cl    cl
sa    sa    Au
   cl    cl
`;

  it('comes out of the coins the player had before the nugget', () => {
    const state = gameOn(beside, { tools: [[], ['sand']], money: [0, 0] });
    expect(whyIllegal(state, dig(state, 1, 1, 1, 0))).toBe('too few coins for the fee');
  });

  it('can be the last coin, with the nugget paid after it', () => {
    const { state, events } = play(gameOn(beside, { tools: [[], ['sand']], money: [1, 0] }), digs(1, 1));
    expect(moneyOf(state)).toEqual([5, 1]);
    expect(events.map(({ type }) => type)).toEqual(['dug', 'feePaid', 'nuggetCollected']);
  });

  it('leaves a player with no coins their own tools', () => {
    const state = gameOn(BOARD, { tools: [['sand'], ['sand']], money: [0, 0] });
    expect(digAt(state, 1, 1).owner).toBe(0);
  });
});

describe(GDD_RULES.ownerCannotRefuse, () => {
  it('offers every tool of every other player, whatever the owner has done with it', () => {
    const state = gameOn(BOARD, { tools: [[], ['sand'], ['clay', 'sand']] });
    const offered = legalActions(state).flatMap((action) => (action.type === 'dig' && action.hex === 0 ? [[action.owner, action.tool]] : []));
    expect(offered).toEqual([[1, 0], [2, 1]]);
  });
});
