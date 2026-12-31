import type { Config } from '@digdug/config';
import { type Board, type Cell, createGame, firstMarket, NUGGET, rulesOf } from '@digdug/core';
import { computerChoosing, type GameMessage, type SetupState, type StartedGame } from '@digdug/protocol';

import { rockOf, toolsOf } from './checks.ts';
import { Refusal } from './refusal.ts';
import { toolsChosen, withSeat } from './seats.ts';
import type { Around, SetupOutcome } from './setup.ts';

type Message<Type extends GameMessage['type']> = Extract<GameMessage, { type: Type }>;

/**
 * The board, made on the game master's page (GDD §11.8). One made with other
 * rules than the server's is refused, and the game waits for a page that is up to
 * date. A second one, from another page of theirs, changes nothing.
 */
export function takeBoard(state: SetupState, { stamp, seed, board }: Message<'gm.board'>, around: Around): SetupOutcome {
  if (state.phase !== 'starting') throw new Refusal('invalid', 'The game is not starting.');
  if (state.board !== null) return { setup: state };
  if (stamp !== state.stamp) throw new Refusal('out_of_date', 'This page is out of date. Reload it to start the game.');
  if (seed !== state.seed) throw new Refusal('board_changed', 'That board is for another seed.');
  return begunIfReady({ ...state, board: boardOf(board, state.seats.length, around.config) }, around);
}

/** A computer's tools, as they are chosen: in turn order, since each knows what those before it took (Q33). */
export function takeComputerTools(state: SetupState, { seat: id, tools }: Message<'gm.computerTools'>, around: Around): SetupOutcome {
  if (state.phase !== 'starting') throw new Refusal('invalid', 'The game is not starting.');
  const next = computerChoosing(state);
  // Another page of the game master's was first, and this one goes on from what it sent.
  if (next === undefined || next.id !== id) return { setup: state };
  const chosen = toolsOf(tools, around.config);
  if (chosen.includes(null)) throw new Refusal('invalid', 'A computer chooses all of its tools.');
  return begunIfReady(withSeat(state, next.id, { ...next, tools: chosen }), around);
}

function begunIfReady(state: SetupState, { config, chance }: Around): SetupOutcome {
  if (state.board === null || computerChoosing(state) !== undefined) return { setup: state };
  const rules = rulesOf(config.game);
  const start = createGame({ rules, board: state.board, tools: state.seats.map(toolsChosen), market: firstMarket(chance, rules) });
  const game: StartedGame = { format: 1, start };
  return { setup: { ...state, phase: 'started', requests: [] }, game };
}

/** A board of the size this many players play on, with nothing on it that a board does not have. */
function boardOf(value: unknown, players: number, { game }: Config): Board {
  const { cells } = (value ?? {}) as { cells?: unknown };
  const width = game.board_width;
  const height = game.board_height[players] ?? 0;
  if (!Array.isArray(cells) || cells.length !== width * height || !cells.includes(NUGGET)) {
    throw new Refusal('invalid', 'That is not a board for this game.');
  }
  return {
    width,
    height,
    lowerColumns: game.lower_columns,
    cells: cells.map((cell: unknown): Cell => (cell === NUGGET ? NUGGET : rockOf(cell, game.rock_types))),
  };
}
