import { generateBoard } from '@digdug/boardgen';
import { DEFAULT_CONFIG } from '@digdug/config';
import { type Action, applyAction, createGame, createRng, firstMarket, type GameState, marketDraws, whyIllegal } from '@digdug/core';
import { describe, expect, it } from 'vitest';

import { at, digAt, END_TURN, gameOn, play, RULES } from '../../core/src/testing.ts';
import { startThinking, type Thinking } from './turn.ts';
import { versionOf } from './versions.ts';

const exploration = DEFAULT_CONFIG.play.search_exploration_constant;
const version = versionOf(DEFAULT_CONFIG.play);

/** Thinks until it has imagined so many games: its clock is the count of them. */
function thinkOver(state: GameState, games: number, seed = 'computer'): Thinking {
  let thinking: Thinking | null = null;
  thinking = startThinking(state, version, {
    thinkingMs: games,
    now: () => thinking?.imagined() ?? 0,
    rng: createRng(seed),
    exploration,
  });
  thinking.step(Infinity);
  return thinking;
}

function newGame(seed: string, players: number): GameState {
  const rng = createRng(seed);
  return createGame({
    rules: RULES,
    board: generateBoard(seed, players, DEFAULT_CONFIG),
    tools: Array.from({ length: players }, () => [rng.pick(RULES.rock_types), rng.pick(RULES.rock_types)]),
    market: firstMarket(rng, RULES),
  });
}

/** A turn played for real. It fails on an action the rules refuse. */
function playTurn(state: GameState, turn: readonly Action[], seed: string): GameState {
  const market = createRng(seed);
  let next = state;
  for (const action of turn) {
    expect(whyIllegal(next, action)).toBeNull();
    next = applyAction(next, action, marketDraws(market, next, action)).state;
  }
  return next;
}

describe('the turn the computer plays', () => {
  it.each([2, 3, 4, 5, 6])('is legal from first to last and ends the turn, in whole games with %i players', (players) => {
    let state = newGame(`turns-${players}`, players);
    while (state.result === null) {
      const { onTurn, turn } = state;
      // More thought on some turns than on others, and none at all now and then.
      const actions = thinkOver(state, [0, 2, 20][turn.number % 3] ?? 0, `computer-${turn.number}`).turn();
      state = playTurn(state, actions, `market-${turn.number}`);
      if (state.result === null) expect([state.turn.number, state.onTurn]).toEqual([turn.number + 1, (onTurn + 1) % players]);
      expect(state.turn.number).toBeLessThan(200);
    }
    expect(state.result.winners.length).toBeGreaterThan(0);
  });

  it('is the same for the same position, dice and thought', () => {
    const state = newGame('same', 3);
    expect(thinkOver(state, 200, 'a').turn()).toEqual(thinkOver(state, 200, 'a').turn());
    expect(thinkOver(state, 200, 'a').root).not.toEqual(thinkOver(state, 200, 'b').root);
  });

  it('leaves the game it thinks about as it was', () => {
    const state = newGame('untouched', 2);
    const before = JSON.stringify(state);
    thinkOver(state, 100).turn();
    expect(JSON.stringify(state)).toBe(before);
  });

  it('goes on with the cheapest nuggets that pay where nothing was thought out', () => {
    const board = `
sa    gr    cl    gr    ba
   gr    gr    gr    gr
Au    gr    gr    gr    Au
   gr    gr    gr    gr
`;
    const state = gameOn(board, { tools: [['sand', 'clay'], ['basalt', 'clay']], money: [50, 50] });
    expect(thinkOver(state, 0).turn()).toEqual([digAt(state, 1, 1), END_TURN]);
  });

  it('cannot be thought out once the game is over', () => {
    const board = `
sa    gr
   gr
Au    gr
   gr
`;
    const start = gameOn(board, { tools: [['sand', 'clay'], ['sand', 'clay']] });
    const { state } = play(start, digAt(start, 1, 1));
    expect(() => thinkOver(state, 1)).toThrow(RangeError);
  });
});

describe('what the computer sees by thinking', () => {
  it('ends the game with the last nugget when that wins it', () => {
    // It is a coin behind, and the last nugget brings four more than it costs.
    const board = `
sa    gr    gr
   gr    gr
Au    gr    gr
   gr    gr
`;
    const state = gameOn(board, { tools: [['basalt', 'clay'], ['sand', 'clay']], money: [49, 50] });
    expect(thinkOver(state, 100).turn()).toEqual([digAt(state, 1, 1)]);
  });

  it('passes to win when everyone else has just passed', () => {
    // The nugget costs more than it brings, and the pass ends the game with the computer ahead.
    const board = `
sa    gr    gr
   gr    gr
gr    gr    gr
   gr    gr
gr    gr    Au
   gr    gr
`;
    const market = [['basalt', 9], ['granite', 9], ['slate', 9], ['limestone', 9], ['ice', 9]] as const;
    const state = gameOn(board, { tools: [['basalt', 'clay'], ['sand', 'clay']], money: [51, 50], market });
    expect(thinkOver({ ...state, passesInARow: 1 }, 200).turn()).toEqual([END_TURN]);
  });

  it('takes the nugget the next player would take', () => {
    // Both can be had for nothing. The other player reaches only the first of them.
    const board = `
sa    gr    gr    gr    ic
   gr    gr    gr    gr
Au    gr    gr    gr    Au
   gr    gr    gr    gr
gr    gr    gr    gr    gr
   gr    gr    gr    gr
`;
    const market = [['basalt', 9], ['granite', 9], ['slate', 9], ['limestone', 9], ['clay', 9]] as const;
    const state = gameOn(board, { tools: [['sand', 'ice'], ['sand', 'basalt']], money: [50, 50], market });
    const { root, turn } = thinkOver(state, 400);
    expect(turn()[0]).toEqual(digAt(state, 1, 1));
    expect(root.next.map(({ name }) => name)).toEqual([at(state, 1, 2), at(state, 9, 2), -2]);
  });
});
