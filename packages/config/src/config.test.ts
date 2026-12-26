import { describe, expect, it } from 'vitest';

import {
  DEFAULT_CONFIG,
  ENGINEERING_CONFIG,
  GAME_CONFIG,
  GDD_ROWS,
  PLAY_CONFIG,
  read,
  ROCK_TYPES,
  withBoardgenKnobs,
  withGameValues,
  withHeightsToTry,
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

  it('has a depth to try for every number of players, deeper for more (Q47)', () => {
    const { min, max } = GAME_CONFIG.players;
    const heights = Object.entries(board_page.heights_to_try);
    expect(heights.map(([players]) => Number(players))).toEqual(Array.from({ length: max - min + 1 }, (_, i) => min + i));
    const deep = heights.map(([, height]) => height);
    expect([...new Set(deep)].sort((a, b) => a - b)).toEqual(deep);
  });

  it.each([
    ['nugget_spacing_candidates', board_page.nugget_spacing_candidates],
    ['layer_spread_candidates', board_page.layer_spread_candidates],
  ])('offers %s in order, none twice', (_, candidates) => {
    expect([...new Set(candidates)].sort((a, b) => a - b)).toEqual(candidates);
  });

  it('offers what the generator starts with', () => {
    expect(board_page.nugget_spacing_candidates).toContain(boardgen.nugget_spacing);
    expect(board_page.layer_spread_candidates).toContain(boardgen.layer_spread);
  });
});

describe('withGameValues, withBoardgenKnobs and withHeightsToTry', () => {
  it('tries a candidate in a copy, and leaves the config alone', () => {
    const before = JSON.stringify(DEFAULT_CONFIG);
    const sized = withHeightsToTry(withGameValues(DEFAULT_CONFIG, { board_width: 9, lower_columns: 'odd' }));
    const tried = withBoardgenKnobs(sized, { nugget_spacing: 2 });
    expect(tried.game).toMatchObject({ board_width: 9, lower_columns: 'odd' });
    expect(read(tried.game, 'board_height')).toEqual(ENGINEERING_CONFIG.board_page.heights_to_try);
    expect(tried.game.starting_money).toBe(GAME_CONFIG.starting_money);
    expect(tried.engineering.boardgen).toEqual({ ...ENGINEERING_CONFIG.boardgen, nugget_spacing: 2 });
    expect(JSON.stringify(DEFAULT_CONFIG)).toBe(before);
    expect(() => read(DEFAULT_CONFIG.game, 'board_height')).toThrow();
  });
});
