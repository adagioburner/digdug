import { type Config, DEFAULT_CONFIG, type LowerColumns, withGameValues } from '@digdug/config';

/** For the tests: the config with a size to try, which decides nothing (Q13, Q41). */
export function sized(width: number, height: number, lowerColumns: LowerColumns = 'even'): Config {
  return withGameValues(DEFAULT_CONFIG, { board_width: width, board_height: height, lower_columns: lowerColumns });
}
