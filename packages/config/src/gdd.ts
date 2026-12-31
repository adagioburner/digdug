import type { GameConfig, PlayConfig } from './types.ts';

/** A row of GDD §9 word for word, and the config values that hold it. */
interface Row<Part extends string, Key extends string> {
  /** Which part of the config holds it, and so which of §9's two tables it is in. */
  readonly part: Part;
  /** The three cells of the row, as GDD.md has them. */
  readonly parameter: string;
  readonly value: string;
  readonly source: string;
  readonly keys: readonly Key[];
}

export type GddRow = Row<'game', keyof GameConfig> | Row<'play', keyof PlayConfig>;

/**
 * GDD §9, in its order. A test in tools/harness reads GDD.md and fails when the
 * two differ, so a number cannot change in the GDD without the config being
 * looked at in the same pull request.
 */
export const GDD_ROWS: readonly GddRow[] = [
  {
    part: 'game',
    parameter: '`board_width`',
    value: '20',
    source: '¶1, Q60',
    keys: ['board_width'],
  },
  {
    part: 'game',
    parameter: '`board_height`',
    value: '5, and 5 more for each player: 15, 20, 25, 30 and 35 for 2 to 6 players',
    source: '¶1, Q60',
    keys: ['board_height'],
  },
  {
    part: 'game',
    parameter: 'Turns a game should last, all players together',
    value: 'about 25 with 2 players, up to about 40 with 6',
    source: 'Q49',
    keys: ['turns'],
  },
  {
    part: 'game',
    parameter: 'Columns that sit half a hex lower',
    value: 'every other one; which makes no difference while `board_width` is even',
    source: 'Q17, Q41',
    keys: ['lower_columns'],
  },
  {
    part: 'game',
    parameter: '`n_rock_types`',
    value: '7: sand, clay, ice, limestone, slate, granite, basalt',
    source: '¶1, Q13, Q26, Q29',
    keys: ['n_rock_types', 'rock_types'],
  },
  {
    part: 'game',
    parameter: 'How likely each rock is on the board',
    value: 'equal at every depth, to try',
    source: "Q64, in place of Q15's change with depth",
    keys: ['rocks_by_depth'],
  },
  { part: 'game', parameter: '`n_tools_max`', value: '5', source: '¶2, Q13', keys: ['n_tools_max'] },
  { part: 'game', parameter: '`starting_money`', value: '50', source: '¶4, Q28', keys: ['starting_money'] },
  { part: 'game', parameter: '`market_size`', value: '5', source: '¶5, Q13', keys: ['market_size'] },
  {
    part: 'game',
    parameter: 'Market tools for the same rock at the same time',
    value: 'never, to try',
    source: 'Q62, replacing Q11 for the market',
    keys: ['market_rocks_differ'],
  },
  { part: 'game', parameter: 'Players in a game', value: '2 to 6', source: 'Q13', keys: ['players'] },
  {
    part: 'game',
    parameter: 'Tools a player starts with',
    value: '2',
    source: "Q13, replacing ¶4's 1",
    keys: ['starting_tools'],
  },
  {
    part: 'game',
    parameter: "Fee for using someone else's excavator",
    value: '1 coin',
    source: '¶2',
    keys: ['excavator_fee'],
  },
  {
    part: 'game',
    parameter: 'Tools a player may buy in a turn',
    value: 'no limit',
    source: 'Q8',
    keys: ['purchases_per_turn_max'],
  },
  {
    part: 'game',
    parameter: 'Reward for a gold nugget',
    value: '5 coins',
    source: "Q15, replacing ¶3's 10",
    keys: ['nugget_reward'],
  },
  {
    part: 'game',
    parameter: 'Starting price of a market tool',
    value: '10 coins',
    source: '¶5',
    keys: ['market_starting_price'],
  },
  { part: 'game', parameter: 'Price drop each turn', value: '1 coin', source: '¶5', keys: ['market_price_drop'] },
  {
    part: 'game',
    parameter: 'Price at which a market tool is replaced',
    value: '0',
    source: '¶5',
    keys: ['market_replacement_price'],
  },
  {
    part: 'game',
    parameter: 'How likely each rock is when a market tool is drawn',
    value: 'equal, for now',
    source: 'Q39',
    keys: ['market_draw_weights'],
  },
  {
    part: 'game',
    parameter: 'Average distance between gold nuggets',
    value: 'about 2 to 4 hexes',
    source: 'Q15',
    keys: ['nugget_distance_average'],
  },
  {
    part: 'game',
    parameter: 'Smallest distance between two gold nuggets',
    value: '3 hexes, so that no dig collects two',
    source: 'Q27',
    keys: ['nugget_distance_min'],
  },
  {
    part: 'game',
    parameter: 'Rows from the top with no gold nuggets',
    value: '2',
    source: 'Q45',
    keys: ['nugget_free_rows'],
  },
  {
    part: 'game',
    parameter: 'Width a rock cluster typically blocks',
    value: '3 to 5 columns, which is a quarter to half of a board 10 across',
    source: 'Q15, Q60',
    keys: ['cluster_columns'],
  },
  {
    part: 'game',
    parameter: 'Hexes in the largest rock cluster',
    value: '11',
    source: 'Q46',
    keys: ['cluster_size_max'],
  },
  {
    part: 'play',
    parameter: 'Seconds a computer player thinks for a move',
    value: '10 to start with; set for each computer seat, 1 to 60',
    source: 'Q16; AG §9, AG Q41',
    keys: ['computer_thinking_seconds'],
  },
  {
    part: 'play',
    parameter: 'Seconds the computer thinks for a seat someone resigned',
    value: '10',
    source: 'Q16; AG Q56',
    keys: ['resigned_seat_thinking_seconds'],
  },
  {
    part: 'play',
    parameter: "Exploration constant of the computer player's search",
    value: '√2',
    source: 'Q16; AG §12',
    keys: ['search_exploration_constant'],
  },
  {
    part: 'play',
    parameter: 'Nuggets the computer player weighs at each point of its turn',
    value: '10, the cheapest to collect',
    source: 'Q33',
    keys: ['computer_nuggets_weighed'],
  },
  {
    part: 'play',
    parameter: 'Most digs in a run to a nugget the computer player thinks of',
    value: '4',
    source: 'Q33',
    keys: ['computer_run_digs_max'],
  },
  {
    part: 'play',
    parameter: 'Nuggets a player in the games it imagines picks among',
    value: '3, the cheapest that pay for themselves',
    source: 'Q33',
    keys: ['computer_imagined_choices'],
  },
  {
    part: 'play',
    parameter: 'Rounds it imagines ahead',
    value: '4',
    source: 'Q33',
    keys: ['computer_rounds_ahead'],
  },
  {
    part: 'play',
    parameter: "Seconds between two steps of a computer player's turn as it plays out",
    value: '0.5',
    source: 'Q63',
    keys: ['computer_step_seconds'],
  },
  {
    part: 'play',
    parameter: 'Days an online game lasts',
    value: '1, 3, 7 or 14, chosen when it is created; 3 to start with',
    source: 'Q16; AG Q55',
    keys: ['online_game_days'],
  },
  {
    part: 'play',
    parameter: 'Longest an online game can be extended to',
    value: '14 days from its creation, a day at a time',
    source: 'Q16; AG Q55',
    keys: ['online_game_extension'],
  },
  {
    part: 'play',
    parameter: 'Days a finished or cancelled game is kept',
    value: '7',
    source: 'Q16; AG Q55',
    keys: ['closed_game_kept_days'],
  },
  {
    part: 'play',
    parameter: 'Seconds between the signals an open page sends',
    value: '20',
    source: 'Q16; AG Q54',
    keys: ['page_signal_seconds'],
  },
  {
    part: 'play',
    parameter: 'Seconds of silence before a player shows as away',
    value: '60',
    source: 'Q16; AG Q54',
    keys: ['away_after_seconds'],
  },
  {
    part: 'play',
    parameter: 'Longest post on a message board',
    value: '500 characters',
    source: 'Q16; AG Q56, AG §6.1',
    keys: ['post_max_characters'],
  },
  {
    part: 'play',
    parameter: "Days a post stays on the site's message board",
    value: '14',
    source: 'Q16; AG §6.1',
    keys: ['site_post_kept_days'],
  },
  {
    part: 'play',
    parameter: 'Length of a username',
    value: '3 to 20 letters, digits or underscores',
    source: 'Q16; AG Q48',
    keys: ['username_length'],
  },
  {
    part: 'play',
    parameter: 'Shortest password',
    value: '8 characters',
    source: 'Q16; AG Q48',
    keys: ['password_min_length'],
  },
  { part: 'play', parameter: 'Days a login lasts', value: '30', source: 'Q16; AG Q48', keys: ['login_days'] },
  {
    part: 'play',
    parameter: 'Excavator pictures to choose from',
    value: '8',
    source: 'Q30, Q43',
    keys: ['excavator_pictures'],
  },
];
