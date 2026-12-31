import { DEFAULT_CONFIG, withBoardgenKnobs, withGameValues } from '@digdug/config';
import { isNugget, neighbours } from '@digdug/core';
import { describe, expect, it } from 'vitest';

import { type Check, generateBatch, reportOnBatch } from './report.ts';

// Over a thousand boards, so it has a file to itself: Vitest runs files side by
// side, and the other tests of the generator need not wait for it.

const { board_page, board_checks } = DEFAULT_CONFIG.engineering;
const PLAYERS = Object.keys(DEFAULT_CONFIG.game.board_height).map(Number);

// The layers are set aside, not gone (Q64), so both ways of choosing rocks are held to the aims.
const LAYERED = withGameValues(DEFAULT_CONFIG, { rocks_by_depth: true });
const EQUAL = withGameValues(DEFAULT_CONFIG, { rocks_by_depth: false });

const missed = (checks: readonly Check[]): Check[] => checks.filter((check) => !check.holds);

describe('the aims of GDD §2, over a batch of boards', () => {
  describe.each([
    // Rarely, a cluster has every rock around it, and the board is made again.
    ['rocks equally likely at every depth', EQUAL, 2],
    ['rocks in layers', LAYERED, 1],
  ])('with %s', (_, config, attempts) => {
    it.each(PLAYERS)('hold for %i players', (players) => {
      const batch = generateBatch(players, config, board_checks.report_boards);
      expect(missed(reportOnBatch(batch, config).checks)).toEqual([]);
      expect(Math.max(...batch.attempts)).toBeLessThanOrEqual(attempts);
    });
  });

  it('are missed by boards made the other way, so that the checks tell the two apart', () => {
    expect(missed(reportOnBatch(generateBatch(2, LAYERED, 60), EQUAL).checks)).toHaveLength(2);
    expect(missed(reportOnBatch(generateBatch(2, EQUAL, 60), LAYERED).checks).length).toBeGreaterThan(0);
  });

  it('hold for every knob setting the page offers', () => {
    for (const nugget_spacing of board_page.nugget_spacing_candidates) {
      for (const layer_spread of board_page.layer_spread_candidates) {
        const config = withBoardgenKnobs(LAYERED, { nugget_spacing, layer_spread });
        const { checks } = reportOnBatch(generateBatch(2, config, 60), config);
        expect(missed(checks), `spacing ${nugget_spacing}, spread ${layer_spread}`).toEqual([]);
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
