import { GDD_RULES, type RockType } from '@digdug/config';
import { describe, expect, it } from 'vitest';

import type { Action } from './actions.ts';
import { boardFromText } from './board.ts';
import { exposedHexes, isExposed } from './exposure.ts';
import { legalActions, toolForDig, whyIllegal } from './legal.ts';
import { canStartOver } from './passing.ts';
import { endedTurns, replay, type Step } from './replay.ts';
import { createGame, type GameSetup, type GameState } from './state.ts';
import { at, buy, digAt, digs, END_TURN, gameOn, moneyOf, play, RULES } from './testing.ts';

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

describe(GDD_RULES.diggingClearsAHex, () => {
  it('empties the hex, and leaves every other as it was', () => {
    const before = plenty();
    const { state, events } = play(before, digs(3, 1));
    expect(state.empty.flatMap((is, hex) => (is ? [hex] : []))).toEqual([at(state, 3, 1)]);
    expect(events).toEqual([{ type: 'dug', seat: 0, hex: at(state, 3, 1), rock: 'sand', owner: 0, tool: 0 }]);
  });

  it('cannot be done to a hex twice, or to one that is not there', () => {
    const { state } = play(plenty(), digs(3, 1));
    expect(whyIllegal(state, digAt(state, 3, 1))).toBe('the hex is already empty');
    expect(whyIllegal(state, { type: 'dig', hex: 7 * 4 })).toBe('there is no such hex');
    expect(whyIllegal(state, { type: 'dig', hex: -1 })).toBe('there is no such hex');
  });
});

describe(GDD_RULES.onlyExposedHexes, () => {
  it('refuses a hex with rock all around it', () => {
    const state = plenty();
    expect(whyIllegal(state, digAt(state, 3, 2))).toBe('the hex is not exposed');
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
      expect(whyIllegal(state, digAt(state, col, row)), `c${col} r${row}`).toBe('the hex is not exposed');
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
    expect(whyIllegal(state, digAt(state, 7, 1))).toBe('the hex does not touch what was cleared this turn');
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
    expect(whyIllegal(state, digAt(state, 1, 2))).toBe('the hex does not touch what was cleared this turn');
  });
});

describe(GDD_RULES.toolOnceATurn, () => {
  it('refuses the same tool a second time, until the next turn', () => {
    const { state } = play(gameOn(BOARD, { tools: [['sand'], []] }), digs(1, 1));
    expect(whyIllegal(state, digAt(state, 1, 2))).toBe('every tool for this rock was already used this turn');
    expect(play(state, END_TURN, END_TURN, digs(1, 2)).state.empty[at(state, 1, 2)]).toBe(true);
  });

  it('refuses it to the others as well, within the turn', () => {
    const { state } = play(gameOn(BOARD, { tools: [[], ['sand']] }), digs(1, 1));
    expect(whyIllegal(state, digAt(state, 1, 2))).toBe('every tool for this rock was already used this turn');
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
    expect(whyIllegal(state, digAt(state, 1, 1))).toBe('too few coins for the fee');
  });

  it('can be the last coin, with the nugget paid after it', () => {
    const { state, events } = play(gameOn(beside, { tools: [[], ['sand']], money: [1, 0] }), digs(1, 1));
    expect(moneyOf(state)).toEqual([5, 1]);
    expect(events.map(({ type }) => type)).toEqual(['dug', 'feePaid', 'nuggetCollected']);
  });

  it('leaves a player with no coins their own tools', () => {
    const state = gameOn(BOARD, { tools: [['sand'], ['sand']], money: [0, 0] });
    expect(toolForDig(state, at(state, 1, 1))).toEqual({ owner: 0, tool: 0, fee: 0 });
    expect(moneyOf(play(state, digs(1, 1)).state)).toEqual([0, 0]);
  });
});

describe(GDD_RULES.ownerCannotRefuse, () => {
  it('lets a player dig with any other player’s tool, whatever the owner has done with it', () => {
    const state = gameOn(BOARD, { tools: [[], ['sand'], ['clay']] });
    const dug = legalActions(state).flatMap((action) => (action.type === 'dig' ? [action.hex] : []));
    expect(dug).toEqual([1, 2, 3, 4, 5, 6, 7].map((col) => at(state, col, 1)));
    // Their own turn has used it, and the next player has it all the same.
    expect(moneyOf(play(state, END_TURN, digs(1, 1), END_TURN, digs(3, 1)).state)).toEqual([50, 51, 49]);
  });
});

describe(GDD_RULES.toolIsPicked, () => {
  it('takes the player’s own tool first, then someone else’s', () => {
    const state = gameOn(BOARD, { tools: [['clay', 'sand'], ['sand']] });
    expect(toolForDig(state, at(state, 1, 1))).toEqual({ owner: 0, tool: 1, fee: 0 });
    const { state: after, events } = play(state, digs(1, 1), digs(1, 2));
    expect(events.filter(({ type }) => type === 'dug')).toEqual([
      { type: 'dug', seat: 0, hex: at(state, 1, 1), rock: 'sand', owner: 0, tool: 1 },
      { type: 'dug', seat: 0, hex: at(state, 1, 2), rock: 'sand', owner: 1, tool: 0 },
    ]);
    expect(moneyOf(after)).toEqual([49, 51]);
  });

  it('uses up both of two tools of the player’s own for the rock before it pays anyone', () => {
    const { state } = play(gameOn(BOARD, { tools: [['sand', 'sand'], ['sand']] }), digs(1, 1), digs(1, 2));
    expect(moneyOf(state)).toEqual([50, 50]);
  });

  it('offers each hex once, however many tools could dig it', () => {
    const state = gameOn(BOARD, { tools: [['sand', 'sand'], ['sand'], ['sand', 'clay']] });
    const dug = legalActions(state).filter(({ type }) => type === 'dig');
    expect(dug).toEqual([1, 2, 3, 4, 5, 6, 7].map((col) => digAt(state, col, 1)));
  });
});

describe(GDD_RULES.whoseToolIsNext, () => {
  const tools: RockType[][] = [['sand'], ['clay'], ['sand'], ['sand']];

  it('goes round in turn order from the player on turn, past those with no tool for the rock', () => {
    const { state } = play(gameOn(BOARD, { tools }), digs(1, 1), digs(1, 2), digs(1, 3));
    expect(moneyOf(state)).toEqual([48, 50, 51, 51]);
  });

  it('starts from the player on turn, not from the first seat', () => {
    // The third player digs with their own, then pays the fourth, and after them the first.
    const third = play(gameOn(BOARD, { tools }), END_TURN, END_TURN).state;
    expect(moneyOf(play(third, digs(1, 1), digs(1, 2)).state)).toEqual([50, 50, 49, 51]);
    expect(moneyOf(play(third, digs(1, 1), digs(1, 2), digs(1, 3)).state)).toEqual([51, 50, 48, 51]);
  });

  it('passes over a tool already used this turn, and says when none is left', () => {
    const { state } = play(gameOn(BOARD, { tools }), digs(1, 1), digs(1, 2), digs(1, 3));
    expect(toolForDig(state, at(state, 1, 4))).toBeNull();
    expect(whyIllegal(state, digAt(state, 1, 4))).toBe('every tool for this rock was already used this turn');
  });
});

describe(GDD_RULES.startOver, () => {
  it('can be done once something was done in the turn, a dig or a purchase, and until it ends', () => {
    const state = plenty();
    expect(canStartOver(state)).toBe(false);
    expect(canStartOver(play(state, digs(1, 1)).state)).toBe(true);
    expect(canStartOver(play(gameOn(BOARD), buy(0)).state)).toBe(true);
    expect(canStartOver(play(state, digs(1, 1), END_TURN).state)).toBe(false);
  });

  it('goes back to where the turn before ended, and no further', () => {
    const steps = (...actions: Action[]) => actions.map((action) => ({ action }));
    const [first, second] = [digAt(plenty(), 1, 1), digAt(plenty(), 2, 1)];
    expect(endedTurns(steps(first, END_TURN, second, buy(0)))).toEqual(steps(first, END_TURN));
    expect(endedTurns(steps(first, END_TURN))).toEqual(steps(first, END_TURN));
    expect(endedTurns(steps(first, second))).toEqual([]);
  });
});

describe(GDD_RULES.startOverUndoesAll, () => {
  it('gives back the hexes, the coins, the tools and the market as they were when the turn began', () => {
    const setup: GameSetup = {
      rules: RULES,
      board: boardFromText(BOARD),
      tools: [['sand', 'clay'], ['sand', 'clay']],
      market: ['ice', 'limestone', 'slate', 'granite', 'basalt'],
    };
    const start = createGame(setup);
    const before: Step[] = [{ action: digAt(start, 1, 1), draws: [] }, { action: END_TURN, draws: [] }];
    // Ben digs with his own tool and with Ann's, and buys one.
    const turn: Step[] = [digAt(start, 4, 1), digAt(start, 5, 1), buy(0)].map((action) => ({ action, draws: [] }));
    const began = replay(setup, before).state;
    const played = replay(setup, [...before, ...turn]).state;
    expect(moneyOf(played)).not.toEqual(moneyOf(began));
    expect(replay(setup, endedTurns([...before, ...turn])).state).toEqual(began);
  });

  it('cannot be done once the last nugget has ended the game', () => {
    const { state } = play(gameOn('sa    Au\n   sa    sa'), digs(2, 1));
    expect(state.result?.reason).toBe('last nugget');
    expect(canStartOver(state)).toBe(false);
  });
});
