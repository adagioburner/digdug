import { DEFAULT_CONFIG, LOWER_COLUMNS, withBoardgenKnobs } from '@digdug/config';
import { describe, expect, it } from 'vitest';

import { generateBatch, reportOnBatch } from './report.ts';
import { sized } from './sized.ts';

// Thousands of boards, so it has a file to itself: Vitest runs files side by
// side, and the other tests of the generator need not wait for it.

const { board_page, board_checks } = DEFAULT_CONFIG.engineering;

describe('the aims of GDD §2, over a batch of boards', () => {
  const heights = [board_page.height_candidates[0], board_page.height_candidates.at(-1)] as [number, number];
  const shapes = board_page.width_candidates.flatMap((width) =>
    heights.flatMap((height) => LOWER_COLUMNS.map((lowerColumns) => [width, height, lowerColumns] as const)),
  );

  it.each(shapes)('hold for boards %i wide and %i deep, the %s columns lower', (width, height, lowerColumns) => {
    const config = sized(width, height, lowerColumns);
    const batch = generateBatch(config, board_checks.report_boards);
    const missed = reportOnBatch(batch, config).checks.filter((check) => !check.holds);
    expect(missed).toEqual([]);
    expect(Math.max(...batch.attempts)).toBe(1);
  });

  it('hold for every knob setting the page offers', () => {
    for (const nugget_spacing of board_page.nugget_spacing_candidates) {
      for (const layer_spread of board_page.layer_spread_candidates) {
        const config = withBoardgenKnobs(sized(10, 24), { nugget_spacing, layer_spread });
        const missed = reportOnBatch(generateBatch(config, 60), config).checks.filter((check) => !check.holds);
        expect(missed, `spacing ${nugget_spacing}, spread ${layer_spread}`).toEqual([]);
      }
    }
  });
});
