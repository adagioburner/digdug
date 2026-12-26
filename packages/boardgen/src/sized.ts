import { type Config, DEFAULT_CONFIG, type LowerColumns, withGameValues } from '@digdug/config';

/** For the tests: a config whose board for 2 players has this size. */
export function sized(width: number, height: number, lowerColumns: LowerColumns = 'even'): Config {
  return withGameValues(DEFAULT_CONFIG, {
    board_width: width,
    board_height: { 2: height },
    lower_columns: lowerColumns,
  });
}
