import { generateBoard } from '@digdug/boardgen';
import { DEFAULT_CONFIG, type RockType } from '@digdug/config';
import { createGame, createRng, firstMarket, rulesOf } from '@digdug/core';
import { computerChoosing, type GameMessage, type SetupState } from '@digdug/protocol';
import { describe, expect, it } from 'vitest';

import { applyMessage, type SetupOutcome } from './setup.ts';
import { after, ANN, around, BEA, joining, setupOf } from './testing.ts';

const start: GameMessage = { type: 'setup.start' };

function boardFor({ stamp, seed, seats }: SetupState): Extract<GameMessage, { type: 'gm.board' }> {
  return { type: 'gm.board', stamp, seed, board: generateBoard(seed, seats.length, DEFAULT_CONFIG) };
}

function send(setup: SetupState, message: GameMessage, seed = 'chance'): SetupOutcome {
  return applyMessage(setup, ANN.id, message, around({ chance: createRng(seed) }));
}

/** Every computer in turn takes these tools. */
function computersChoose(setup: SetupState, tools: readonly RockType[] = ['ice', 'granite']): SetupOutcome {
  let outcome: SetupOutcome = { setup };
  for (let seat = computerChoosing(setup); seat !== undefined; seat = computerChoosing(outcome.setup)) {
    outcome = send(outcome.setup, { type: 'gm.computerTools', seat: seat.id, tools });
  }
  return outcome;
}

describe('starting a game (§11.2, §11.8)', () => {
  it('needs nobody else: computers take the free seats', () => {
    const starting = after(setupOf({ others: [null, null] }), [ANN, start]);
    expect(starting.phase).toBe('starting');
    expect(starting.seats.map(({ name, computer }) => [name, computer])).toEqual([['Ann', false], ['Computer 1', true], ['Computer 2', true]]);
    expect(new Set(starting.seats.map(({ picture }) => picture)).size).toBe(3);
  });

  it('begins once the board and every computer’s tools have come, as exactly what was chosen', () => {
    const starting = after(setupOf({ others: [null] }), [ANN, start]);
    const withBoard = send(starting, boardFor(starting));
    expect(withBoard.setup.phase).toBe('starting');
    expect(withBoard.game).toBeUndefined();
    const { setup, game } = computersChoose(withBoard.setup);
    expect(setup.phase).toBe('started');
    const rules = rulesOf(DEFAULT_CONFIG.game);
    const { board } = boardFor(starting);
    const market = firstMarket(createRng('chance'), rules);
    expect(game).toEqual({ format: 1, start: createGame({ rules, board, tools: [['sand', 'clay'], ['ice', 'granite']], market }) });
  });

  it('begins with the board alone where only people play, and in whichever order the two come', () => {
    const people = after(setupOf(), ...joining(BEA), [BEA, { type: 'setup.setTools', seed: 'kodami', players: 2, tools: ['ice', 'ice'] }], [ANN, start]);
    expect(send(people, boardFor(people)).setup.phase).toBe('started');
    const alone = after(setupOf(), [ANN, start]);
    const chosen = computersChoose(alone);
    expect(chosen.setup.phase).toBe('starting');
    expect(send(chosen.setup, boardFor(alone)).setup.phase).toBe('started');
  });

  it('refuses a board made with other rules, for another seed or of another size', () => {
    const starting = after(setupOf(), [ANN, start]);
    const good = boardFor(starting);
    const { board } = good;
    expect(() => send(starting, { ...good, stamp: 'old' })).toThrow('This page is out of date. Reload it to start the game.');
    expect(() => send(starting, { ...good, seed: 'moluba' })).toThrow('another seed');
    for (const wrong of [
      generateBoard('kodami', 3, DEFAULT_CONFIG),
      { ...board, cells: board.cells.slice(1) },
      { ...board, cells: board.cells.map(() => 'sand' as const) },
      null,
      { ...board, cells: 'sand' },
      { ...board, cells: board.cells.map((cell, i) => (i === 3 ? 'gold' : cell)) },
    ]) {
      expect(() => send(starting, { ...good, board: wrong } as GameMessage)).toThrow(/not a board|no such tool/);
    }
  });

  it('takes nothing but cells from what was sent', () => {
    const starting = after(setupOf(), [ANN, start]);
    const good = boardFor(starting);
    const { setup } = send(starting, { ...good, board: { ...good.board, height: 1, extra: 'x' } } as GameMessage);
    expect(setup.board).toEqual(good.board);
  });

  it('takes the computers’ tools in turn order, and the first of two pages', () => {
    const starting = after(setupOf({ others: [null, null] }), [ANN, start]);
    const [, first, second] = starting.seats;
    const choose = (seat: string, tools: readonly RockType[]): GameMessage => ({ type: 'gm.computerTools', seat, tools });
    expect(send(starting, choose(second!.id, ['ice', 'ice'])).setup).toEqual(starting);
    const once = send(starting, choose(first!.id, ['ice', 'ice'])).setup;
    expect(send(once, choose(first!.id, ['clay', 'clay'])).setup).toEqual(once);
    expect(() => send(starting, choose(first!.id, ['ice']))).toThrow('starts with 2 tools');
  });

  it('draws the seats with "Shuffle seats" on, the game master’s too, and everyone’s tools go with them (§11.1)', () => {
    const setup = after(setupOf({ others: [null, null] }), [ANN, { type: 'setup.setShuffleSeats', on: true }]);
    const orders = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((seed) => send(setup, start, seed).setup.seats);
    expect(new Set(orders.map((seats) => seats.map(({ name }) => name).join())).size).toBeGreaterThan(2);
    for (const seats of orders) expect(seats.find(({ name }) => name === 'Ann')?.tools).toEqual(['sand', 'clay']);
  });

  it('can be cancelled until the game has begun', () => {
    const starting = after(setupOf(), [ANN, start]);
    expect(send(starting, { type: 'setup.cancel' }).setup.phase).toBe('cancelled');
    const { setup } = computersChoose(send(starting, boardFor(starting)).setup);
    expect(() => send(setup, { type: 'setup.cancel' })).toThrow('This game has started.');
  });
});
