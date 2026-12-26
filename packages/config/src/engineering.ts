import type { EngineeringConfig } from './types.ts';

/**
 * Numbers the code adds for itself. None of them is Andrei's, and none is a
 * decision about the game: they are how the code meets the aims he gave
 * (docs/ARCHITECTURE.md says how each was found).
 */
export const ENGINEERING_CONFIG: EngineeringConfig = {
  boardgen: {
    // The middle of his "about 2-4 hexes apart" (Q15), and the closest that Q27 allows.
    nugget_spacing: 3,
    cluster_spacing: 2.5,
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
    report_boards: 200,
  },
  board_page: {
    // Twelve for each player gives each 12 to 13 nuggets, one a turn for the
    // middle of his "10-15 round game" (Q13, Q15).
    heights_to_try: { 2: 24, 3: 36, 4: 48, 5: 60, 6: 72 },
    nugget_spacing_candidates: [3, 3.5],
    layer_spread_candidates: [0.06, 0.1, 0.16],
  },
};
