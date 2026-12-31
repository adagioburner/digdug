import { generateBoard } from '@digdug/boardgen';
import { DEFAULT_CONFIG, ROCK_TYPES, type RockType } from '@digdug/config';
import { type Action, type Board, boardFromText, createRng, type GameState, legalActions, rulesOf } from '@digdug/core';

import { PICTURES } from '../art/excavators.tsx';
import { hotseatGame, type HotseatGame, type HotseatStart } from './hotseat.ts';
import type { PageClock } from './clock.ts';
import type { Store } from './kept.ts';
import type { SeatInfo } from './source.ts';

/** For the tests of the pages: games to look at, and a browser's store that is a plain object. */

const NAMES = ['Ann', 'Ben', 'Cat', 'Dan', 'Eve', 'Fay'];

export function seatsOf(count: number): SeatInfo[] {
  return NAMES.slice(0, count).map((name, i) => ({ name, picture: PICTURES[i] ?? 'grey' }));
}

/** A game on a made board, each seat with its first two tools drawn by the seed. */
export function gameFrom(seed: string, players: number): HotseatGame {
  const rng = createRng(seed).fork('tools');
  const tools = Array.from({ length: players }, () => [rng.pick(ROCK_TYPES), rng.pick(ROCK_TYPES)]);
  return hotseatGame(startOn(generateBoard(seed, players, DEFAULT_CONFIG), tools, seed));
}

/** A game on a board drawn by hand. */
export function gameOnBoard(text: string, tools: readonly (readonly RockType[])[], marketSeed = 'market'): HotseatGame {
  return hotseatGame(startOn(boardFromText(text), tools, marketSeed));
}

function startOn(board: Board, tools: readonly (readonly RockType[])[], marketSeed: string): HotseatStart {
  return { seed: 'board', marketSeed, seats: seatsOf(tools.length), rules: rulesOf(DEFAULT_CONFIG.game), board, tools };
}

/**
 * Plays a game to its end, or for some actions, by drawing from everything the
 * rules allow. `look` sees the game before each action.
 */
export function playAtRandom(game: HotseatGame, seed: string, { actions = Infinity, look = () => {} }: { actions?: number; look?: (state: GameState) => void } = {}): void {
  const rng = createRng(seed).fork('play');
  for (let played = 0; played < actions; played++) {
    const { state } = game.view();
    look(state);
    if (state.result !== null) return;
    const digs = legalActions(state).filter(({ type }) => type === 'dig');
    // Mostly digs, so that games get somewhere.
    const from: readonly Action[] = digs.length > 0 && rng.nextInt(4) > 0 ? digs : legalActions(state);
    game.act(rng.pick(from));
  }
}

/** The same game from its start, with a computer in some seats: how many seconds each thinks, or null for a person. */
export function withComputers({ start }: HotseatGame, thinking: readonly (number | null)[]): HotseatGame {
  const seats = start.seats.map((seat, i) => ({ ...seat, ...(thinking[i] != null && { thinkingSeconds: thinking[i] }) }));
  return hotseatGame({ ...start, seats });
}

/** A page's clock that a test moves on. Every look at it takes 5 ms, so that thinking takes time, and so does drawing the page. */
export function clockByHand(): PageClock & {
  /** Goes on to whatever waits, and does it. False if nothing does. */
  readonly goOn: () => boolean;
} {
  let now = 0;
  const waiting: { readonly at: number; readonly next: () => void }[] = [];
  const wait = (ms: number, next: () => void): void => void waiting.push({ at: now + ms, next });
  return {
    now: () => (now += 5),
    afterDrawing: (next) => wait(5, next),
    afterSeconds: (seconds, next) => wait(seconds * 1000, next),
    goOn: () => {
      const first = waiting.sort((a, b) => a.at - b.at).shift();
      if (first === undefined) return false;
      now = Math.max(now, first.at);
      first.next();
      return true;
    },
  };
}

/** A browser's store. */
export function memoryStore(): Store & { readonly held: Map<string, string> } {
  const held = new Map<string, string>();
  return {
    held,
    getItem: (key) => held.get(key) ?? null,
    setItem: (key, value) => void held.set(key, value),
    removeItem: (key) => void held.delete(key),
  };
}

/** A store that a browser forbids, or that is full. */
export const FORBIDDEN: Store = {
  getItem: () => {
    throw new Error('forbidden');
  },
  setItem: () => {
    throw new Error('full');
  },
  removeItem: () => {
    throw new Error('forbidden');
  },
};
