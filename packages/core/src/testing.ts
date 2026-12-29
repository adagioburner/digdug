import { DEFAULT_CONFIG, type RockType } from '@digdug/config';

import type { Action, Dig } from './actions.ts';
import { applyAction, type Outcome } from './apply.ts';
import { cellOfCode, isNugget } from './board.ts';
import { type HexId, hexId } from './hex.ts';
import { readLaidOut } from './layout.ts';
import { drawsNeeded, stayingRocks } from './market.ts';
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
  /** The rock and the price at each spot; if not given, basalt, granite and so on up from the bottom of the board, at 10. */
  readonly market?: readonly (readonly [RockType, number])[];
  readonly rules?: Partial<Rules>;
}

/** A game at the start of its first turn, on a board as `positionToText` draws it. */
export function gameOn(text: string, { tools = [['sand', 'clay'], ['sand', 'clay']], money, market, rules }: Position = {}): GameState {
  // What an empty hex held no longer matters to any rule.
  const { grid, held } = readLaidOut(text, (code) => (code === EMPTY_CODE ? 'empty' : cellOfCode(code)));
  const board = { ...grid, cells: held.map((cell) => (cell === 'empty' ? 'sand' : cell)) };
  const played = { ...RULES, ...rules };
  const spots = market ?? lowestOf(played, played.market_size, []).map((rock): [RockType, number] => [rock, played.market_starting_price]);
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
    market: spots.map(([rock, price]) => ({ rock, price })),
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

/** The dig of the hex in a column and a row. */
export function digAt(state: GameState, col: number, row: number): Dig {
  return { type: 'dig', hex: at(state, col, row) };
}

type Move = Action | ((state: GameState) => Action);

/** The lowest rocks of the board that no tool is for yet: what the tests put on the market where it does not matter. */
function lowestOf({ rock_types }: Rules, count: number, taken: readonly RockType[]): RockType[] {
  return rock_types.filter((rock) => !taken.includes(rock)).reverse().slice(0, count);
}

/**
 * Plays one action after another. What comes onto the market is the lowest rock
 * of the board that is not there yet. An action may be worked out from the game
 * as it stands by then.
 */
export function play(state: GameState, ...moves: readonly Move[]): Outcome {
  return moves.reduce<Outcome>(
    (so_far, move) => {
      const action = typeof move === 'function' ? move(so_far.state) : move;
      const { rules } = so_far.state;
      const draws = lowestOf(rules, drawsNeeded(so_far.state, action), stayingRocks(so_far.state));
      const { state: next, events } = applyAction(so_far.state, action, draws);
      return { state: next, events: [...so_far.events, ...events] };
    },
    { state, events: [] },
  );
}

/** For `play`: digs the hex in a column and a row. */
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

/** The rock and the price at each spot of the market, or null where one was bought this turn. */
export function marketOf({ market }: GameState): ([RockType, number] | null)[] {
  return market.map((offer) => offer && [offer.rock, offer.price]);
}

/** The price at each spot of the market, or null where a tool was bought this turn. */
export function pricesOf({ market }: GameState): (number | null)[] {
  return market.map((offer) => offer && offer.price);
}

/** Whether every nugget of the board has been collected, counted afresh. */
export function nuggetsStillThere({ board, empty }: GameState): number {
  return board.cells.filter((_, hex) => isNugget(board, hex) && !empty[hex]).length;
}
