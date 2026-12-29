import { ENGINEERING_CONFIG, GAME_CONFIG } from '@digdug/config';
import { allHexes, colOf, createRng, type Grid, type HexId, neighbours, rowOf } from '@digdug/core';
import { describe, expect, it } from 'vitest';

import { clusterColumns, type Clusters, growClusters } from './clusters.ts';
import { scatter } from './scatter.ts';

const { cluster_columns, cluster_size_max } = GAME_CONFIG;
const { cluster_spacing } = ENGINEERING_CONFIG.boardgen;
const GRID: Grid = { width: 10, height: 24, lowerColumns: 'even' };
const hexes = allHexes(GRID);

/** Clusters grown between nuggets, for a few seeds, with the rock hexes they were grown in. */
const grown = ['a', 'b', 'c', 'd', 'e'].map((seed): { rocks: HexId[]; clusters: Clusters } => {
  const gold = new Set(scatter(GRID, hexes, 3, createRng(seed)));
  const rocks = hexes.filter((hex) => !gold.has(hex));
  return { rocks, clusters: growClusters(GRID, rocks, GAME_CONFIG, cluster_spacing, createRng(seed)) };
});

const span = (values: readonly number[]): number => Math.max(...values) - Math.min(...values) + 1;

describe('clusterColumns', () => {
  it('is a quarter to half of a board 10 across, and the same on a wider one (Q15, Q60)', () => {
    expect(cluster_columns).toEqual({ min: Math.ceil(10 / 4), max: 10 / 2 });
    for (const width of [10, GAME_CONFIG.board_width]) expect(clusterColumns(width, cluster_columns)).toEqual(cluster_columns);
  });

  it.each([
    [5, 3, 4],
    [3, 2, 2],
    [2, 1, 1],
  ])('leaves a way around on a board of %i columns', (width, min, max) => {
    expect(clusterColumns(width, cluster_columns)).toEqual({ min, max });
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

  it('never grows a cluster past the most columns, across or down', () => {
    const { max } = clusterColumns(GRID.width, cluster_columns);
    for (const { clusters } of grown) {
      for (const cluster of clusters.hexes) {
        expect(span(cluster.map((hex) => colOf(GRID, hex)))).toBeLessThanOrEqual(max);
        expect(span(cluster.map((hex) => rowOf(GRID, hex)))).toBeLessThanOrEqual(max);
      }
    }
  });

  it('never grows a cluster past the largest size, and does reach it (Q46)', () => {
    const sizes = grown.flatMap(({ clusters }) => clusters.hexes.map((cluster) => cluster.length));
    expect(Math.max(...sizes)).toBe(cluster_size_max);
  });

  it('makes smaller clusters the closer they start', () => {
    const count = (spacing: number): number =>
      grown.reduce((sum, { rocks }) => sum + growClusters(GRID, rocks, GAME_CONFIG, spacing, createRng('a')).hexes.length, 0);
    expect(count(2)).toBeGreaterThan(count(3));
  });
});
