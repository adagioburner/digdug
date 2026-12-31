import { generateBoard } from '@digdug/boardgen';
import { type Config, DEFAULT_CONFIG, type RockType } from '@digdug/config';
import { rulesOf, type Seed } from '@digdug/core';
import { type ChosenTools, computerChoosing, type GameMessage, type SetupState, stampOf } from '@digdug/protocol';

import type { PageClock } from '../game/clock.ts';
import { chooseTools } from '../setup/choosing.ts';

/** What the start of a game waits for from the game master's page, or null: the board, and then each computer's tools. A new value is a new thing to do. */
export function awaited(setup: SetupState): string | null {
  if (setup.phase !== 'starting') return null;
  return setup.board === null ? 'board' : (computerChoosing(setup)?.id ?? null);
}

/**
 * Does the next thing a starting game waits for (GDD §11.7, §11.8): makes the
 * board and sends it, or has the computer whose turn it is choose its tools and
 * sends those. It returns the way to stop.
 */
export function helpStart(setup: SetupState, diceSeed: Seed, clock: PageClock, send: (message: GameMessage) => void, config: Config = DEFAULT_CONFIG): () => void {
  if (setup.phase !== 'starting') return () => {};
  const { seats, seed, board } = setup;
  if (board === null) {
    send({ type: 'gm.board', stamp: stampOf(config), seed, board: generateBoard(seed, seats.length, config) });
    return () => {};
  }
  const seat = computerChoosing(setup);
  if (seat === undefined) return () => {};
  const { id, thinkingSeconds } = seat;
  const before = { rules: rulesOf(config.game), board, seat: seats.indexOf(seat), chosen: seats.map(({ tools }) => allOf(tools)) };
  return chooseTools({ ...before, thinkingSeconds, diceSeed }, clock, config, (tools) => send({ type: 'gm.computerTools', seat: id, tools }));
}

/** A seat's tools, or null while one is not chosen. */
export function allOf(tools: ChosenTools): readonly RockType[] | null {
  const chosen = tools.filter((tool) => tool !== null);
  return chosen.length === tools.length ? chosen : null;
}
