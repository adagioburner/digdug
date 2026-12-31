import type { GameConfig } from './types.ts';
import { ROCK_TYPES } from './vocabulary.ts';

/**
 * GDD §9, first table, row by row. These are values to start with, which
 * Andrei expects to change (Q13); change them in the GDD first, then here.
 */
export const GAME_CONFIG: GameConfig = {
  board_width: 20,
  board_height: { 2: 15, 3: 20, 4: 25, 5: 30, 6: 35 },
  turns: { min: 25, max: 40 },
  lower_columns: 'even',
  n_rock_types: 7,
  rock_types: ROCK_TYPES,
  // Off to see how the game changes (Q64). `true` brings back the layers of Q15.
  rocks_by_depth: false,
  n_tools_max: 5,
  starting_money: 50,
  market_size: 5,
  market_rocks_differ: true,
  players: { min: 2, max: 6 },
  starting_tools: 2,
  excavator_fee: 1,
  purchases_per_turn_max: 'no limit',
  nugget_reward: 5,
  market_starting_price: 10,
  market_price_drop: 1,
  market_replacement_price: 0,
  market_draw_weights: { sand: 1, clay: 1, ice: 1, limestone: 1, slate: 1, granite: 1, basalt: 1 },
  nugget_distance_average: { min: 2, max: 4 },
  nugget_distance_min: 3,
  nugget_free_rows: 2,
  cluster_columns: { min: 3, max: 5 },
  cluster_size_max: 11,
};
