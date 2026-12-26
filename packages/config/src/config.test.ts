import { describe, expect, it } from 'vitest';

import { DEFAULT_CONFIG, GAME_CONFIG, GDD_ROWS, PLAY_CONFIG, ROCK_TYPES } from './index.ts';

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
