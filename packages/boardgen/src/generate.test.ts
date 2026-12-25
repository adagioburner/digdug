import { DEFAULT_CONFIG, LOWER_COLUMNS, NotDecidedError, withBoardgenKnobs, withGameValues } from '@digdug/config';
import { boardToText, depthShare, nuggets } from '@digdug/core';
import { describe, expect, it } from 'vitest';

import { BoardGenerationFailed, generateBoard, generateBoardWithAttempts, gridOf } from './generate.ts';
import { findClusters, measureBoard } from './measure.ts';
import { batchSeed, formatBoardReport, generateBatch, reportOnBatch } from './report.ts';
import { sized } from './sized.ts';

const { board_checks } = DEFAULT_CONFIG.engineering;

describe('generateBoard', () => {
  it('makes the same board from the same seed and config, and another from another seed', () => {
    const config = sized(10, 24);
    expect(generateBoard('digdug', config)).toEqual(generateBoard('digdug', config));
    expect(generateBoard('digdug', config)).not.toEqual(generateBoard('digdug ', config));
  });

  it('leaves the config it was given as it was', () => {
    const config = sized(10, 24);
    const before = JSON.stringify(config);
    generateBoard('digdug', config);
    expect(JSON.stringify(config)).toBe(before);
  });

  it('has the shape asked for, every hex filled', () => {
    for (const lowerColumns of LOWER_COLUMNS) {
      const board = generateBoard('digdug', sized(9, 16, lowerColumns));
      expect(board).toMatchObject({ width: 9, height: 16, lowerColumns });
      expect(board.cells).toHaveLength(9 * 16);
    }
  });

  it('stops at each number that is not decided, with its question', () => {
    expect(() => generateBoard('digdug', DEFAULT_CONFIG)).toThrow(NotDecidedError);
    expect(() => generateBoard('digdug', DEFAULT_CONFIG)).toThrow('board_width has no value yet: it waits for Q13');
    const withWidth = withGameValues(DEFAULT_CONFIG, { board_width: 10 });
    expect(() => generateBoard('digdug', withWidth)).toThrow('board_height has no value yet: it waits for Q13');
    const withSize = withGameValues(withWidth, { board_height: 24 });
    expect(() => generateBoard('digdug', withSize)).toThrow('lower_columns has no value yet: it waits for Q41');
  });

  it.each([
    [1, 24],
    [10.5, 24],
    [10, 0],
    [10, 2.5],
  ])('refuses a board %s by %s', (width, height) => {
    expect(() => gridOf(sized(width, height))).toThrow(RangeError);
  });

  it('turns each knob the way it says', () => {
    const counts = (config = sized(10, 24)): number =>
      generateBatch(config, 40).boards.reduce((sum, board) => sum + nuggets(board).length, 0);
    expect(counts(withBoardgenKnobs(sized(10, 24), { nugget_spacing: 4 }))).toBeLessThan(counts());
    expect(counts(withBoardgenKnobs(sized(10, 24), { nugget_spacing: 2 }))).toBeGreaterThan(counts());

    const touching = (config = sized(10, 24)): number =>
      generateBatch(config, 40)
        .boards.map(measureBoard)
        .reduce((sum, { nearestNuggets }) => sum + nearestNuggets.filter((steps) => steps === 1).length, 0);
    expect(touching(withBoardgenKnobs(sized(10, 24), { nugget_stray_chance: 0 }))).toBe(0);
    expect(touching(withBoardgenKnobs(sized(10, 24), { nugget_stray_chance: 0.03 }))).toBeGreaterThan(touching());

    // Rocks of the top found in the bottom half, and the other way round.
    const strays = (layerSpread: number): number =>
      generateBatch(withBoardgenKnobs(sized(10, 24), { layer_spread: layerSpread }), 40).boards.reduce((sum, board) => {
        const rocks = DEFAULT_CONFIG.game.rock_types;
        return (
          sum +
          board.cells.filter((cell, hex) => {
            const deep = depthShare(board, hex) > 0.5;
            const order = rocks.indexOf(cell as (typeof rocks)[number]);
            return order >= 0 && (deep ? order < 2 : order > 4);
          }).length
        );
      }, 0);
    expect(strays(0.05)).toBeLessThan(strays(0.1));
    expect(strays(0.1)).toBeLessThan(strays(0.3));
  });

  it('gives up after max_attempts, saying which rule kept failing', () => {
    // With one rock, the rock between the nuggets is always a single cluster.
    const oneRock = withGameValues(withBoardgenKnobs(sized(4, 6), { max_attempts: 3 }), {
      rock_types: ['sand'],
      n_rock_types: 1,
    });
    expect(() => generateBoard('digdug', oneRock)).toThrow(BoardGenerationFailed);
    expect(() => generateBoard('digdug', oneRock)).toThrow('in 3 attempts; the last one had a cluster of sand from side to side');
  });
});

describe('the reference files (golden/README.md before updating them)', () => {
  const config = sized(10, 24);

  it('match the board for the seed digdug', async () => {
    const { board, attempts } = generateBoardWithAttempts('digdug', config);
    const text =
      `# The board for the seed "digdug", 10 wide and 24 deep, the even columns lower.\n` +
      `# ${nuggets(board).length} nuggets, ${findClusters(board).length} clusters, made in ${attempts} attempt.\n` +
      `# A size to look at, not a decision (Q13, Q41). How to read it: docs/ARCHITECTURE.md.\n\n` +
      boardToText(board);
    await expect(text).toMatchFileSnapshot('../../../golden/boards/digdug-10x24.txt');
  });

  it('match the report on 200 boards', async () => {
    const report = formatBoardReport(reportOnBatch(generateBatch(config, board_checks.report_boards), config));
    await expect(report).toMatchFileSnapshot('../../../golden/boards/report-10x24.txt');
  });

  it('come from the seeds the report names', () => {
    expect(generateBatch(config, 2).boards).toEqual([1, 2].map((i) => generateBoard(batchSeed(i), config)));
  });
});
