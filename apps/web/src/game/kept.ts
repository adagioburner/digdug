import type { Action } from '@digdug/core';

import { type HotseatGame, hotseatGame, type HotseatStart } from './hotseat.ts';

/** Where a page keeps things: the browser's own store, or a test's. */
export type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** A change to the shape of what is kept takes a new number, and what the old one kept is never read. */
const KEY = 'digdug.game.1';

/**
 * A game on one device as the browser keeps it (GDD §11.6): what it started
 * from and every action since. It has its own board and its own rules, so it
 * plays on the same after the generator or a number has changed.
 */
export interface KeptGame extends HotseatStart {
  readonly actions: readonly Action[];
}

/** Keeps a game as it stands now and after every action. It returns the way to stop. */
export function keepAsItGoes(store: Store, game: HotseatGame): () => void {
  const keep = (): void => {
    const kept: KeptGame = { ...game.start, actions: game.view().steps.map(({ action }) => action) };
    attempt(() => store.setItem(KEY, JSON.stringify(kept)));
  };
  keep();
  return game.subscribe(keep);
}

/** The kept game, played again from its start. Null when there is none, or none that can still be played. */
export function resume(store: Store): HotseatGame | null {
  return attempt(() => {
    const text = store.getItem(KEY);
    if (text === null) return null;
    const { actions, ...start } = JSON.parse(text) as KeptGame;
    const game = hotseatGame(start);
    for (const action of actions) game.act(action);
    return game;
  });
}

export function forget(store: Store): void {
  attempt(() => store.removeItem(KEY));
}

/**
 * What `work` gives, or null if it fails. A store can be full or forbidden, as
 * in a private window, and what it holds can be broken. None of that may stop a
 * game: it goes on, and a reload loses it.
 */
export function attempt<T>(work: () => T): T | null {
  try {
    return work();
  } catch {
    return null;
  }
}

/** The browser's store, or one that holds nothing where the browser forbids it. */
export function browserStore(): Store {
  return attempt(() => window.localStorage) ?? { getItem: () => null, setItem: () => {}, removeItem: () => {} };
}
