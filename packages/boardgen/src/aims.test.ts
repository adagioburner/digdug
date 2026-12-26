import { DEFAULT_CONFIG, withBoardgenKnobs } from '@digdug/config';
import { isNugget, neighbours } from '@digdug/core';
import { describe, expect, it } from 'vitest';

import { type Check, generateBatch, reportOnBatch } from './report.ts';

// Over a thousand boards, so it has a file to itself: Vitest runs files side by
// side, and the other tests of the generator need not wait for it.

const { board_page, board_checks } = DEFAULT_CONFIG.engineering;
const PLAYERS = Object.keys(DEFAULT_CONFIG.game.board_height).map(Number);

const missed = (checks: readonly Check[]): Check[] => checks.filter((check) => !check.holds);

describe('the aims of GDD §2, over a batch of boards', () => {
  it.each(PLAYERS)('hold for %i players', (players) => {
    const batch = generateBatch(players, DEFAULT_CONFIG, board_checks.report_boards);
    expect(missed(reportOnBatch(batch, DEFAULT_CONFIG).checks)).toEqual([]);
    expect(Math.max(...batch.attempts)).toBe(1);
  });

  it('hold for every knob setting the page offers, but for how many nuggets there are', () => {
    for (const nugget_spacing of board_page.nugget_spacing_candidates) {
      for (const layer_spread of board_page.layer_spread_candidates) {
        const config = withBoardgenKnobs(DEFAULT_CONFIG, { nugget_spacing, layer_spread });
        const { checks } = reportOnBatch(generateBatch(2, config, 60), config);
        // Nuggets further apart are fewer, and the depths are for the spacing the config has.
        const others = checks.filter(({ name }) => !name.startsWith('Nuggets for each player'));
        expect(others).toHaveLength(checks.length - 1);
        expect(missed(others), `spacing ${nugget_spacing}, spread ${layer_spread}`).toEqual([]);
      }
    }
  });

  it('never let one dig collect two nuggets (Q27)', () => {
    for (const board of generateBatch(6, DEFAULT_CONFIG, 40).boards) {
      const collected = board.cells.map((_, hex) => neighbours(board, hex).filter((next) => isNugget(board, next)).length);
      expect(Math.max(...collected)).toBe(1);
    }
  });
});
