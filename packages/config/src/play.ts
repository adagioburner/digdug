import type { PlayConfig } from './types.ts';

/** GDD §9, second table, row by row: the numbers of §11. */
export const PLAY_CONFIG: PlayConfig = {
  computer_thinking_seconds: { start: 10, min: 1, max: 60 },
  resigned_seat_thinking_seconds: 10,
  search_exploration_constant: Math.SQRT2,
  computer_nuggets_weighed: 10,
  computer_run_digs_max: 4,
  computer_imagined_choices: 3,
  computer_rounds_ahead: 4,
  computer_step_seconds: 0.5,
  online_game_days: { choices: [1, 3, 7, 14], start: 3 },
  online_game_extension: { max_days: 14, step_days: 1 },
  closed_game_kept_days: 7,
  page_signal_seconds: 20,
  away_after_seconds: 60,
  post_max_characters: 500,
  site_post_kept_days: 14,
  username_length: { min: 3, max: 20 },
  password_min_length: 8,
  login_days: 30,
  excavator_pictures: 8,
};
