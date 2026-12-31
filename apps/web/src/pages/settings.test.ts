import { gridOf } from '@digdug/boardgen';
import { DEFAULT_CONFIG } from '@digdug/config';
import { describe, expect, it } from 'vitest';

import { addressOf, addressOfRoute, asksForBoardPage, configOf, OFFERED, type OnlineRoute, onlineRouteFrom, type Settings, settingsFrom, START } from './settings.ts';

const OTHER: Settings = { seed: 'Ко мне & co', players: 5, nuggets: 3.5, layers: 0.16 };

describe('the settings in the address', () => {
  it('come back as they were sent, whatever the seed is made of', () => {
    expect(settingsFrom(addressOf(OTHER))).toEqual(OTHER);
    expect(settingsFrom(addressOf(START))).toEqual(START);
  });

  it('start as they should when the address says nothing', () => {
    expect(settingsFrom('')).toEqual(START);
    expect(START.players).toBe(2);
  });

  it.each(['players=7', 'players=', 'players=two', 'nuggets=0', 'layers=9', 'width=8'])(
    'start as they should when it asks for what is not offered: %s',
    (search) => {
      expect(settingsFrom(`?${search}`)).toEqual(START);
    },
  );

  it('name the board page, since an address that does not opens the game', () => {
    expect(asksForBoardPage(addressOf(START))).toBe(true);
    for (const search of ['', '?seed=digdug', '?page=boards']) expect(asksForBoardPage(search)).toBe(false);
  });

  it('offers what each starts at', () => {
    for (const name of Object.keys(OFFERED) as (keyof typeof OFFERED)[]) expect(OFFERED[name]).toContain(START[name]);
  });
});

describe('the addresses of the online pages (Q64)', () => {
  it('come back as they were made', () => {
    for (const route of [{ at: 'games' }, { at: 'device' }, { at: 'game', id: 'abc234' }] satisfies OnlineRoute[]) {
      expect(onlineRouteFrom(addressOfRoute(route))).toEqual(route);
    }
  });

  it('are not the one the site opens at, and lead to the list where no game can be', () => {
    for (const search of ['', '?game=abc', '?page=board']) expect(onlineRouteFrom(search)).toBeNull();
    expect(onlineRouteFrom('?page=online&game=../x')).toEqual({ at: 'games' });
  });
});

describe('configOf', () => {
  it("gives every number of players a board as wide as the game's, and turns the knobs", () => {
    const config = configOf(OTHER);
    for (const players of OFFERED.players) expect(gridOf(players, config).width).toBe(DEFAULT_CONFIG.game.board_width);
    expect(config.engineering.boardgen).toMatchObject({ nugget_spacing: 3.5, layer_spread: 0.16 });
  });

  it('starts from the generator as the config has it', () => {
    expect(configOf(START).engineering).toEqual(DEFAULT_CONFIG.engineering);
  });
});
