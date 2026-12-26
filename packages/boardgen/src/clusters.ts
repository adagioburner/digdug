import type { GameConfig, Range } from '@digdug/config';
import { colOf, type Grid, type HexId, neighbours, type Rng, rowOf } from '@digdug/core';

import { scatter } from './scatter.ts';

/** The rock hexes split into clusters, before each cluster is given its rock. */
export interface Clusters {
  /** The hexes of each cluster. */
  readonly hexes: readonly (readonly HexId[])[];
  /** The cluster each hex is in, or undefined for a nugget. */
  readonly of: readonly (number | undefined)[];
}

/** The columns a cluster may stand in, in whole numbers: 3 to 5 for a quarter to half of 10. */
export function clusterColumns(width: number, share: Range): Range {
  const min = Math.max(1, Math.ceil(share.min * width));
  return { min, max: Math.max(min, Math.floor(share.max * width)) };
}

interface Growing {
  /** The most columns it may stand in, and the most rows. */
  readonly limit: number;
  readonly hexes: HexId[];
  cols: Range;
  rows: Range;
}

/**
 * Splits every rock hex into clusters that each stand in a quarter to half of
 * the board's columns (GDD §2, Q15), or fewer where there was no room, and
 * have no more hexes than a cluster may (Q46).
 *
 * Starting hexes are scattered `spacing` apart, and the clusters then grow all
 * at once: every hex beside a cluster is a candidate for it, once for each side
 * it touches it on, and candidates are drawn at random until none is left. A
 * cluster may not grow wider than its limit, nor taller, or it would run down
 * the board as a vein. Hexes that no cluster could take each start a cluster of
 * their own.
 */
export function growClusters(
  grid: Grid,
  rocks: readonly HexId[],
  { cluster_width_share, cluster_size_max }: Pick<GameConfig, 'cluster_width_share' | 'cluster_size_max'>,
  spacing: number,
  rng: Rng,
): Clusters {
  const { min, max } = clusterColumns(grid.width, cluster_width_share);
  const clusters: Growing[] = [];
  const of: (number | undefined)[] = Array.from({ length: grid.width * grid.height });
  const isRock = new Set(rocks);
  const candidates: { readonly cluster: number; readonly hex: HexId }[] = [];

  const join = (cluster: number, hex: HexId): void => {
    of[hex] = cluster;
    (clusters[cluster] as Growing).hexes.push(hex);
    for (const next of neighbours(grid, hex)) {
      if (isRock.has(next) && of[next] === undefined) candidates.push({ cluster, hex: next });
    }
  };

  const start = (hex: HexId): void => {
    const col = colOf(grid, hex);
    const row = rowOf(grid, hex);
    clusters.push({
      limit: rng.nextIntInclusive(min, max),
      hexes: [],
      cols: { min: col, max: col },
      rows: { min: row, max: row },
    });
    join(clusters.length - 1, hex);
  };

  const grow = (): void => {
    while (candidates.length > 0) {
      // Draw one, and put the last in its place.
      const at = rng.nextInt(candidates.length);
      const { cluster, hex } = candidates[at] as (typeof candidates)[number];
      const last = candidates.pop() as (typeof candidates)[number];
      if (at < candidates.length) candidates[at] = last;
      if (of[hex] !== undefined) continue;

      const growing = clusters[cluster] as Growing;
      if (growing.hexes.length === cluster_size_max) continue;
      const cols = widened(growing.cols, colOf(grid, hex));
      const rows = widened(growing.rows, rowOf(grid, hex));
      if (span(cols) > growing.limit || span(rows) > growing.limit) continue;
      growing.cols = cols;
      growing.rows = rows;
      join(cluster, hex);
    }
  };

  for (const hex of scatter(grid, rocks, spacing, rng.fork('starts'))) start(hex);
  grow();
  for (const hex of rng.fork('leftovers').shuffle(rocks)) {
    if (of[hex] !== undefined) continue;
    start(hex);
    grow();
  }
  return { hexes: clusters.map(({ hexes }) => hexes), of };
}

function widened({ min, max }: Range, value: number): Range {
  return { min: Math.min(min, value), max: Math.max(max, value) };
}

function span({ min, max }: Range): number {
  return max - min + 1;
}
