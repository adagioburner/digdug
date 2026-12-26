import { LOWER_COLUMNS } from '@digdug/config';
import { describe, expect, it } from 'vitest';

import {
  allHexes,
  centre,
  colOf,
  depthShare,
  distance,
  extent,
  type Grid,
  hexesWithin,
  hexId,
  isLowered,
  neighbours,
  rowOf,
  surface,
} from './hex.ts';

/** An even and an odd width, each with either columns lowered. */
const GRIDS: Grid[] = LOWER_COLUMNS.flatMap((lowerColumns) =>
  [5, 6].map((width) => ({ width, height: 7, lowerColumns })),
);
const named = GRIDS.map((grid) => [`${grid.width} wide, ${grid.lowerColumns} columns lower`, grid] as const);

/** How far apart the middles of two hexes that touch are drawn: √3 of a corner's distance. */
const TOUCHING = Math.sqrt(3);

function drawnApart(grid: Grid, a: number, b: number): number {
  const [from, to] = [centre(grid, a), centre(grid, b)];
  return Math.hypot(from.x - to.x, from.y - to.y);
}

/** Steps of the shortest walk from `from` to every hex, found by walking. */
function walkFrom(grid: Grid, from: number): number[] {
  const steps = allHexes(grid).map(() => -1);
  steps[from] = 0;
  const queue = [from];
  for (const hex of queue) {
    for (const next of neighbours(grid, hex)) {
      if (steps[next] === -1) {
        steps[next] = (steps[hex] as number) + 1;
        queue.push(next);
      }
    }
  }
  return steps;
}

const sorted = (hexes: readonly number[]): number[] => [...hexes].sort((a, b) => a - b);

describe.each(named)('a grid %s', (_, grid) => {
  const hexes = allHexes(grid);

  it('touches exactly the hexes drawn one hex away', () => {
    for (const hex of hexes) {
      const drawn = hexes.filter((other) => Math.abs(drawnApart(grid, hex, other) - TOUCHING) < 1e-9);
      expect(sorted(neighbours(grid, hex)), `hex ${hex}`).toEqual(drawn);
    }
  });

  it('touches both ways', () => {
    for (const hex of hexes) {
      for (const other of neighbours(grid, hex)) expect(neighbours(grid, other)).toContain(hex);
    }
  });

  it('gives six neighbours in the middle, and the two of a column straight above and below', () => {
    const middle = hexId(grid, 2, 3);
    expect(neighbours(grid, middle)).toHaveLength(6);
    expect(neighbours(grid, middle)).toEqual(expect.arrayContaining([hexId(grid, 2, 2), hexId(grid, 2, 4)]));
  });

  it('measures distance as the steps of the shortest walk', () => {
    for (const from of hexes) {
      const walked = walkFrom(grid, from);
      expect(hexes.map((to) => distance(grid, from, to))).toEqual(walked);
    }
  });

  it('finds every hex within some steps, and no other', () => {
    for (const hex of hexes) {
      for (const steps of [0, 1, 2, 4]) {
        const near = hexes.filter((other) => other !== hex && distance(grid, hex, other) <= steps);
        expect(sorted(hexesWithin(grid, hex, steps))).toEqual(near);
      }
    }
  });

  it('has the top hex of every column on the surface, the lowered ones too', () => {
    expect(surface(grid).map((hex) => [colOf(grid, hex), rowOf(grid, hex)])).toEqual(
      Array.from({ length: grid.width }, (_, col) => [col, 0]),
    );
    expect(surface(grid).some((hex) => isLowered(grid, colOf(grid, hex)))).toBe(true);
  });

  it('draws every hex inside the room the board takes', () => {
    const { width, height } = extent(grid);
    for (const hex of hexes) {
      const { x, y } = centre(grid, hex);
      expect(x - 1).toBeGreaterThanOrEqual(0);
      expect(x + 1).toBeLessThanOrEqual(width);
      expect(y - Math.sqrt(3) / 2).toBeGreaterThanOrEqual(-1e-9);
      expect(y + Math.sqrt(3) / 2).toBeLessThanOrEqual(height + 1e-9);
      expect(depthShare(grid, hex)).toBeGreaterThan(0);
      expect(depthShare(grid, hex)).toBeLessThan(1);
    }
  });
});

describe('which columns sit lower (Q41)', () => {
  const columns = (width: number, lowerColumns: Grid['lowerColumns']): boolean[] =>
    Array.from({ length: width }, (_, col) => isLowered({ width, height: 1, lowerColumns }, col));

  it('counts the leftmost column as the first', () => {
    expect(columns(5, 'even')).toEqual([false, true, false, true, false]);
    expect(columns(5, 'odd')).toEqual([true, false, true, false, true]);
  });

  it('makes no difference with an even width but mirroring the board, and does with an odd one', () => {
    expect(columns(6, 'odd')).toEqual(columns(6, 'even').reverse());
    expect(columns(5, 'odd')).not.toEqual(columns(5, 'even').reverse());
  });
});

describe('hexId', () => {
  const grid: Grid = { width: 5, height: 7, lowerColumns: 'even' };

  it('goes with colOf and rowOf', () => {
    for (const hex of allHexes(grid)) expect(hexId(grid, colOf(grid, hex), rowOf(grid, hex))).toBe(hex);
  });

  it.each([
    [5, 0],
    [0, 7],
    [-1, 0],
    [0, -1],
    [0.5, 0],
  ])('refuses column %s, row %s, which is off the board', (col, row) => {
    expect(() => hexId(grid, col, row)).toThrow(RangeError);
  });
});
