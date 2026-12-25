import { allHexes, createRng, distance, type Grid } from '@digdug/core';
import { describe, expect, it } from 'vitest';

import { scatter } from './scatter.ts';

const GRID: Grid = { width: 10, height: 24, lowerColumns: 'even' };
const hexes = allHexes(GRID);

/** The scatter for each of a few seeds. */
function scattered(spacing: number, strayChance = 0, from = hexes): number[][] {
  return ['a', 'b', 'c', 'd', 'e'].map((seed) => scatter(GRID, from, spacing, strayChance, createRng(seed)));
}

function pairs(taken: readonly number[]): [number, number][] {
  return taken.flatMap((a, i) => taken.slice(i + 1).map((b): [number, number] => [a, b]));
}

describe('scatter', () => {
  it.each([1, 2, 3, 4])('keeps hexes at least %i apart, and leaves no room for one more', (spacing) => {
    for (const taken of scattered(spacing)) {
      for (const [a, b] of pairs(taken)) expect(distance(GRID, a, b)).toBeGreaterThanOrEqual(spacing);
      const crowded = (hex: number): boolean => taken.some((other) => distance(GRID, hex, other) < spacing);
      expect(hexes.filter((hex) => !taken.includes(hex)).every(crowded)).toBe(true);
    }
  });

  it('takes every hex when they need no distance', () => {
    for (const taken of scattered(1)) expect(taken).toHaveLength(hexes.length);
  });

  it('meets a spacing between two whole numbers between their two densities', () => {
    const count = (spacing: number): number => scattered(spacing).reduce((sum, taken) => sum + taken.length, 0);
    const counts = [2, 2.25, 2.5, 2.75, 3, 3.5, 4].map(count);
    expect(counts).toEqual([...counts].sort((a, b) => b - a));
    expect(new Set(counts).size).toBe(counts.length);
  });

  it('lets strays touch, and nothing else', () => {
    const touching = (strayChance: number): number =>
      scattered(3, strayChance).flatMap(pairs).filter(([a, b]) => distance(GRID, a, b) === 1).length;
    expect(touching(0)).toBe(0);
    expect(touching(0.05)).toBeGreaterThan(0);
  });

  it('takes only from the hexes it is given', () => {
    const some = hexes.filter((hex) => hex % 3 === 0);
    for (const taken of scattered(3, 0.05, some)) expect(taken.every((hex) => some.includes(hex))).toBe(true);
  });
});
