import type { GameConfig, RockType } from '@digdug/config';

import { type Board, nuggets } from './board.ts';
import { hexCount, type HexId } from './hex.ts';

/** A player's place in the turn order, from 0 (GDD §11.1). */
export type Seat = number;

/** The numbers of GDD §9 that a game in progress is played by. The others are about making boards. */
export const RULE_NAMES = [
  'rock_types',
  'players',
  'n_tools_max',
  'starting_money',
  'starting_tools',
  'market_size',
  'market_rocks_differ',
  'excavator_fee',
  'purchases_per_turn_max',
  'nugget_reward',
  'market_starting_price',
  'market_price_drop',
  'market_replacement_price',
  'market_draw_weights',
] as const satisfies readonly (keyof GameConfig)[];

/**
 * The numbers one game is played by. A game carries its own, as a board carries
 * its own shape: a stored game then replays the same after a number changes.
 */
export type Rules = Pick<GameConfig, (typeof RULE_NAMES)[number]>;

export function rulesOf(game: GameConfig): Rules {
  return Object.fromEntries(RULE_NAMES.map((name) => [name, game[name]])) as unknown as Rules;
}

/** A tool in someone's excavator. */
export interface Tool {
  /** The one type of rock it clears (GDD §3). */
  readonly rock: RockType;
  /** Whether it has dug this turn, whoever used it (GDD §4). */
  readonly used: boolean;
}

export interface Player {
  readonly money: number;
  /** The excavator: its tools, each named by its place here. */
  readonly tools: readonly Tool[];
}

/** A tool on the market. */
export interface MarketTool {
  readonly rock: RockType;
  readonly price: number;
}

/** What has been done in the turn now being played. */
export interface Turn {
  /** Counted from 1 over the whole game. */
  readonly number: number;
  /** The hexes emptied so far this turn, in order, those where nuggets were included. */
  readonly cleared: readonly HexId[];
  /** How many tools were bought so far this turn. */
  readonly bought: number;
}

export interface GameResult {
  readonly reason: 'last nugget' | 'everyone passed';
  /** Everyone with the most money: more than one seat is a shared victory (Q14). */
  readonly winners: readonly Seat[];
}

/** A game at one moment, as plain data: it can be written as JSON and read back. */
export interface GameState {
  readonly rules: Rules;
  /** The board as it was before anyone dug. */
  readonly board: Board;
  /** For each hex, whether it is empty: dug out, or its nugget collected. */
  readonly empty: readonly boolean[];
  /** In turn order. */
  readonly players: readonly Player[];
  /** One tool for each spot of the market, and null where one was bought this turn: the next comes as the turn ends (Q51). */
  readonly market: readonly (MarketTool | null)[];
  /** Whose turn it is. */
  readonly onTurn: Seat;
  readonly turn: Turn;
  /** How many of the latest turns, without a break, were passes (Q12, Q37). */
  readonly passesInARow: number;
  readonly nuggetsLeft: number;
  /** Null until the game is over. */
  readonly result: GameResult | null;
}

/** All a game starts from. */
export interface GameSetup {
  readonly rules: Rules;
  readonly board: Board;
  /** Each seat's starting tools, in turn order, however they came to be chosen (Q35). */
  readonly tools: readonly (readonly RockType[])[];
  /** The rocks of the first market tools, one for each spot. */
  readonly market: readonly RockType[];
}

/** A game before its first turn. It refuses a setup the rules do not allow. */
export function createGame({ rules, board, tools, market }: GameSetup): GameState {
  const { min, max } = rules.players;
  if (tools.length < min || tools.length > max) {
    throw new RangeError(`a game takes ${min} to ${max} players, not ${tools.length}`);
  }
  for (const [seat, own] of tools.entries()) {
    if (own.length !== rules.starting_tools) {
      throw new RangeError(`a player starts with ${rules.starting_tools} tools, and seat ${seat} has ${own.length}`);
    }
  }
  if (market.length !== rules.market_size) {
    throw new RangeError(`the market has ${rules.market_size} tools, not ${market.length}`);
  }
  for (const rock of [...tools.flat(), ...market]) checkRock(rules, rock);
  checkMarket(rules, market);
  const nuggetsLeft = nuggets(board).length;
  if (nuggetsLeft === 0) throw new RangeError('a board with no nugget has nothing to play for');

  return {
    rules,
    board,
    empty: new Array<boolean>(hexCount(board)).fill(false),
    players: tools.map((own) => ({
      money: rules.starting_money,
      tools: own.map((rock) => ({ rock, used: false })),
    })),
    market: market.map((rock) => ({ rock, price: rules.market_starting_price })),
    onTurn: 0,
    turn: { number: 1, cleared: [], bought: 0 },
    passesInARow: 0,
    nuggetsLeft,
    result: null,
  };
}

/** Refuses a rock the game does not have. */
export function checkRock(rules: Rules, rock: RockType): void {
  if (!rules.rock_types.includes(rock)) throw new RangeError(`this game has no rock called “${rock}”`);
}

/** Refuses a market with two tools for the same rock, in a game that may not have one (Q62). */
export function checkMarket(rules: Rules, rocks: readonly RockType[]): void {
  if (!rules.market_rocks_differ) return;
  const twice = rocks.find((rock, spot) => rocks.indexOf(rock) !== spot);
  if (twice !== undefined) throw new RangeError(`the market never has two tools for the same rock, and this has two for ${twice}`);
}

/** The round being played, from 1: a round is one turn for every player (GDD §2). */
export function roundOf({ turn, players }: GameState): number {
  return Math.ceil(turn.number / players.length);
}

/** Everyone with the most money. Tools count for nothing (Q14, Q25). */
export function richest(players: readonly Player[]): Seat[] {
  const most = Math.max(...players.map(({ money }) => money));
  return players.flatMap(({ money }, seat) => (money === most ? [seat] : []));
}
