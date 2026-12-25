import { DEFAULT_CONFIG, read } from '@digdug/config';
import { describe, expect, it } from 'vitest';

import { addressOf, anotherSeed, configOf, OFFERED, type Settings, settingsFrom, START } from './settings.ts';

const OTHER: Settings = { seed: 'Ко мне & co', width: 9, depth: 48, lower: 'odd', shape: 0.7, nuggets: 2.5, layers: 0.16 };

describe('the settings in the address', () => {
  it('come back as they were sent, whatever the seed is made of', () => {
    expect(settingsFrom(addressOf(OTHER))).toEqual(OTHER);
    expect(settingsFrom(addressOf(START))).toEqual(START);
  });

  it('start as they should when the address says nothing', () => {
    expect(settingsFrom('')).toEqual(START);
    expect(START).toMatchObject({ width: 10, shape: 1 });
  });

  it.each(['width=7', 'width=', 'width=ten', 'depth=1000', 'shape=2', 'nuggets=0', 'layers=9', 'lower=both'])(
    'start as they should when it asks for what is not offered: %s',
    (search) => {
      expect(settingsFrom(`?${search}`)).toEqual(START);
    },
  );

  it('offers what each starts at', () => {
    for (const name of Object.keys(OFFERED) as (keyof typeof OFFERED)[]) expect(OFFERED[name]).toContain(START[name]);
  });
});

describe('configOf', () => {
  it('tries the settings in place of what is not decided', () => {
    const { game, engineering } = configOf(OTHER);
    expect([read(game, 'board_width'), read(game, 'board_height'), read(game, 'lower_columns')]).toEqual([9, 48, 'odd']);
    expect(engineering.boardgen).toMatchObject({ nugget_spacing: 2.5, layer_spread: 0.16 });
  });

  it('starts from the generator as the config has it', () => {
    expect(configOf(START).engineering).toEqual(DEFAULT_CONFIG.engineering);
  });

  it('leaves out which columns are lower where it only mirrors the board', () => {
    expect(configOf({ ...OTHER, width: 10 })).toEqual(configOf({ ...OTHER, width: 10, lower: 'even' }));
  });
});

describe('anotherSeed', () => {
  it('gives a word that can be read out', () => {
    expect(anotherSeed(() => 0)).toBe('bababa');
    expect(anotherSeed(() => 0.9999)).toBe('papapa');
    expect(anotherSeed()).toMatch(/^([bdgklmnp][aiou]){3}$/);
  });
});
