/**
 * `@digdug/config`: every number of GDD §9. It depends on nothing, everything
 * else depends on it, and no other file may repeat a number that is here.
 */
import { ENGINEERING_CONFIG } from './engineering.ts';
import { GAME_CONFIG } from './game.ts';
import { PLAY_CONFIG } from './play.ts';
import type { BoardgenKnobs, Config, GameConfig } from './types.ts';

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

/**
 * A copy of the config with some of the game's values replaced. This is how a
 * candidate for a number that is not decided is tried; it decides nothing.
 */
export function withGameValues(config: Config, values: Partial<GameConfig>): Config {
  return { ...config, game: { ...config.game, ...values } };
}

/** The config with the depths to look at in place of `board_height`, which is not decided (Q47). */
export function withHeightsToTry(config: Config): Config {
  return withGameValues(config, { board_height: config.engineering.board_page.heights_to_try });
}

/** A copy of the config with some of the board generator's knobs turned. */
export function withBoardgenKnobs(config: Config, knobs: Partial<BoardgenKnobs>): Config {
  const { engineering } = config;
  return { ...config, engineering: { ...engineering, boardgen: { ...engineering.boardgen, ...knobs } } };
}
