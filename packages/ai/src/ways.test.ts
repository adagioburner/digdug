import { generateBoard } from '@digdug/boardgen';
import { DEFAULT_CONFIG, type RockType } from '@digdug/config';
import {
  type Action,
  applyAction,
  createGame,
  createRng,
  distance,
  endingIsAPass,
  firstMarket,
  type GameState,
  type HexId,
  legalActions,
  marketDraws,
  neighbours,
  nuggets as nuggetsOf,
  playerOnTurn,
  type Rng,
  whyIllegal,
} from '@digdug/core';
import { describe, expect, it } from 'vitest';

import { at, buy, digAt, gameOn, play, RULES } from '../../core/src/testing.ts';
import { actionsOf, stepNearer, type Way, waysToNuggets } from './ways.ts';

const DIGS = 4;

/** The one way there is to the nugget at a column and a row. */
function wayTo(state: GameState, col: number, row: number, digsMax = DIGS): Way {
  const way = waysToNuggets(state, digsMax).find(({ nugget }) => nugget === at(state, col, row));
  if (way === undefined) throw new Error('no way there');
  return way;
}

/** What the player on turn has at the end of these actions, all within the turn, or null if one is not legal. */
function playAll(state: GameState, actions: readonly Action[]): GameState | null {
  let next = state;
  for (const action of actions) {
    if (whyIllegal(next, action) !== null) return null;
    next = applyAction(next, action).state;
  }
  return next;
}

/**
 * The positions of a game on one of the generator's boards, played by someone
 * who follows a way now and then and otherwise does anything at all.
 */
function positionsOf(seed: string, players: number): GameState[] {
  const rng = createRng(seed);
  const tools = Array.from({ length: players }, () => [rng.pick(RULES.rock_types), rng.pick(RULES.rock_types)]);
  let state = createGame({
    rules: RULES,
    board: generateBoard(seed, players, DEFAULT_CONFIG),
    tools,
    market: firstMarket(rng, RULES),
  });
  const positions = [state];
  for (let turns = 0; turns < 40 && state.result === null; ) {
    for (const action of nextActions(state, rng)) {
      state = applyAction(state, action, marketDraws(rng, state, action)).state;
      if (state.result !== null) return positions;
      positions.push(state);
      if (action.type === 'endTurn') turns++;
    }
  }
  return positions;
}

function nextActions(state: GameState, rng: Rng): Action[] {
  const chance = rng.nextFloat();
  const ways = waysToNuggets(state, DIGS);
  if (chance < 0.4 && ways.length > 0) return actionsOf(state, rng.pick(ways));
  if (chance < 0.7 && !endingIsAPass(state)) return [{ type: 'endTurn' }];
  return [rng.pick(legalActions(state))];
}

describe('the ways to nuggets, on the generator’s boards', () => {
  it.each([2, 3, 4, 5, 6])('are legal, collect their nugget and cost what they say, with %i players', (players) => {
    let found = 0;
    let bought = 0;
    let exchanged = 0;
    for (const seed of ['ways-1', 'ways-2', 'ways-3', 'ways-4', 'ways-5']) {
      for (const state of positionsOf(seed, players)) {
        const seat = state.onTurn;
        for (const way of waysToNuggets(state, DIGS)) {
          const actions = actionsOf(state, way);
          const after = playAll(state, actions);
          expect(after).not.toBeNull();
          expect(way.hexes.length).toBeLessThanOrEqual(DIGS);
          expect(after?.empty[way.nugget]).toBe(true);
          const collected = state.nuggetsLeft - (after?.nuggetsLeft ?? 0);
          expect(collected).toBe(1);
          const gained = (after?.players[seat]?.money ?? 0) - playerOnTurn(state).money;
          expect(gained).toBe(RULES.nugget_reward - way.cost);
          found++;
          for (const action of actions) {
            if (action.type !== 'buy') continue;
            bought++;
            if (action.discard !== null) exchanged++;
          }
        }
      }
    }
    // Enough of each kind came up for the test to mean something.
    expect(found).toBeGreaterThan(1000);
    expect(bought).toBeGreaterThan(300);
    expect(exchanged).toBeGreaterThan(30);
  });

  it('are the cheapest there are, and the shortest of those: every other run costs as much or more', () => {
    const most = 2;
    let compared = 0;
    let full = 0;
    for (const seed of ['cheap-1', 'cheap-2', 'cheap-3', 'cheap-4']) {
      for (const state of positionsOf(seed, 2).filter((_, i) => i % 3 === 0)) {
        const ways = new Map(waysToNuggets(state, most).map((way) => [way.nugget, [way.cost, way.hexes.length]]));
        expect(ways).toEqual(everyRunTried(state, most));
        compared += ways.size;
        if (playerOnTurn(state).tools.length === RULES.n_tools_max) full += ways.size;
      }
    }
    expect(compared).toBeGreaterThan(100);
    expect(full).toBeGreaterThan(20);
  });
});

/**
 * For every nugget in reach, the least it can cost and the fewest digs at that
 * cost, by asking the engine to play everything: every set of purchases first,
 * whatever they push out, and then every run of digs that each touch the one
 * before. Only digs with no nugget near enough on the map are left out.
 */
function everyRunTried(state: GameState, most: number): Map<HexId, [number, number]> {
  const seat = state.onTurn;
  const start = playerOnTurn(state).money;
  const nuggets = nuggetsOf(state.board).filter((hex) => !state.empty[hex]);
  const best = new Map<HexId, [number, number]>();
  const digOn = (from: GameState, last: HexId | null, digs: number): void => {
    for (const action of legalActions(from)) {
      if (action.type !== 'dig' || (last !== null && !neighbours(from.board, last).includes(action.hex))) continue;
      if (!nuggets.some((nugget) => distance(from.board, action.hex, nugget) <= most - digs + 1)) continue;
      const next = applyAction(from, action).state;
      if (next.nuggetsLeft === from.nuggetsLeft) {
        if (digs < most) digOn(next, action.hex, digs + 1);
        continue;
      }
      const cost = start + RULES.nugget_reward - (next.players[seat]?.money ?? 0);
      for (const nugget of neighbours(from.board, action.hex)) {
        if (from.empty[nugget] || !next.empty[nugget] || from.board.cells[nugget] !== 'nugget') continue;
        const known = best.get(nugget);
        if (known === undefined || cost < known[0] || (cost === known[0] && digs < known[1])) best.set(nugget, [cost, digs]);
      }
    }
  };
  const equip = (from: GameState, firstSpot: number, purchases: number): void => {
    digOn(from, null, 1);
    if (purchases === most) return;
    for (const action of legalActions(from)) {
      if (action.type === 'buy' && action.spot >= firstSpot) equip(applyAction(from, action).state, action.spot + 1, purchases + 1);
    }
  };
  equip(state, 0, 0);
  return best;
}

describe('the ways to nuggets, on a board drawn by hand', () => {
  // The nugget at column 2, row 3 is two digs of slate down its own column, or
  // three down the one beside it.
  const board = `
sa    gr    gr
   sl    gr
sa    gr    gr
   sl    gr
gr    gr    gr
   Au    gr
gr    gr    gr
   gr    gr
`;

  it('take two tools for two digs of one rock', () => {
    const state = gameOn(board, { tools: [['slate', 'slate'], ['basalt', 'basalt']] });
    expect(wayTo(state, 2, 3)).toMatchObject({ hexes: [at(state, 2, 1), at(state, 2, 2)], cost: 0 });
  });

  it('take the player’s own tool first, then the others’ at the fee', () => {
    const state = gameOn(board, { tools: [['slate', 'basalt'], ['slate', 'basalt']] });
    expect(wayTo(state, 2, 3)).toMatchObject({ hexes: [at(state, 2, 1), at(state, 2, 2)], cost: 1 });
  });

  it('buy what no excavator has, at its price', () => {
    const state = gameOn(board, {
      tools: [['slate', 'basalt'], ['basalt', 'basalt']],
      market: [['ice', 4], ['slate', 7], ['clay', 4], ['limestone', 4], ['sand', 4]],
    });
    const way = wayTo(state, 2, 3);
    expect(way.cost).toBe(7);
    expect(actionsOf(state, way)).toEqual([buy(1), digAt(state, 2, 1), digAt(state, 2, 2)]);
  });

  it('are longer where that is cheaper', () => {
    const state = gameOn(board, {
      tools: [['sand', 'sand', 'granite'], ['slate', 'slate']],
    });
    // Down the first column with its own tools, and not down the second for two coins.
    expect(wayTo(state, 2, 3)).toMatchObject({ cost: 0, hexes: [at(state, 1, 1), at(state, 1, 2), at(state, 1, 3)] });
    // With two digs at most there is only the second.
    expect(wayTo(state, 2, 3, 2)).toMatchObject({ cost: 2 });
  });

  it('cost no more than the player has, whatever the nugget would bring', () => {
    const market = [['ice', 4], ['slate', 7], ['clay', 4], ['limestone', 4], ['sand', 4]] as const;
    const tools: RockType[][] = [['slate', 'basalt'], ['basalt', 'basalt']];
    expect(waysToNuggets(gameOn(board, { tools, market, money: [6, 50] }), DIGS)).toEqual([]);
    expect(waysToNuggets(gameOn(board, { tools, market, money: [7, 50] }), DIGS)).toHaveLength(1);
  });

  it('leave out a tool that was used this turn, and one that was bought', () => {
    const tools: RockType[][] = [['slate', 'basalt'], ['basalt', 'basalt']];
    const market = [['ice', 4], ['slate', 7], ['clay', 4], ['limestone', 4], ['sand', 4]] as const;
    const state = gameOn(board, { tools, market });
    // Its one slate tool digs the first of the two, and is used up for this turn.
    const { state: after } = play(state, digAt(state, 2, 1));
    expect(wayTo(after, 2, 3)).toMatchObject({ hexes: [at(state, 2, 2)], cost: 7 });
    const { state: equipped } = play(after, buy(1));
    expect(wayTo(equipped, 2, 3)).toMatchObject({ hexes: [at(state, 2, 2)], cost: 0 });
  });
});

describe('a way with a full excavator', () => {
  const board = `
sl    gr    gr
   gr    gr
Au    gr    ba
   gr    gr
gr    sa    sa
   gr    gr
`;
  const market = [['slate', 3], ['ice', 9], ['clay', 9], ['limestone', 9], ['granite', 9]] as const;

  it('lets go of the tool with the least of its rock left', () => {
    // One basalt and two sand are left, and no clay at all.
    const state = gameOn(board, { tools: [['basalt', 'sand', 'clay', 'sand', 'basalt'], ['ice', 'ice']], market });
    expect(actionsOf(state, wayTo(state, 1, 2))).toEqual([buy(0, 2), digAt(state, 1, 1)]);
  });

  it('lets go of a tool that was used this turn before any other', () => {
    const deeper = `
gr    gr    gr
   gr    gr
sl    gr    gr
   gr    gr
Au    gr    gr
   gr    gr
`;
    // There is most granite left by far, and no sand, clay or basalt.
    const start = gameOn(deeper, { tools: [['granite', 'sand', 'clay', 'sand', 'basalt'], ['ice', 'ice']], market });
    const { state } = play(start, digAt(start, 1, 1));
    expect(actionsOf(state, wayTo(state, 1, 3))).toEqual([buy(0, 0), digAt(state, 1, 2)]);
  });

  it('never lets go of a tool it digs with', () => {
    const deeper = `
cl    gr    gr
   gr    gr
sl    gr    gr
   gr    gr
Au    gr    gr
   gr    gr
`;
    const state = gameOn(deeper, { tools: [['clay', 'basalt', 'basalt', 'basalt', 'basalt'], ['ice', 'ice']], market });
    // No basalt is left, and of clay only the hex on the way.
    const actions = actionsOf(state, wayTo(state, 1, 3));
    expect(actions).toEqual([buy(0, 1), digAt(state, 1, 1), digAt(state, 1, 2)]);
  });

  it('buys no more tools than the rules allow in a turn', () => {
    const state = gameOn(board, { tools: [['basalt', 'sand'], ['ice', 'ice']], market, rules: { purchases_per_turn_max: 1 } });
    expect(waysToNuggets(state, 1)).toHaveLength(1);
    const { state: after } = play(state, buy(1));
    expect(waysToNuggets(after, 1)).toEqual([]);
  });
});

describe('a step nearer to a nugget', () => {
  const board = `
sa    cl    sa
   gr    gr
gr    gr    gr
   gr    gr
gr    gr    Au
   gr    gr
`;

  it('is a dig with the player’s own tool, the nearest to a nugget there is', () => {
    const state = gameOn(board, { tools: [['sand', 'basalt'], ['granite', 'granite']] });
    expect(stepNearer(state)).toBe(at(state, 5, 1));
  });

  it('is nothing the player has no tool of their own for', () => {
    const state = gameOn(board, { tools: [['basalt', 'basalt'], ['granite', 'sand']] });
    expect(stepNearer(state)).toBeNull();
  });

  it('is nothing with a tool that was used this turn', () => {
    const start = gameOn(board, { tools: [['sand', 'basalt'], ['granite', 'granite']] });
    const { state } = play(start, digAt(start, 1, 1));
    expect(stepNearer(state)).toBeNull();
  });

  it('is never the dig that would collect one', () => {
    const near = `
sa    gr    sa
   gr    gr
gr    gr    Au
   gr    gr
`;
    const state = gameOn(near, { tools: [['sand', 'basalt'], ['granite', 'granite']] });
    expect(stepNearer(state)).toBe(at(state, 1, 1));
  });
});
