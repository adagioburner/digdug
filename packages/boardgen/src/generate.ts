import { type Config, read } from '@digdug/config';
import { allHexes, type Board, type Cell, createRng, type Grid, NUGGET, type Rng, type Seed } from '@digdug/core';

import { growClusters } from './clusters.ts';
import { findClusters, reachesAcross } from './measure.ts';
import { chooseRocks } from './rocks.ts';
import { scatter } from './scatter.ts';

/**
 * The board for a seed (GDD §2). It is an exact function of the seed and the
 * config, so any board can be made again from the two.
 *
 * It needs `board_width`, `board_height` and `lower_columns`, and stops with
 * the question of any that is not decided.
 */
export function generateBoard(seed: Seed, config: Config): Board {
  return generateBoardWithAttempts(seed, config).board;
}

/** The board for a seed, and how many were made before one kept the hard rules. */
export function generateBoardWithAttempts(seed: Seed, config: Config): { board: Board; attempts: number } {
  const grid = gridOf(config);
  const { max_attempts } = config.engineering.boardgen;
  const rng = createRng(seed).fork('board');
  let broken = '';
  for (let attempt = 1; attempt <= max_attempts; attempt++) {
    // Each attempt has a stream of its own, so the first one's result does not
    // depend on how many follow it.
    const board = makeBoard(grid, config, rng.fork(`attempt ${attempt}`));
    const rule = brokenRule(board);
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

/** The shape of the board the config asks for. */
export function gridOf(config: Config): Grid {
  const width = read(config.game, 'board_width');
  const height = read(config.game, 'board_height');
  // One column could not be dug around, whatever was in it.
  if (!Number.isInteger(width) || width < 2) throw new RangeError(`board_width must be a whole number from 2, not ${width}`);
  if (!Number.isInteger(height) || height < 1) {
    throw new RangeError(`board_height must be a whole number from 1, not ${height}`);
  }
  return { width, height, lowerColumns: read(config.game, 'lower_columns') };
}

/** One attempt: nuggets first, then clusters in the rock between them, then a rock for each. */
function makeBoard(grid: Grid, config: Config, rng: Rng): Board {
  const { game, engineering } = config;
  const { nugget_spacing, nugget_stray_chance, layer_spread } = engineering.boardgen;
  const hexes = allHexes(grid);

  const gold = new Set(scatter(grid, hexes, nugget_spacing, nugget_stray_chance, rng.fork('nuggets')));
  const rocks = hexes.filter((hex) => !gold.has(hex));
  const clusters = growClusters(grid, rocks, game.cluster_width_share, rng.fork('clusters'));
  const chosen = chooseRocks(grid, clusters, game.rock_types, layer_spread, rng.fork('rocks'));

  const cells = hexes.map((hex): Cell => {
    const cluster = clusters.of[hex];
    return cluster === undefined ? NUGGET : (chosen[cluster] as Cell);
  });
  return { ...grid, cells };
}

/**
 * The hard rule a board breaks, in words, or undefined if it keeps them all:
 *
 * - no cluster reaches from side to side, since it could not be dug around
 *   (GDD §2, Q15);
 * - it has rock and at least one nugget. Then every nugget can be collected,
 *   since it touches rock or a nugget that is next to rock.
 */
export function brokenRule(board: Board): string | undefined {
  if (!board.cells.includes(NUGGET)) return 'no nugget';
  const clusters = findClusters(board);
  if (clusters.length === 0) return 'no rock';
  const across = clusters.find((cluster) => reachesAcross(board, cluster));
  return across === undefined ? undefined : `a cluster of ${across.rock} from side to side`;
}
