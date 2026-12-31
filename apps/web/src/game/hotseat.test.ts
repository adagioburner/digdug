import { IllegalAction, replay } from '@digdug/core';
import { describe, expect, it } from 'vitest';

import { hotseatGame } from './hotseat.ts';
import { gameFrom, gameOnBoard, playAtRandom, withComputers } from './testing.ts';

const BOARD = `
sa    cl    sa
   sa    cl
sa    cl    sa
   Au    cl
sa    cl    sa
   sa    Au
`;

describe('hotseatGame', () => {
  it('plays a whole game that the engine plays again to the same end', () => {
    for (const players of [2, 4, 6]) {
      const game = gameFrom(`whole-${players}`, players);
      playAtRandom(game, 'a');
      const { start, steps, state } = game.view();
      expect(state.result).not.toBeNull();
      const { rules, board, tools } = game.start;
      const setup = { rules, board, tools, market: start.market.flatMap((offer) => offer?.rock ?? []) };
      expect(replay(setup, steps).state).toEqual(state);
    }
  });

  it('gives the same game for the same start and actions, and another market for another seed', () => {
    const game = gameFrom('same', 3);
    playAtRandom(game, 'a', { actions: 40 });
    const again = hotseatGame(game.start);
    for (const { action } of game.view().steps) again.act(action);
    expect(again.view()).toEqual(game.view());

    const market = (marketSeed: string) => hotseatGame({ ...game.start, marketSeed }).view().state.market.map((offer) => offer?.rock);
    expect(new Set(['a', 'b', 'c', 'd'].map((seed) => market(seed).join())).size).toBeGreaterThan(1);
  });

  it('refuses what the rules refuse, and is left as it was, the market to come included', () => {
    const game = gameOnBoard(BOARD, [['sand', 'clay'], ['sand', 'ice']]);
    const other = gameOnBoard(BOARD, [['sand', 'clay'], ['sand', 'ice']]);
    const before = game.view();
    expect(() => game.act({ type: 'dig', hex: 14 })).toThrow(IllegalAction);
    expect(() => game.act({ type: 'buy', spot: 0, discard: 1 })).toThrow('the excavator has room');
    expect(game.view()).toBe(before);
    for (const each of [game, other]) each.act({ type: 'buy', spot: 0, discard: null });
    expect(game.view()).toEqual(other.view());
  });

  it('starts a turn over, with the same market to come as if it had not been begun (Q51)', () => {
    const tools = [['sand', 'clay'], ['sand', 'ice']] as const;
    const [game, other] = [gameOnBoard(BOARD, tools), gameOnBoard(BOARD, tools)];
    expect(() => game.startOver()).toThrow('there is nothing to start over');
    for (const action of [{ type: 'dig', hex: 0 }, { type: 'buy', spot: 1, discard: null }] as const) game.act(action);
    game.startOver();
    expect(game.view()).toEqual({ start: game.view().start, steps: [], state: game.view().start });

    // Ann ends a turn, and Ben starts his over: hers stays.
    for (const each of [game, other]) for (const action of [{ type: 'dig', hex: 0 }, { type: 'endTurn' }] as const) each.act(action);
    game.act({ type: 'buy', spot: 0, discard: null });
    game.startOver();
    expect(game.view()).toEqual(other.view());

    // What comes onto the market is the same, whatever was tried and taken back.
    for (const each of [game, other]) {
      each.act({ type: 'buy', spot: 4, discard: null });
      each.act({ type: 'endTurn' });
    }
    expect(game.view()).toEqual(other.view());
  });

  it('does not start over what a turn that is over did, nor a game that is', () => {
    const game = gameFrom('over', 2);
    playAtRandom(game, 'a');
    expect(() => game.startOver()).toThrow('there is nothing to start over');
  });

  it('tells its listeners of each change once, until they stop listening', () => {
    const game = gameOnBoard(BOARD, [['sand', 'clay'], ['sand', 'ice']]);
    const seen: number[] = [];
    const stop = game.subscribe(() => seen.push(game.view().steps.length));
    game.act({ type: 'dig', hex: 0 });
    game.act({ type: 'endTurn' });
    stop();
    game.act({ type: 'endTurn' });
    expect(seen).toEqual([1, 2]);
  });

  it('plays for every person and for no computer, and names both seeds', () => {
    const game = gameFrom('digdug', 3);
    expect([...game.localSeats]).toEqual([0, 1, 2]);
    expect([...withComputers(game, [null, 10, null]).localSeats]).toEqual([0, 2]);
    expect(game).toMatchObject({ seed: 'board', marketSeed: 'digdug' });
  });
});
