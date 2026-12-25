import { describe, expect, it } from 'vitest';

import {
  DEFAULT_CONFIG,
  ENGINEERING_CONFIG,
  GAME_CONFIG,
  GDD_ROWS,
  isNotDecided,
  PLAY_CONFIG,
  read,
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

  it('has no range upside down', () => {
    const ranges = rangesIn(DEFAULT_CONFIG, 'config');
    expect(ranges.length).toBeGreaterThan(0);
    for (const { path, min, max } of ranges) expect(min, path).toBeLessThanOrEqual(max);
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
  const { boardgen, board_checks, board_page } = ENGINEERING_CONFIG;

  it('keeps every share between 0 and 1', () => {
    const shares = {
      nugget_stray_chance: boardgen.nugget_stray_chance,
      layer_spread: boardgen.layer_spread,
      depth_band_share: board_checks.depth_band_share,
      mostly_share: board_checks.mostly_share,
      typical_share: board_checks.typical_share,
      touching_share_max: board_checks.touching_share_max,
    };
    for (const [name, share] of Object.entries(shares)) {
      expect(share, name).toBeGreaterThan(0);
      expect(share, name).toBeLessThan(1);
    }
  });

  it('spaces nuggets within the distance Andrei gave (Q15)', () => {
    const { min, max } = GAME_CONFIG.nugget_distance_average;
    for (const spacing of [boardgen.nugget_spacing, ...board_page.nugget_spacing_candidates]) {
      expect(spacing).toBeGreaterThanOrEqual(min);
      expect(spacing).toBeLessThanOrEqual(max);
    }
  });

  it.each([
    ['width_candidates', board_page.width_candidates],
    ['height_candidates', board_page.height_candidates],
    ['nugget_spacing_candidates', board_page.nugget_spacing_candidates],
    ['layer_spread_candidates', board_page.layer_spread_candidates],
  ])('offers %s in order, none twice', (_, candidates) => {
    expect([...new Set(candidates)].sort((a, b) => a - b)).toEqual(candidates);
  });

  it('offers what the page and the generator start with', () => {
    const width = GAME_CONFIG.board_width;
    expect(isNotDecided(width) && width.first_to_try).toBe(10);
    expect(board_page.width_candidates).toContain(10);
    expect(board_page.height_candidates).toContain(board_page.height_start);
    expect(board_page.hex_height_shares[0]).toBe(1);
    expect(board_page.nugget_spacing_candidates).toContain(boardgen.nugget_spacing);
    expect(board_page.layer_spread_candidates).toContain(boardgen.layer_spread);
  });
});

describe('withGameValues and withBoardgenKnobs', () => {
  it('tries a candidate in a copy, and leaves the config alone', () => {
    const before = JSON.stringify(DEFAULT_CONFIG);
    const sized = withGameValues(DEFAULT_CONFIG, { board_width: 9, lower_columns: 'odd' });
    const tried = withBoardgenKnobs(sized, { nugget_spacing: 2 });
    expect(read(tried.game, 'board_width')).toBe(9);
    expect(read(tried.game, 'lower_columns')).toBe('odd');
    expect(tried.game.starting_money).toBe(GAME_CONFIG.starting_money);
    expect(tried.engineering.boardgen).toEqual({ ...ENGINEERING_CONFIG.boardgen, nugget_spacing: 2 });
    expect(JSON.stringify(DEFAULT_CONFIG)).toBe(before);
    expect(() => read(DEFAULT_CONFIG.game, 'board_width')).toThrow();
  });
});
