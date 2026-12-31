import type { RockType } from '@digdug/config';
import { depthShare, type Grid, type HexId, neighbours, type Rng } from '@digdug/core';

import type { Clusters } from './clusters.ts';

/**
 * A rock for each cluster (GDD §2, Q15, Q26, Q64).
 *
 * With `layerSpread` null there are no layers: every rock is equally likely for
 * every cluster, wherever it lies (Q64).
 *
 * Otherwise each rock has a home depth, spread evenly down the board in the
 * order of `rocks`, and a cluster draws its rock by a bell curve on how far each
 * home is from its own middle (Q15). `layerSpread` is the curve's width: the
 * smaller, the clearer the layers.
 *
 * Either way a cluster never takes the rock of a cluster it touches, so
 * clusters do not merge into wider ones; if every rock is taken around it, it
 * draws from all of them, and the hard rules judge the board (generate.ts).
 *
 * Clusters choose from the top down. Chosen in random order, a cluster near
 * the top that came late could find every rock of the top taken around it, and
 * end up with slate or granite.
 */
export function chooseRocks(
  grid: Grid,
  clusters: Clusters,
  rocks: readonly RockType[],
  layerSpread: number | null,
  rng: Rng,
): RockType[] {
  const homes = rocks.map((_, i) => (i + 0.5) / rocks.length);
  const chosen: (RockType | undefined)[] = clusters.hexes.map(() => undefined);
  const middles = clusters.hexes.map((hexes) => mean(hexes.map((hex) => depthShare(grid, hex))));
  const touching = touchingClusters(grid, clusters);

  const fromTheTop = rng.shuffle(middles.map((_, cluster) => cluster));
  fromTheTop.sort((a, b) => (middles[a] as number) - (middles[b] as number));

  for (const cluster of fromTheTop) {
    const around = new Set([...(touching[cluster] as Set<number>)].map((other) => chosen[other]));
    const free = rocks.filter((rock) => !around.has(rock));
    const choices = free.length > 0 ? free : rocks;
    if (layerSpread === null) {
      chosen[cluster] = rng.pick(choices);
      continue;
    }
    const offset = (rock: RockType): number =>
      (middles[cluster] as number) - (homes[rocks.indexOf(rock)] as number);
    const weights = choices.map((rock) => Math.exp(-(offset(rock) ** 2) / (2 * layerSpread ** 2)));
    chosen[cluster] = weights.some((weight) => weight > 0)
      ? rng.weightedPick(choices, weights)
      : nearest(choices, offset);
  }
  return chosen as RockType[];
}

/** For a curve so narrow that every weight rounds to 0: the rock whose home is nearest. */
function nearest(rocks: readonly RockType[], offset: (rock: RockType) => number): RockType {
  return rocks.reduce((best, rock) => (Math.abs(offset(rock)) < Math.abs(offset(best)) ? rock : best));
}

/** For each cluster, the clusters it touches. */
function touchingClusters(grid: Grid, { hexes, of }: Clusters): Set<number>[] {
  return hexes.map((cluster, id) => {
    const touched = cluster.flatMap((hex: HexId) => neighbours(grid, hex).map((next) => of[next]));
    return new Set(touched.filter((other): other is number => other !== undefined && other !== id));
  });
}

function mean(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}
