import { describe, expect, it } from 'vitest';

import {
  DEFAULT_CONFIG,
  ENGINEERING_CONFIG,
  GAME_CONFIG,
  GDD_ROWS,
  PLAY_CONFIG,
  ROCK_TYPES,
  withBoardgenKnobs,
  withGameValues,
} from './index.ts';

/** Every `{ min, max }` anywhere in the config, with where it is. */
function rangesIn(value: unknown, path: string): { path: string; min: number; max: number }[] {
  if (typeof value !== 'object' || value === null) return [];
  const inside = Object.entries(value).flatMap(([key, child]) => rangesIn(child, `${path}.${key}`));
  const { min, max } = value as { min?: unknown; max?: unknown };
  return typeof min === 'number' && typeof max === 'number' ? [{ path, min, max }, ...inside] : inside;
}

describe('the config', () => {
  it('has as many rock types as n_rock_types says, none twice', () => {
    expect(GAME_CONFIG.rock_types).toHaveLength(GAME_CONFIG.n_rock_types);
    expect(new Set(GAME_CONFIG.rock_types).size).toBe(GAME_CONFIG.n_rock_types);
  });

  it('weighs exactly the rocks there are when a market tool is drawn, all alike (Q39)', () => {
    expect(Object.keys(GAME_CONFIG.market_draw_weights).sort()).toEqual([...ROCK_TYPES].sort());
    expect(new Set(Object.values(GAME_CONFIG.market_draw_weights)).size).toBe(1);
  });

  it('has a depth for each number of players, 5 hexes and 5 more for each player (Q60)', () => {
    const { board_height, players } = GAME_CONFIG;
    const each = Array.from({ length: players.max - players.min + 1 }, (_, i) => players.min + i);
    expect(board_height).toEqual(Object.fromEntries(each.map((n) => [n, 5 + 5 * n])));
  });

  it('has no range upside down', () => {
    const ranges = rangesIn(DEFAULT_CONFIG, 'config');
    expect(ranges.length).toBeGreaterThan(0);
    for (const { path, min, max } of ranges) expect(min, path).toBeLessThanOrEqual(max);
  });

  it('starts a player with no more tools than an excavator holds (¶2)', () => {
    expect(GAME_CONFIG.starting_tools).toBeLessThanOrEqual(GAME_CONFIG.n_tools_max);
  });
});

describe('GDD_ROWS', () => {
  it.each([
    ['game', GAME_CONFIG],
    ['play', PLAY_CONFIG],
  ] as const)('holds every value of the %s part in exactly one row', (part, values) => {
    const held = GDD_ROWS.filter((row) => row.part === part).flatMap((row): readonly string[] => row.keys);
    expect([...held].sort()).toEqual(Object.keys(values).sort());
  });

  it('keeps the names Andrei gave', () => {
    const named = GDD_ROWS.filter((row) => row.parameter.startsWith('`'));
    expect(named).toHaveLength(6);
    for (const row of named) expect(row.keys).toContain(row.parameter.replaceAll('`', ''));
  });
});

describe('the numbers the code adds', () => {
  const { boardgen, board_checks, board_page, game_page, computer_page, standin, game_report, computer_report } = ENGINEERING_CONFIG;

  it('keeps every share between 0 and 1', () => {
    const shares = {
      layer_spread: boardgen.layer_spread,
      depth_band_share: board_checks.depth_band_share,
      mostly_share: board_checks.mostly_share,
      typical_share: board_checks.typical_share,
    };
    for (const [name, share] of Object.entries(shares)) {
      expect(share, name).toBeGreaterThan(0);
      expect(share, name).toBeLessThan(1);
    }
  });

  it('spaces nuggets within the distances Andrei gave (Q15, Q27)', () => {
    for (const spacing of [boardgen.nugget_spacing, ...board_page.nugget_spacing_candidates]) {
      expect(spacing).toBeGreaterThanOrEqual(GAME_CONFIG.nugget_distance_min);
      expect(spacing).toBeLessThanOrEqual(GAME_CONFIG.nugget_distance_average.max);
    }
  });

  it.each([
    ['nugget_spacing_candidates', board_page.nugget_spacing_candidates],
    ['layer_spread_candidates', board_page.layer_spread_candidates],
    ['depths', game_report.depths],
  ])('offers %s in order, none twice', (_, candidates) => {
    expect([...new Set(candidates)].sort((a, b) => a - b)).toEqual(candidates);
  });

  it('offers what the generator starts with', () => {
    expect(board_page.nugget_spacing_candidates).toContain(boardgen.nugget_spacing);
    expect(board_page.layer_spread_candidates).toContain(boardgen.layer_spread);
  });

  it('counts games, digs and characters in whole numbers above 0', () => {
    const { name_max_characters, seed_max_characters, hexes_across } = game_page;
    const reports = [game_report.games, ...game_report.depths, computer_report.boards, computer_report.imagined];
    for (const count of [standin.run_digs_max, ...reports, name_max_characters, seed_max_characters, hexes_across]) {
      expect(count).toBeGreaterThan(0);
      expect(Number.isInteger(count)).toBe(true);
    }
  });

  it('zooms in from the size a game opens at, and wheels it slowly', () => {
    expect(game_page.zoom_max).toBeGreaterThan(1);
    expect(game_page.finger_rest_seconds).toBeGreaterThan(0);
    expect(game_page.zoom_of_wheel).toBeGreaterThan(0);
    expect(game_page.zoom_of_wheel).toBeLessThan(0.01);
  });

  it('lets the page draw between two slices of thought, and its reader see one step before the next', () => {
    expect(computer_page.slice_ms).toBeGreaterThan(0);
    expect(computer_page.slice_ms).toBeLessThan(1000 / 60);
    expect(computer_page.step_seconds).toBeGreaterThanOrEqual(0);
  });

  it("compares the game's own depths with each other (Q48)", () => {
    expect(game_report.depths).toEqual(expect.arrayContaining(Object.values(GAME_CONFIG.board_height)));
  });
});

describe('withGameValues and withBoardgenKnobs', () => {
  it('tries a candidate in a copy, and leaves the config alone', () => {
    const before = JSON.stringify(DEFAULT_CONFIG);
    const sized = withGameValues(DEFAULT_CONFIG, { board_width: 9, board_height: { 2: 16 } });
    const tried = withBoardgenKnobs(sized, { nugget_spacing: 2 });
    expect(tried.game).toMatchObject({ board_width: 9, board_height: { 2: 16 } });
    expect(tried.game.starting_money).toBe(GAME_CONFIG.starting_money);
    expect(tried.engineering.boardgen).toEqual({ ...ENGINEERING_CONFIG.boardgen, nugget_spacing: 2 });
    expect(JSON.stringify(DEFAULT_CONFIG)).toBe(before);
  });
});
