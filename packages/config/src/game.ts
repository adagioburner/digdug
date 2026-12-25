import type { GameConfig } from './types.ts';
import { ROCK_TYPES } from './vocabulary.ts';

/**
 * GDD §9, first table, row by row. These are values to start with, which
 * Andrei expects to change (Q13); change them in the GDD first, then here.
 */
export const GAME_CONFIG: GameConfig = {
  board_width: { not_decided: true, question: 'Q13', first_to_try: 10 },
  board_height: { not_decided: true, question: 'Q13' },
  lower_columns: { not_decided: true, question: 'Q41' },
  n_rock_types: 7,
  rock_types: ROCK_TYPES,
  n_tools_max: 3,
  starting_money: 50,
  market_size: 5,
  players: { min: 2, max: 6 },
  starting_tools: 1,
  excavator_fee: 1,
  purchases_per_turn_max: 'no limit',
  nugget_reward: 5,
  market_starting_price: 10,
  market_price_drop: 1,
  market_replacement_price: 0,
  market_draw_weights: { sand: 1, clay: 1, ice: 1, limestone: 1, slate: 1, granite: 1, basalt: 1 },
  nugget_distance_average: { min: 2, max: 4 },
  cluster_width_share: { min: 0.25, max: 0.5 },
};
