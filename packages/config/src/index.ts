/**
 * `@digdug/config`: every number of GDD §9. It depends on nothing, everything
 * else depends on it, and no other file may repeat a number that is here.
 */
import { ENGINEERING_CONFIG } from './engineering.ts';
import { GAME_CONFIG } from './game.ts';
import { PLAY_CONFIG } from './play.ts';
import type { Config } from './types.ts';

export * from './vocabulary.ts';
export * from './setting.ts';
export * from './types.ts';
export { GDD_ROWS, type GddRow } from './gdd.ts';
export { ENGINEERING_CONFIG, GAME_CONFIG, PLAY_CONFIG };

/** The game as the GDD has it today. */
export const DEFAULT_CONFIG: Config = {
  game: GAME_CONFIG,
  play: PLAY_CONFIG,
  engineering: ENGINEERING_CONFIG,
};
