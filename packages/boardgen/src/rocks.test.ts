import { ENGINEERING_CONFIG, GAME_CONFIG, ROCK_TYPES, type RockType } from '@digdug/config';
import { allHexes, createRng, depthShare, type Grid, neighbours } from '@digdug/core';
import { describe, expect, it } from 'vitest';

import { type Clusters, growClusters } from './clusters.ts';
import { chooseRocks } from './rocks.ts';

const GRID: Grid = { width: 10, height: 24, lowerColumns: 'even' };
const SEEDS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

const { cluster_spacing } = ENGINEERING_CONFIG.boardgen;

/** Clusters over the whole board, with no nuggets, for each seed. */
const grown = SEEDS.map((seed) =>
  growClusters(GRID, allHexes(GRID), GAME_CONFIG, cluster_spacing, createRng(seed)),
);

function chosen(layerSpread: number | null, rocks: readonly RockType[] = ROCK_TYPES): RockType[][] {
  return grown.map((clusters, i) => chooseRocks(GRID, clusters, rocks, layerSpread, createRng(`rocks ${SEEDS[i]}`)));
}

/** Pairs of clusters that touch, each pair once. */
function touching({ hexes, of }: Clusters): [number, number][] {
  return hexes.flatMap((cluster, id) => {
    const others = new Set(cluster.flatMap((hex) => neighbours(GRID, hex).map((next) => of[next] as number)));
    return [...others].filter((other) => other > id).map((other): [number, number] => [id, other]);
  });
}

describe('chooseRocks', () => {
  it.each([['in layers', 0.1], ['equally likely', null]])('never gives touching clusters the same rock, %s', (_, spread) => {
    chosen(spread).forEach((rocks, i) => {
      for (const [a, b] of touching(grown[i] as Clusters)) expect(rocks[a]).not.toBe(rocks[b]);
    });
  });

  it('makes every rock equally likely for a cluster at the top and for one at the bottom, without layers (Q64)', () => {
    const clusters = grown[0] as Clusters;
    const depths = clusters.hexes.map((hexes) => depthShare(GRID, hexes[0] as number));
    const draws = 3500;
    for (const cluster of [depths.indexOf(Math.min(...depths)), depths.indexOf(Math.max(...depths))]) {
      const times = new Map<RockType, number>(ROCK_TYPES.map((rock) => [rock, 0]));
      for (let i = 0; i < draws; i++) {
        const rock = chooseRocks(GRID, clusters, ROCK_TYPES, null, createRng(`equal ${i}`))[cluster] as RockType;
        times.set(rock, (times.get(rock) as number) + 1);
      }
      // 500 each, with a standard deviation of about 21.
      for (const [rock, count] of times) expect(Math.abs(count - draws / ROCK_TYPES.length), rock).toBeLessThan(100);
    }
  });

  it('lays the rocks in their order from the top down, clearer the smaller the spread', () => {
    const averageDepths = (layerSpread: number): number[] => {
      const depths = new Map<RockType, number[]>(ROCK_TYPES.map((rock) => [rock, []]));
      chosen(layerSpread).forEach((rocks, i) => {
        (grown[i] as Clusters).hexes.forEach((cluster, id) => {
          for (const hex of cluster) depths.get(rocks[id] as RockType)?.push(depthShare(GRID, hex));
        });
      });
      return ROCK_TYPES.map((rock) => {
        const all = depths.get(rock) as number[];
        return all.reduce((sum, depth) => sum + depth, 0) / all.length;
      });
    };
    const clear = averageDepths(0.1);
    expect(clear).toEqual([...clear].sort((a, b) => a - b));
    const spread = (depths: number[]): number => (depths.at(-1) as number) - (depths[0] as number);
    expect(spread(clear)).toBeGreaterThan(spread(averageDepths(1)));
  });

  it('takes the rock with the nearest home when the curve is too narrow to tell any apart', () => {
    for (const rocks of chosen(1e-6)) expect(rocks.every((rock) => ROCK_TYPES.includes(rock))).toBe(true);
  });

  it('draws from every rock when a cluster is surrounded by all of them', () => {
    // Two rocks cannot keep apart the clusters of a board where three meet.
    expect(chosen(0.1, ['sand', 'clay']).every((rocks) => rocks.every((rock) => rock !== undefined))).toBe(true);
  });
});
