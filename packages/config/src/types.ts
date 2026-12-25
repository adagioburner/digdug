import type { Setting } from './setting.ts';
import type { RockType } from './vocabulary.ts';

/** A range of whole numbers or shares, both ends included. */
export interface Range {
  readonly min: number;
  readonly max: number;
}

/**
 * GDD §9, first table: the game itself. Exactly its rows, nothing more.
 * `board_width`, `board_height`, `n_rock_types`, `n_tools_max`,
 * `starting_money` and `market_size` are Andrei's names. He gave the other
 * numbers without naming them.
 */
export interface GameConfig {
  /** Columns of the board (GDD §2). */
  readonly board_width: Setting<number>;
  /** Hexes in each column of the board (GDD §2). */
  readonly board_height: Setting<number>;
  readonly n_rock_types: number;
  /** The rock types themselves, from the top of the board down. */
  readonly rock_types: readonly RockType[];
  /** The most tools an excavator can hold. */
  readonly n_tools_max: number;
  /** Coins each player starts with. */
  readonly starting_money: number;
  /** Tools always on the market. */
  readonly market_size: number;
  /** Players in a game. */
  readonly players: Range;
  /** Tools each player starts with. */
  readonly starting_tools: number;
  /** Coins paid to the owner for each dig with their tool (Q5). */
  readonly excavator_fee: number;
  /** The most tools a player may buy in one turn. */
  readonly purchases_per_turn_max: number | 'no limit';
  /** Coins for each nugget collected. */
  readonly nugget_reward: number;
  /** Coins a tool costs when it comes onto the market. */
  readonly market_starting_price: number;
  /** Coins each market price drops by after every player's turn (Q7). */
  readonly market_price_drop: number;
  /** The price at which a market tool is replaced by another. */
  readonly market_replacement_price: number;
  /** How likely each rock is when a market tool is drawn, as relative weights. */
  readonly market_draw_weights: Readonly<Record<RockType, number>>;
  /** An aim for the board generator: hexes between nuggets, on average. */
  readonly nugget_distance_average: Range;
  /** An aim for the board generator: the share of the width a cluster blocks. */
  readonly cluster_width_share: Range;
}

/** GDD §9, second table: the numbers of §11, who plays and how. */
export interface PlayConfig {
  /** Seconds a computer seat thinks for a move: to start with, and the choices. */
  readonly computer_thinking_seconds: Range & { readonly start: number };
  /** Seconds the computer thinks for a seat someone resigned. */
  readonly resigned_seat_thinking_seconds: number;
  /** The exploration constant of the computer player's search. */
  readonly search_exploration_constant: number;
  /** Days an online game lasts: the choices, and the one to start with. */
  readonly online_game_days: { readonly choices: readonly number[]; readonly start: number };
  /** How far the game master can extend an online game, and in what steps. */
  readonly online_game_extension: { readonly max_days: number; readonly step_days: number };
  /** Days a finished or cancelled game is kept. */
  readonly closed_game_kept_days: number;
  /** Seconds between the signals an open page sends. */
  readonly page_signal_seconds: number;
  /** Seconds of silence before a player shows as away. */
  readonly away_after_seconds: number;
  /** Characters in the longest post on a message board. */
  readonly post_max_characters: number;
  /** Days a post stays on the site's message board. */
  readonly site_post_kept_days: number;
  /** Characters in a username. */
  readonly username_length: Range;
  /** Characters in the shortest password. */
  readonly password_min_length: number;
  /** Days a login lasts. */
  readonly login_days: number;
  /** Excavator pictures to choose from. */
  readonly excavator_pictures: Setting<number>;
}

/**
 * Numbers the code needs for itself and the GDD does not name, kept apart so
 * that what Andrei decided and what the code added cannot be confused. The
 * board generator's inner knobs will be the first (phase 1).
 */
export type EngineeringConfig = Readonly<Record<string, never>>;

export interface Config {
  readonly game: GameConfig;
  readonly play: PlayConfig;
  readonly engineering: EngineeringConfig;
}
