import { GAME_CONFIG } from '@digdug/config';
import { allHexes, colOf, createRng, type Grid, type HexId, neighbours, rowOf } from '@digdug/core';
import { describe, expect, it } from 'vitest';

import { clusterColumns, type Clusters, growClusters } from './clusters.ts';
import { scatter } from './scatter.ts';

const SHARE = GAME_CONFIG.cluster_width_share;
const GRID: Grid = { width: 10, height: 24, lowerColumns: 'even' };
const hexes = allHexes(GRID);

/** Clusters grown between nuggets, for a few seeds, with the rock hexes they were grown in. */
const grown = ['a', 'b', 'c', 'd', 'e'].map((seed): { rocks: HexId[]; clusters: Clusters } => {
  const gold = new Set(scatter(GRID, hexes, 3, 0, createRng(seed)));
  const rocks = hexes.filter((hex) => !gold.has(hex));
  return { rocks, clusters: growClusters(GRID, rocks, SHARE, createRng(seed)) };
});

const span = (values: readonly number[]): number => Math.max(...values) - Math.min(...values) + 1;

describe('clusterColumns', () => {
  it.each([
    [8, 2, 4],
    [9, 3, 4],
    [10, 3, 5],
    [11, 3, 5],
    [12, 3, 6],
    [2, 1, 1],
  ])('takes a quarter to half of %i columns as %i to %i', (width, min, max) => {
    expect(clusterColumns(width, SHARE)).toEqual({ min, max });
  });
});

describe('growClusters', () => {
  it('puts every rock hex in one cluster, and no nugget in any', () => {
    for (const { rocks, clusters } of grown) {
      expect(clusters.hexes.flat().sort((a, b) => a - b)).toEqual(rocks);
      clusters.hexes.forEach((cluster, id) => cluster.forEach((hex) => expect(clusters.of[hex]).toBe(id)));
      expect(clusters.of.filter((cluster) => cluster !== undefined)).toHaveLength(rocks.length);
    }
  });

  it('keeps each cluster in one piece', () => {
    for (const { clusters } of grown) {
      clusters.hexes.forEach((cluster, id) => {
        const reached = new Set([cluster[0] as HexId]);
        for (const hex of reached) {
          for (const next of neighbours(GRID, hex)) if (clusters.of[next] === id) reached.add(next);
        }
        expect(reached.size).toBe(cluster.length);
      });
    }
  });

  it('never grows a cluster past half the columns, across or down', () => {
    const { max } = clusterColumns(GRID.width, SHARE);
    for (const { clusters } of grown) {
      for (const cluster of clusters.hexes) {
        expect(span(cluster.map((hex) => colOf(GRID, hex)))).toBeLessThanOrEqual(max);
        expect(span(cluster.map((hex) => rowOf(GRID, hex)))).toBeLessThanOrEqual(max);
      }
    }
  });
});
