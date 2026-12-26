import { type Config, type GameConfig, read } from '@digdug/config';
import {
  allHexes,
  type Board,
  type Cell,
  createRng,
  type Grid,
  hexesWithin,
  isNugget,
  NUGGET,
  nuggets,
  type Rng,
  rowOf,
  type Seed,
} from '@digdug/core';

import { growClusters } from './clusters.ts';
import { findClusters, reachesAcross } from './measure.ts';
import { chooseRocks } from './rocks.ts';
import { scatter } from './scatter.ts';

/**
 * The board for a seed and a number of players (GDD §2). It is an exact
 * function of the two and the config, so any board can be made again from them.
 *
 * It needs `board_height`, and stops with its question while it is not decided.
 */
export function generateBoard(seed: Seed, players: number, config: Config): Board {
  return generateBoardWithAttempts(seed, players, config).board;
}

/** The board, and how many were made before one kept the hard rules. */
export function generateBoardWithAttempts(
  seed: Seed,
  players: number,
  config: Config,
): { board: Board; attempts: number } {
  const grid = gridOf(players, config);
  const { max_attempts } = config.engineering.boardgen;
  const rng = createRng(seed).fork('board');
  let broken = '';
  for (let attempt = 1; attempt <= max_attempts; attempt++) {
    // Each attempt has a stream of its own, so the first one's result does not
    // depend on how many follow it.
    const board = makeBoard(grid, config, rng.fork(`attempt ${attempt}`));
    const rule = brokenRule(board, config.game);
    if (rule === undefined) return { board, attempts: attempt };
    broken = rule;
  }
  throw new BoardGenerationFailed(seed, max_attempts, broken);
}

/** Thrown when no board kept the hard rules within `max_attempts`. */
export class BoardGenerationFailed extends Error {
  constructor(seed: Seed, attempts: number, broken: string) {
    super(`no board for seed “${seed}” in ${attempts} attempts; the last one had ${broken}`);
    this.name = 'BoardGenerationFailed';
  }
}

/** The shape of the board the config asks for with this many players. */
export function gridOf(players: number, { game }: Config): Grid {
  const { board_width: width, lower_columns: lowerColumns } = game;
  const height = read(game, 'board_height')[players];
  if (height === undefined) throw new RangeError(`there is no board_height for ${players} players`);
  // One column could not be dug around, whatever was in it.
  if (!Number.isInteger(width) || width < 2) throw new RangeError(`board_width must be a whole number from 2, not ${width}`);
  if (!Number.isInteger(height) || height < 1) {
    throw new RangeError(`board_height must be a whole number from 1, not ${height}`);
  }
  return { width, height, lowerColumns };
}

/** One attempt: nuggets first, then clusters in the rock between them, then a rock for each. */
function makeBoard(grid: Grid, config: Config, rng: Rng): Board {
  const { game, engineering } = config;
  const { nugget_spacing, cluster_spacing, layer_spread } = engineering.boardgen;
  const hexes = allHexes(grid);

  const deepEnough = hexes.filter((hex) => rowOf(grid, hex) >= game.nugget_free_rows);
  const gold = new Set(scatter(grid, deepEnough, nugget_spacing, rng.fork('nuggets')));
  const rocks = hexes.filter((hex) => !gold.has(hex));
  const clusters = growClusters(grid, rocks, game, cluster_spacing, rng.fork('clusters'));
  const chosen = chooseRocks(grid, clusters, game.rock_types, layer_spread, rng.fork('rocks'));

  const cells = hexes.map((hex): Cell => {
    const cluster = clusters.of[hex];
    return cluster === undefined ? NUGGET : (chosen[cluster] as Cell);
  });
  return { ...grid, cells };
}

/**
 * The hard rule a board breaks, in words, or undefined if it keeps them all
 * (GDD §2):
 *
 * - it has at least one nugget, and none in the first rows (Q45);
 * - no two nuggets are so close that one dig collects both (Q27). So every
 *   nugget has rock around it and can be collected;
 * - no cluster is too large (Q46), or reaches from side to side, since it could
 *   not be dug around (Q15).
 */
export function brokenRule(board: Board, game: GameConfig): string | undefined {
  const gold = nuggets(board);
  if (gold.length === 0) return 'no nugget';
  if (gold.some((hex) => rowOf(board, hex) < game.nugget_free_rows)) return 'a nugget too near the top';
  const near = game.nugget_distance_min - 1;
  if (gold.some((hex) => hexesWithin(board, hex, near).some((other) => other !== hex && isNugget(board, other)))) {
    return 'two nuggets too close together';
  }
  const clusters = findClusters(board);
  const large = clusters.find(({ hexes }) => hexes.length > game.cluster_size_max);
  if (large !== undefined) return `a cluster of ${large.rock} of ${large.hexes.length} hexes`;
  const across = clusters.find((cluster) => reachesAcross(board, cluster));
  return across === undefined ? undefined : `a cluster of ${across.rock} from side to side`;
}
