import type { EngineeringConfig } from './types.ts';

/**
 * Numbers the code adds for itself. None of them is Andrei's, and none is a
 * decision about the game: they are how the code meets the aims he gave
 * (docs/plans/PHASE_1.md §5.5 says how each was found).
 */
export const ENGINEERING_CONFIG: EngineeringConfig = {
  boardgen: {
    // The middle of his "about 2-4 hexes apart" (Q15).
    nugget_spacing: 3,
    nugget_stray_chance: 0.005,
    layer_spread: 0.1,
    max_attempts: 100,
  },
  board_checks: {
    depth_band_share: 0.25,
    // "Mostly sand, clay, and sandstone", which ice stands in for since Q29.
    top_rocks: 3,
    // "Goes down to granite and basalt."
    bottom_rocks: 2,
    mostly_share: 0.5,
    typical_share: 0.5,
    touching_share_max: 0.1,
    report_boards: 200,
  },
  board_page: {
    width_candidates: [8, 9, 10, 11, 12],
    height_candidates: [16, 24, 32, 40, 48],
    height_start: 24,
    hex_height_shares: [1, 0.85, 0.7],
    nugget_spacing_candidates: [2.5, 3, 3.5, 4],
    layer_spread_candidates: [0.06, 0.1, 0.16],
  },
};
