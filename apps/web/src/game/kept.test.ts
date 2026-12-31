import type { Rules } from '@digdug/core';
import { describe, expect, it } from 'vitest';

import { hotseatGame } from './hotseat.ts';
import { browserStore, forget, keepAsItGoes, resume } from './kept.ts';
import { FORBIDDEN, gameFrom, memoryStore, playAtRandom, withComputers } from './testing.ts';

describe('a game kept in the browser', () => {
  it('is there after a reload as it was, and goes on to the same end', () => {
    const store = memoryStore();
    const game = gameFrom('kept', 3);
    keepAsItGoes(store, game);
    playAtRandom(game, 'a', { actions: 30 });

    const back = resume(store);
    expect(back?.view()).toEqual(game.view());
    expect(back?.seats).toEqual(game.seats);
    if (back === null) return;
    for (const each of [game, back]) playAtRandom(each, 'b');
    expect(back.view().state).toEqual(game.view().state);
    expect(back.view().state.result).not.toBeNull();
  });

  it('is kept from the start, before anything is played, and once it is over', () => {
    const store = memoryStore();
    const game = gameFrom('over', 2);
    keepAsItGoes(store, game);
    expect(resume(store)?.view()).toEqual(game.view());
    playAtRandom(game, 'a');
    expect(resume(store)?.view().state.result).toEqual(game.view().state.result);
  });

  it('is kept without a turn that was started over, which can still be done after a reload (Q51)', () => {
    const store = memoryStore();
    const game = gameFrom('kept', 2);
    keepAsItGoes(store, game);
    game.act({ type: 'buy', spot: 0, discard: null });
    const back = resume(store);
    expect(back?.view().state.turn.bought).toBe(1);
    game.startOver();
    back?.startOver();
    expect(resume(store)?.view()).toEqual(game.view());
    expect(back?.view()).toEqual(game.view());
  });

  it('has the same computers after a reload, and one from before there were any is played by people alone', () => {
    const store = memoryStore();
    const before = gameFrom('kept', 3);
    keepAsItGoes(store, before);
    expect([...(resume(store)?.localSeats ?? [])]).toEqual([0, 1, 2]);
    keepAsItGoes(store, withComputers(before, [null, 1, 60]));
    expect(resume(store)?.seats.map(({ thinkingSeconds }) => thinkingSeconds)).toEqual([undefined, 1, 60]);
    expect([...(resume(store)?.localSeats ?? [])]).toEqual([0]);
  });

  it('from before the market had only different rocks goes on with the market it had (Q62)', () => {
    const store = memoryStore();
    const { start } = gameFrom('digdug', 2);
    const { market_rocks_differ: _, ...before } = start.rules;
    const game = hotseatGame({ ...start, rules: before as Rules });
    // The market of the seed digdug as it was drawn then.
    expect(game.view().state.market.map((offer) => offer?.rock)).toEqual(['limestone', 'limestone', 'slate', 'granite', 'granite']);
    keepAsItGoes(store, game);
    playAtRandom(game, 'a', { actions: 60 });
    expect(resume(store)?.view()).toEqual(game.view());
  });

  it('is one for each browser: another takes its place, and New game forgets it', () => {
    const store = memoryStore();
    keepAsItGoes(store, gameFrom('first', 2))();
    const second = gameFrom('second', 2);
    keepAsItGoes(store, second);
    expect(resume(store)?.view()).toEqual(second.view());
    expect(store.held.size).toBe(1);
    forget(store);
    expect(resume(store)).toBeNull();
  });

  it('is no longer kept once that is stopped', () => {
    const store = memoryStore();
    const game = gameFrom('stopped', 2);
    const stop = keepAsItGoes(store, game);
    stop();
    game.act({ type: 'endTurn' });
    expect(resume(store)?.view().steps).toEqual([]);
  });

  it('is left alone when it cannot be read, or the rules refuse what is in it', () => {
    const store = memoryStore();
    const game = gameFrom('broken', 2);
    keepAsItGoes(store, game);
    const [[key, text]] = [...store.held] as [[string, string]];
    const kept = JSON.parse(text);
    for (const broken of ['{', 'null', '{}', JSON.stringify({ ...kept, actions: [{ type: 'dig', hex: 299 }] }), JSON.stringify({ ...kept, seats: undefined })]) {
      store.held.set(key, broken);
      expect(resume(store), broken.slice(0, 20)).toBeNull();
    }
  });
});

describe('a store the browser forbids', () => {
  it('does not stop a game', () => {
    const game = gameFrom('forbidden', 2);
    keepAsItGoes(FORBIDDEN, game);
    playAtRandom(game, 'a', { actions: 10 });
    expect(game.view().steps).toHaveLength(10);
    expect(resume(FORBIDDEN)).toBeNull();
    expect(() => forget(FORBIDDEN)).not.toThrow();
  });

  it('is one that holds nothing where there is none at all', () => {
    const store = browserStore();
    store.setItem('a', 'b');
    expect(store.getItem('a')).toBeNull();
  });
});
