import { type Config, DEFAULT_CONFIG, LOWER_COLUMNS, NotDecidedError, withBoardgenKnobs, withGameValues } from '@digdug/config';
import { type Board, boardToText, depthShare, nuggets } from '@digdug/core';
import { describe, expect, it } from 'vitest';

import { BoardGenerationFailed, generateBoard, generateBoardWithAttempts, gridOf } from './generate.ts';
import { findClusters } from './measure.ts';
import { batchSeed, formatBoardReport, generateBatch, reportOnBatch } from './report.ts';
import { sized, TRIED } from './sized.ts';

const { board_checks } = DEFAULT_CONFIG.engineering;

describe('generateBoard', () => {
  it('makes the same board from the same seed, players and config, and another from another seed', () => {
    expect(generateBoard('digdug', 2, TRIED)).toEqual(generateBoard('digdug', 2, TRIED));
    expect(generateBoard('digdug', 2, TRIED)).not.toEqual(generateBoard('digdug ', 2, TRIED));
  });

  it('is as deep as the number of players asks for (Q47)', () => {
    const { heights_to_try } = DEFAULT_CONFIG.engineering.board_page;
    for (const [players, height] of Object.entries(heights_to_try)) {
      expect(generateBoard('digdug', Number(players), TRIED)).toMatchObject({ width: 10, height });
    }
    expect(() => generateBoard('digdug', 7, TRIED)).toThrow('there is no board_height for 7 players');
  });

  it('leaves the config it was given as it was', () => {
    const before = JSON.stringify(TRIED);
    generateBoard('digdug', 2, TRIED);
    expect(JSON.stringify(TRIED)).toBe(before);
  });

  it('has the shape asked for, every hex filled', () => {
    for (const lowerColumns of LOWER_COLUMNS) {
      const board = generateBoard('digdug', 2, sized(9, 16, lowerColumns));
      expect(board).toMatchObject({ width: 9, height: 16, lowerColumns });
      expect(board.cells).toHaveLength(9 * 16);
    }
  });

  it('stops at the depth while it is not decided, with its question', () => {
    expect(() => generateBoard('digdug', 2, DEFAULT_CONFIG)).toThrow(NotDecidedError);
    expect(() => generateBoard('digdug', 2, DEFAULT_CONFIG)).toThrow('board_height has no value yet: it waits for Q47');
  });

  it.each([
    [1, 24],
    [10.5, 24],
    [10, 0],
    [10, 2.5],
  ])('refuses a board %s by %s', (width, height) => {
    expect(() => gridOf(2, sized(width, height))).toThrow(RangeError);
  });

  it('turns each knob the way it says', () => {
    const total = (config: Config, count: (board: Board) => number): number =>
      generateBatch(2, config, 40).boards.reduce((sum, board) => sum + count(board), 0);

    const gold = (nugget_spacing: number): number =>
      total(withBoardgenKnobs(TRIED, { nugget_spacing }), (board) => nuggets(board).length);
    expect(gold(3.5)).toBeLessThan(gold(3));
    expect(gold(4)).toBeLessThan(gold(3.5));

    const clusters = (cluster_spacing: number): number =>
      total(withBoardgenKnobs(TRIED, { cluster_spacing }), (board) => findClusters(board).length);
    expect(clusters(3)).toBeLessThan(clusters(2.5));
    expect(clusters(2.5)).toBeLessThan(clusters(2));

    // Rocks of the top found in the bottom half, and the other way round.
    const strays = (layerSpread: number): number =>
      total(withBoardgenKnobs(TRIED, { layer_spread: layerSpread }), (board) => {
        const rocks = DEFAULT_CONFIG.game.rock_types;
        return board.cells.filter((cell, hex) => {
          const deep = depthShare(board, hex) > 0.5;
          const order = rocks.indexOf(cell as (typeof rocks)[number]);
          return order >= 0 && (deep ? order < 2 : order > 4);
        }).length;
      });
    expect(strays(0.05)).toBeLessThan(strays(0.1));
    expect(strays(0.1)).toBeLessThan(strays(0.3));
  });

  it('gives up after max_attempts, saying which rule kept failing', () => {
    // With one rock, the rock between the nuggets is always a single cluster.
    const oneRock = withGameValues(withBoardgenKnobs(sized(4, 6), { max_attempts: 3 }), {
      rock_types: ['sand'],
      n_rock_types: 1,
    });
    expect(() => generateBoard('digdug', 2, oneRock)).toThrow(BoardGenerationFailed);
    expect(() => generateBoard('digdug', 2, oneRock)).toThrow(/in 3 attempts; the last one had a cluster of sand of \d+ hexes/);
  });
});

describe('the reference files (golden/README.md before updating them)', () => {
  it('match the board for the seed digdug', async () => {
    const { board, attempts } = generateBoardWithAttempts('digdug', 2, TRIED);
    const text =
      `# The board for the seed "digdug" and 2 players, 10 wide and 24 deep.\n` +
      `# ${nuggets(board).length} nuggets, ${findClusters(board).length} clusters, made in ${attempts} attempt.\n` +
      `# The depth is one to look at, not a decision (Q47). How to read it: docs/ARCHITECTURE.md.\n\n` +
      boardToText(board);
    await expect(text).toMatchFileSnapshot('../../../golden/boards/digdug-10x24.txt');
  });

  it('match the report on 200 boards', async () => {
    const report = formatBoardReport(reportOnBatch(generateBatch(2, TRIED, board_checks.report_boards), TRIED));
    await expect(report).toMatchFileSnapshot('../../../golden/boards/report-10x24.txt');
  });

  it('come from the seeds the report names', () => {
    expect(generateBatch(2, TRIED, 2).boards).toEqual([1, 2].map((i) => generateBoard(batchSeed(i), 2, TRIED)));
  });
});
