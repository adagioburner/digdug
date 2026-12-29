import { generateBoard } from '@digdug/boardgen';
import { DEFAULT_CONFIG, ROCK_TYPES } from '@digdug/config';
import { rulesOf } from '@digdug/core';
import { describe, expect, it } from 'vitest';

import { hotseatGame, type HotseatStart } from '../game/hotseat.ts';
import { finished } from './choosing.ts';
import { limitsOf, type LocalSetup, newLocalSetup, withComputer, withCount, withName, withThinking, withTool } from './local.ts';
import { startOf } from './start.ts';

const LIMITS = limitsOf(DEFAULT_CONFIG);

/** A setup with every tool chosen: each seat's two are the next two rocks down the board. */
function ready(count: number): LocalSetup {
  let setup = withCount(newLocalSetup(LIMITS, 'kodami'), count, LIMITS);
  for (const [i, { id }] of setup.seats.entries()) {
    setup = withName(setup, id, `Seat ${id}`);
    for (const place of [0, 1]) setup = withTool(setup, id, place, ROCK_TYPES[(i + place) % 7] ?? 'sand');
  }
  return setup;
}

describe('startOf', () => {
  it('starts on the board of the seed, as deep as the number of players makes it', () => {
    for (const count of [2, 6]) {
      const start = startOf(ready(count), DEFAULT_CONFIG, () => 0);
      expect(start.board).toEqual(generateBoard('kodami', count, DEFAULT_CONFIG));
      expect(start.rules).toEqual(rulesOf(DEFAULT_CONFIG.game));
      expect(start.seed).toBe('kodami');
    }
  });

  it('moves each player with their picture and their tools when the seats are shuffled', () => {
    const setup = { ...ready(3), shuffleSeats: true };
    const start = startOf(setup, DEFAULT_CONFIG, () => 0);
    // Drawing 0 each time brings the last seat of those left to the front.
    expect(start.seats.map(({ name }) => name)).toEqual(['Seat 2', 'Seat 3', 'Seat 1']);
    for (const [seat, { name, picture }] of start.seats.entries()) {
      const set = setup.seats.find((each) => each.name === name);
      expect(set).toMatchObject({ picture, tools: start.tools[seat] });
    }
    expect(hotseatGame(finished(start) as HotseatStart).view().state.players.map(({ tools }) => tools.map(({ rock }) => rock))).toEqual(start.tools);
  });

  it('draws the market afresh, whatever the board (Q59)', () => {
    const seeds = Array.from({ length: 5 }, () => startOf(ready(2), DEFAULT_CONFIG, (count) => Math.floor(Math.random() * count)).marketSeed);
    expect(new Set(seeds).size).toBe(5);
  });

  it('waits until every seat has its tools (Q53)', () => {
    const setup = ready(3);
    const missing = { ...setup, seats: setup.seats.map((seat, i) => (i === 2 ? { ...seat, tools: ['sand' as const, null] } : seat)) };
    expect(() => startOf(missing, DEFAULT_CONFIG, () => 0)).toThrow('everyone chooses their tools');
  });

  it('gives a computer its thinking time and no tools, whatever was chosen for the seat before', () => {
    const setup = withThinking(withComputer(ready(3), 2, true), 2, '4');
    const { seats, tools } = startOf(setup, DEFAULT_CONFIG, () => 0);
    expect(seats.map(({ thinkingSeconds }) => thinkingSeconds)).toEqual([undefined, 4, undefined]);
    expect(tools).toEqual([setup.seats[0]?.tools, null, setup.seats[2]?.tools]);
    expect(() => startOf(withThinking(setup, 2, '61'), DEFAULT_CONFIG, () => 0)).toThrow('thinking time');
  });
});
