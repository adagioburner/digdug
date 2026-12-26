import { DEFAULT_CONFIG, type RockType } from '@digdug/config';

import type { Action, Dig } from './actions.ts';
import { applyAction, drawsNeeded, type Outcome } from './apply.ts';
import { cellOfCode, isNugget } from './board.ts';
import { type HexId, hexId } from './hex.ts';
import { readLaidOut } from './layout.ts';
import { whyIllegal } from './legal.ts';
import { EMPTY_CODE } from './position.ts';
import { createGame, type GameState, type Player, type Rules, rulesOf, type Seat } from './state.ts';

/** For the tests: games in the middle of play, drawn by hand, and short ways to play them on. */

/** The rules as GDD §9 has them today. */
export const RULES: Rules = rulesOf(DEFAULT_CONFIG.game);

interface Position {
  /** Each seat's tools: as many seats and tools as the test needs. */
  readonly tools?: readonly (readonly RockType[])[];
  /** Each seat's coins; `starting_money` if not given. */
  readonly money?: readonly number[];
  /** The rock and the price at each spot; five basalt tools at 10 if not given. */
  readonly market?: readonly (readonly [RockType, number])[];
  readonly rules?: Partial<Rules>;
}

/** A game at the start of its first turn, on a board as `positionToText` draws it. */
export function gameOn(text: string, { tools = [['sand', 'clay'], ['sand', 'clay']], money, market, rules }: Position = {}): GameState {
  // What an empty hex held no longer matters to any rule.
  const { grid, held } = readLaidOut(text, (code) => (code === EMPTY_CODE ? 'empty' : cellOfCode(code)));
  const board = { ...grid, cells: held.map((cell) => (cell === 'empty' ? 'sand' : cell)) };
  const played = { ...RULES, ...rules };
  const spots = market ?? new Array<[RockType, number]>(played.market_size).fill(['basalt', played.market_starting_price]);
  const start = createGame({
    rules: played,
    board,
    tools: tools.map(() => new Array<RockType>(played.starting_tools).fill('sand')),
    market: spots.map(([rock]) => rock),
  });
  return {
    ...start,
    empty: held.map((cell) => cell === 'empty'),
    players: tools.map((own, seat): Player => ({
      money: money?.[seat] ?? played.starting_money,
      tools: own.map((rock) => ({ rock, used: false })),
    })),
    market: spots.map(([rock, price]) => ({ rock, price, arrivedThisTurn: false })),
  };
}

/** The hex in a column and a row, counted from 1 as people read them. */
export function at({ board }: GameState, col: number, row: number): HexId {
  return hexId(board, col - 1, row - 1);
}

export const END_TURN: Action = { type: 'endTurn' };

export function buy(spot: number, discard: number | null = null): Action {
  return { type: 'buy', spot, discard };
}

/** Digs a hex with the first tool that may, the player's own before anyone else's. */
export function digAt(state: GameState, col: number, row: number): Dig {
  const hex = at(state, col, row);
  const { onTurn, players } = state;
  for (let i = 0; i < players.length; i++) {
    const owner: Seat = (onTurn + i) % players.length;
    for (const tool of (players[owner] as Player).tools.keys()) {
      const dig: Dig = { type: 'dig', hex, owner, tool };
      if (whyIllegal(state, dig) === null) return dig;
    }
  }
  throw new Error(`no tool may dig column ${col}, row ${row} now`);
}

type Move = Action | ((state: GameState) => Action);

/**
 * Plays one action after another, with basalt for every market draw. An action
 * may be worked out from the game as it stands by then.
 */
export function play(state: GameState, ...moves: readonly Move[]): Outcome {
  return moves.reduce<Outcome>(
    (so_far, move) => {
      const action = typeof move === 'function' ? move(so_far.state) : move;
      const draws = new Array<RockType>(drawsNeeded(so_far.state, action)).fill('basalt');
      const { state: next, events } = applyAction(so_far.state, action, draws);
      return { state: next, events: [...so_far.events, ...events] };
    },
    { state, events: [] },
  );
}

/** For `play`: digs the hex in a column and a row, with the first tool that may. */
export function digs(col: number, row: number): Move {
  return (state) => digAt(state, col, row);
}

export function moneyOf({ players }: GameState): number[] {
  return players.map(({ money }) => money);
}

/** The rocks of a player's tools, in the order of their places. */
export function toolsOf({ players }: GameState, seat: Seat): RockType[] {
  return (players[seat] as Player).tools.map(({ rock }) => rock);
}

/** The rock and the price at each spot of the market. */
export function marketOf({ market }: GameState): [RockType, number][] {
  return market.map(({ rock, price }) => [rock, price]);
}

/** Whether every nugget of the board has been collected, counted afresh. */
export function nuggetsStillThere({ board, empty }: GameState): number {
  return board.cells.filter((_, hex) => isNugget(board, hex) && !empty[hex]).length;
}
