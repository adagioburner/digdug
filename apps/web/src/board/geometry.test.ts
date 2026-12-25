import { type Cluster, findClusters, generateBoard } from '@digdug/boardgen';
import { allHexes, type Board, neighbours } from '@digdug/core';
import { describe, expect, it } from 'vitest';

import { configOf, START } from '../settings.ts';
import { drawingSize, hexPoints, outline } from './geometry.ts';

const BOARD: Board = generateBoard('digdug', configOf({ ...START, width: 9, lower: 'odd', depth: 16 }));

function points(text: string): [number, number][] {
  return [...text.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map(([, x, y]) => [Number(x), Number(y)]);
}

describe('the drawing', () => {
  it.each([1, 0.85, 0.7])('fits every hex, drawn at %s of its height, and leaves no room at the edges', (shape) => {
    const all = allHexes(BOARD).flatMap((hex) => points(hexPoints(BOARD, hex, shape)));
    const { width, height } = drawingSize(BOARD, shape);
    const [xs, ys] = [all.map(([x]) => x), all.map(([, y]) => y)];
    expect(Math.min(...xs)).toBeCloseTo(0, 1);
    expect(Math.min(...ys)).toBeCloseTo(0, 1);
    expect(Math.max(...xs)).toBeCloseTo(width, 1);
    expect(Math.max(...ys)).toBeCloseTo(height, 1);
  });

  it('gives hexes that touch two corners in common, and others none', () => {
    const corners = allHexes(BOARD).map((hex) => new Set(hexPoints(BOARD, hex, 1).split(' ')));
    for (const hex of allHexes(BOARD)) {
      const near = neighbours(BOARD, hex);
      for (const other of allHexes(BOARD).filter((at) => at > hex)) {
        const common = [...(corners[hex] as Set<string>)].filter((corner) => corners[other]?.has(corner));
        expect(common).toHaveLength(near.includes(other) ? 2 : 0);
      }
    }
  });
});

describe('outline', () => {
  it('goes once around a hex on its own', () => {
    expect(points(outline(BOARD, [20], 1))).toHaveLength(12);
  });

  it('closes around a cluster, with no side inside it', () => {
    const cluster = findClusters(BOARD).find(({ hexes }) => hexes.length > 5) as Cluster;
    const sides = outline(BOARD, cluster.hexes, 1).split('M').slice(1);
    // Every corner on the line has a side going in and one coming out.
    const ends = sides.flatMap((side) => side.split('L'));
    expect(ends.every((end) => ends.filter((other) => other === end).length % 2 === 0)).toBe(true);
    const inside = cluster.hexes.flatMap((hex) => neighbours(BOARD, hex).filter((next) => cluster.hexes.includes(next)));
    expect(sides).toHaveLength(6 * cluster.hexes.length - inside.length);
  });
});
