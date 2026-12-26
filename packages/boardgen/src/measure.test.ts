import { DEFAULT_CONFIG } from '@digdug/config';
import { boardFromText, hexId } from '@digdug/core';
import { describe, expect, it } from 'vitest';

import { brokenRule } from './generate.ts';
import { clusterAt, columnsOf, findClusters, measureBoard, reachesAcross, stepsToNearestNugget } from './measure.ts';

/** Slate reaches from side to side, passing under the clay in the middle. */
const WALLED = boardFromText(`
sa    cl    Au
   sa    cl    sa
sl    cl    sl
   sl    sl    sl
Au    sl    ba
   Au    gr    ba
`);

/** The same with one hex of the slate made granite: a gap to dig through. */
const OPEN = boardFromText(`
sa    cl    Au
   sa    cl    sa
sl    cl    gr
   sl    sl    sl
Au    sl    ba
   Au    gr    ba
`);

describe('findClusters', () => {
  it('finds each group of one rock that touches, and the columns it stands in', () => {
    expect(
      findClusters(WALLED).map((cluster) => [cluster.rock, cluster.hexes.length, columnsOf(cluster), cluster.cols]),
    ).toEqual([
      ['sand', 2, 2, { min: 0, max: 1 }],
      ['clay', 3, 2, { min: 2, max: 3 }],
      ['sand', 1, 1, { min: 5, max: 5 }],
      ['slate', 6, 6, { min: 0, max: 5 }],
      ['granite', 1, 1, { min: 3, max: 3 }],
      ['basalt', 2, 2, { min: 4, max: 5 }],
    ]);
  });

  it('sees a cluster from side to side, and not one with a gap', () => {
    const slate = clusterAt(WALLED, hexId(WALLED, 0, 1));
    expect(slate && reachesAcross(WALLED, slate)).toBe(true);
    expect(measureBoard(WALLED).blocked).toBe(true);
    expect(measureBoard(OPEN).blocked).toBe(false);
  });

  it('has no cluster at a nugget', () => {
    expect(clusterAt(WALLED, hexId(WALLED, 4, 0))).toBeUndefined();
  });
});

describe('measureBoard', () => {
  it('counts the nuggets, and the steps from each to the nearest other', () => {
    const { nuggets, nearestNuggets } = measureBoard(WALLED);
    expect(nuggets).toBe(3);
    // One at the top, on its own, and two at the bottom left that touch.
    expect(nearestNuggets).toEqual([4, 1, 1]);
    expect(stepsToNearestNugget(WALLED, hexId(WALLED, 3, 1))).toBe(2);
  });

  it('counts each rock in each row, and how deep it lies', () => {
    const { rocksByRow, depthSums } = measureBoard(WALLED);
    expect(rocksByRow[0]).toMatchObject({ sand: 3, clay: 2, slate: 0 });
    expect(rocksByRow[1]).toMatchObject({ clay: 1, slate: 5 });
    expect(rocksByRow[2]).toMatchObject({ slate: 1, granite: 1, basalt: 2 });
    // The board is 7 half hexes deep. The middles of the second row's slate lie
    // 3 down in the two high columns and 4 in the three lowered ones, and that
    // of the one in the third row 5.
    expect(depthSums.slate).toBeCloseTo((2 * 3 + 3 * 4 + 5) / 7);
  });

  it('counts the rows above the highest nugget', () => {
    expect(measureBoard(WALLED).rowsAboveNuggets).toBe(0);
    expect(measureBoard(boardFromText('sa    sa\n   sa    sa\nsa    Au\n   Au    sa\n')).rowsAboveNuggets).toBe(1);
  });

  it('gives a lone nugget no distance', () => {
    const lone = boardFromText('sa    Au\n   sa    sa\n');
    expect(measureBoard(lone).nearestNuggets).toEqual([]);
    expect(stepsToNearestNugget(lone, hexId(lone, 2, 0))).toBeUndefined();
  });
});

describe('the hard rules', () => {
  /** The rules, but with nuggets free to lie anywhere, as on the boards above. */
  const anywhere = { ...DEFAULT_CONFIG.game, nugget_free_rows: 0, nugget_distance_min: 1 };

  it.each([
    ['no nugget', boardFromText('sa    sa\n   cl    cl\n'), anywhere],
    ['a nugget too near the top', OPEN, { ...anywhere, nugget_free_rows: 1 }],
    ['two nuggets too close together', OPEN, { ...anywhere, nugget_distance_min: 2 }],
    ['a cluster of slate of 6 hexes', WALLED, { ...anywhere, cluster_size_max: 5 }],
    ['a cluster of slate from side to side', WALLED, { ...anywhere, cluster_size_max: 6 }],
    [undefined, OPEN, anywhere],
  ])('find %s', (broken, board, game) => {
    expect(brokenRule(board, game)).toBe(broken);
  });

  it('let two nuggets lie as near as the smallest distance, and no nearer', () => {
    const three = boardFromText('sa    cl\n   sa    cl\nAu    cl\n   sa    Au\n');
    expect(brokenRule(three, { ...anywhere, nugget_distance_min: 3 })).toBeUndefined();
    expect(brokenRule(three, { ...anywhere, nugget_distance_min: 4 })).toBe('two nuggets too close together');
  });
});
