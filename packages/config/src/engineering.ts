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
    version: 1,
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
    nugget_spacing_candidates: [3, 3.5],
    layer_spread_candidates: [0.06, 0.1, 0.16],
  },
  game_page: {
    name_max_characters: 20,
    seed_max_characters: 40,
    notice_seconds: 2,
    // "10 across works well", which Andrei said of the board on a phone (Q13).
    hexes_across: 10,
    zoom_max: 2,
    finger_rest_seconds: 0.5,
    zoom_of_wheel: 0.002,
  },
  computer_page: {
    // A frame of a screen that draws 60 a second is under 17 ms, and drawing it takes some of them.
    slice_ms: 12,
  },
  online: {
    game_name_max_characters: 40,
    password_max_characters: 200,
    // The most Cloudflare's runtime does.
    password_hash_rounds: 100_000,
    game_id_characters: 10,
    reconnect_seconds: { first: 1, most: 20 },
    typing_settles_ms: 700,
  },
  standin: {
    run_digs_max: 4,
  },
  game_report: {
    games: 100,
    depths: [15, 20, 25, 30, 35],
  },
  computer_report: {
    boards: 20,
    // A computer that imagines more plays no better (docs/plans/PHASE_4.md §3e).
    imagined: 2000,
  },
};
