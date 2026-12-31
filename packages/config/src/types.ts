import type { Setting } from './setting.ts';
import type { LowerColumns, RockType } from './vocabulary.ts';

/** A range of whole numbers or shares, both ends included. */
export interface Range {
  readonly min: number;
  readonly max: number;
}

/** Hexes in each column of the board, by the number of players. */
export type HeightByPlayers = Readonly<Record<number, number>>;

/**
 * GDD §9, first table: the game itself. Exactly its rows, nothing more.
 * `board_width`, `board_height`, `n_rock_types`, `n_tools_max`,
 * `starting_money` and `market_size` are Andrei's names. He gave the other
 * numbers without naming them.
 */
export interface GameConfig {
  /** Columns of the board (GDD §2). */
  readonly board_width: number;
  /** Hexes in each column of the board, for each number of players (GDD §2, Q60). */
  readonly board_height: HeightByPlayers;
  /** The turns a game should last, all players together: about `min` with the fewest players, about `max` with the most (Q49). */
  readonly turns: Range;
  /** Which columns sit half a hex lower. With an even width, nothing depends on it (Q41). */
  readonly lower_columns: LowerColumns;
  readonly n_rock_types: number;
  /** The rock types themselves, from the top of the board down. */
  readonly rock_types: readonly RockType[];
  /** The most tools an excavator can hold. */
  readonly n_tools_max: number;
  /** Coins each player starts with. */
  readonly starting_money: number;
  /** Tools always on the market. */
  readonly market_size: number;
  /**
   * Whether the tools on the market are all for different rocks (Q62). A game kept
   * from before has no such rule, which reads as false: it plays on as it began.
   */
  readonly market_rocks_differ: boolean;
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
  /** The fewest steps between two nuggets, so that no dig collects both (Q27). */
  readonly nugget_distance_min: number;
  /** Rows from the top with no nugget in them (Q45). */
  readonly nugget_free_rows: number;
  /** An aim for the board generator: how many columns a cluster typically stands in, and so blocks (Q15). */
  readonly cluster_columns: Range;
  /** Hexes in the largest cluster a board may have (Q46). */
  readonly cluster_size_max: number;
}

/** GDD §9, second table: the numbers of §11, who plays and how. */
export interface PlayConfig {
  /** Seconds a computer seat thinks for a move: to start with, and the choices. */
  readonly computer_thinking_seconds: Range & { readonly start: number };
  /** Seconds the computer thinks for a seat someone resigned. */
  readonly resigned_seat_thinking_seconds: number;
  /** The exploration constant of the computer player's search. */
  readonly search_exploration_constant: number;
  /** Nuggets the computer weighs at a point of its turn, the cheapest to collect (Q33). */
  readonly computer_nuggets_weighed: number;
  /** The most digs in a run to a nugget the computer thinks of (Q33). */
  readonly computer_run_digs_max: number;
  /** Nuggets a player in a game the computer imagines picks among, the cheapest that pay (Q33). */
  readonly computer_imagined_choices: number;
  /** Rounds the computer imagines ahead before it cuts a game short (Q33). */
  readonly computer_rounds_ahead: number;
  /** Seconds between two steps of a computer's turn as it plays out (Q63). */
  readonly computer_step_seconds: number;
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
  readonly excavator_pictures: number;
}

/** The board generator's knobs. */
export interface BoardgenKnobs {
  /**
   * Steps a nugget keeps other nuggets away, `nugget_distance_min` or more.
   * Between two whole numbers, each nugget draws the one below or the one above.
   */
  readonly nugget_spacing: number;
  /** The same for the hexes that clusters start from: the closer, the smaller clusters are. */
  readonly cluster_spacing: number;
  /** How far a rock strays from its home depth, as a share of the board's depth. */
  readonly layer_spread: number;
  /** Boards thrown away before giving up. */
  readonly max_attempts: number;
  /**
   * Raised whenever a seed would give another board with the same numbers. Online
   * a page makes the board, and the server refuses one from another version (GDD §11.8).
   */
  readonly version: number;
}

/** How the report turns Andrei's words about the board into checks (GDD §2). */
export interface BoardChecks {
  /** The share of the rows that counts as the top, and as the bottom. */
  readonly depth_band_share: number;
  /** How many rocks, from the first, are "mostly" at the top (Q15, Q29). */
  readonly top_rocks: number;
  /** How many rocks, from the last, the board "goes down to" (Q15). */
  readonly bottom_rocks: number;
  /** "Mostly" is more than this share. */
  readonly mostly_share: number;
  /** "Typically" is at least this share. */
  readonly typical_share: number;
  /** Boards in a batch. */
  readonly report_boards: number;
}

/** What the board page offers to try. None of it is a decision. */
export interface BoardPage {
  readonly nugget_spacing_candidates: readonly number[];
  readonly layer_spread_candidates: readonly number[];
}

/** The stand-in players that measure how long games last. None of it is about the computer player (Q33). */
export interface StandInKnobs {
  /** The most digs in a row a stand-in looks ahead to reach a nugget. */
  readonly run_digs_max: number;
}

/** The batch of games between stand-ins, measured against `turns`. */
export interface GameReport {
  /** Games at each number of players, for each kind of stand-in. */
  readonly games: number;
  /** Depths to compare, each at every number of players, in hexes (Q48). */
  readonly depths: readonly number[];
}

/** The batch of games between computers. */
export interface ComputerReport {
  /** Boards in a batch, when no number is given. */
  readonly boards: number;
  /** Games a computer imagines for a turn, when no thinking time is given. */
  readonly imagined: number;
}

/** The pages a game is set up and played on. */
export interface GamePage {
  /** Characters in the longest name, so that a player's card keeps its width. */
  readonly name_max_characters: number;
  /** Characters in the longest seed. */
  readonly seed_max_characters: number;
  /** Seconds the notice of whose turn it is stays over the board. */
  readonly notice_seconds: number;
  /** Hexes across the screen of a phone when a game opens. */
  readonly hexes_across: number;
  /** How many times larger than that the board can be zoomed. */
  readonly zoom_max: number;
  /** Seconds after which a finger that has neither come down nor moved is at rest, and takes no part in a zoom. */
  readonly finger_rest_seconds: number;
  /** How fast a wheel or a trackpad zooms: the natural logarithm of the zoom for each pixel it scrolls. */
  readonly zoom_of_wheel: number;
}

/** The computer players of a page. How long each thinks and how fast its turn plays out are in `play`. */
export interface ComputerPage {
  /** Milliseconds a computer thinks at a time, between two drawings of the page. */
  readonly slice_ms: number;
}

/** Setting up and storing games online. Andrei's numbers for it are in `play`. */
export interface OnlineKnobs {
  /** Characters in the longest name of a game. */
  readonly game_name_max_characters: number;
  /** Characters in the longest password, so that a request cannot have the server hash megabytes. */
  readonly password_max_characters: number;
  /** Rounds of hashing a new password gets. A stored one names its own number. */
  readonly password_hash_rounds: number;
  /** Characters in a game's id, which is part of its address. */
  readonly game_id_characters: number;
  /** Seconds before a page that lost the server tries again: after the first try, and at most. */
  readonly reconnect_seconds: { readonly first: number; readonly most: number };
  /** Milliseconds without a keystroke after which what was typed is sent. */
  readonly typing_settles_ms: number;
}

/**
 * Numbers the code needs for itself and the GDD does not name, kept apart so
 * that what Andrei decided and what the code added cannot be confused.
 */
export interface EngineeringConfig {
  readonly boardgen: BoardgenKnobs;
  readonly board_checks: BoardChecks;
  readonly board_page: BoardPage;
  readonly game_page: GamePage;
  readonly computer_page: ComputerPage;
  readonly online: OnlineKnobs;
  readonly standin: StandInKnobs;
  readonly game_report: GameReport;
  readonly computer_report: ComputerReport;
}

export interface Config {
  readonly game: GameConfig;
  readonly play: PlayConfig;
  readonly engineering: EngineeringConfig;
}
