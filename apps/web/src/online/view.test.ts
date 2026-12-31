import { DEFAULT_CONFIG } from '@digdug/config';
import { describe, expect, it } from 'vitest';

import { limitsOf, newLocalSetup, withComputer, withCount, withName, withThinking, withTool } from '../setup/local.ts';
import type { SeatView } from '../setup/view.ts';
import { ANN, BEN, CAT, CHOSEN, computer, FREE, seatFor, setupOf } from './testing.ts';
import { firstAsking, freshGame, localFrom, newGameFrom, onlineView, whyNotYet } from './view.ts';
import { aboutGame, standing, timeLeft } from './words.ts';

const LIMITS = limitsOf(DEFAULT_CONFIG);
const SETUP = setupOf([seatFor(ANN, 0), seatFor(BEN, 1), computer(1, 2), FREE]);
const HOUR = 3_600_000;

const viewFor = (user = ANN) => onlineView(SETUP, user.id, firstAsking(SETUP, user));
const allowed = ({ may }: SeatView): string => Object.entries(may).flatMap(([what, yes]) => (yes ? [what] : [])).join(' ');

describe('a stored game on the setup screen', () => {
  it('lets the game master change the game, their seat and the computers, and nobody else’s seat', () => {
    const view = viewFor();
    expect(view).toMatchObject({ mayChangeGame: true, request: null, fewestPlayers: 2 });
    expect(view.seats.map(allowed)).toEqual(['person tools', 'remove', 'control person thinking', 'control']);
  });

  it('lets someone in it change their own seat alone', () => {
    const view = viewFor(BEN);
    expect(view).toMatchObject({ mayChangeGame: false, request: null });
    expect(view.seats.map(allowed)).toEqual(['', 'person tools', '', '']);
  });

  it('lets anyone else ask, with a name and an excavator', () => {
    const view = viewFor(CAT);
    expect(view.seats.map(allowed)).toEqual(['', '', '', '']);
    // A computer makes way for a person, so its excavator can be asked for (Q43).
    expect(view.request).toMatchObject({ typed: 'Cat', picture: 'green' });
    expect([...(view.request?.taken.values() ?? [])]).toEqual(['Ann', 'Ben']);
    expect([...(viewFor().seats[2]?.taken.values() ?? [])]).toEqual(['Ann', 'Ben']);
  });

  it('says why a request has to wait', () => {
    expect(whyNotYet(SETUP, { user: 'c', name: 'Cat', picture: 'red' })).toBeNull();
    expect(whyNotYet(SETUP, { user: 'c', name: 'Cat', picture: 'blue' })).toContain('Ben has that excavator');
    expect(whyNotYet(setupOf(SETUP.seats.slice(0, 3)), { user: 'c', name: 'Cat', picture: 'red' })).toContain('No seat is free');
  });

  it('says what it waits for, to each', () => {
    const [ann, ben] = [seatFor(ANN, 0, CHOSEN), seatFor(BEN, 1, CHOSEN)];
    expect(standing(SETUP, 'a')).toBe('Choose your tools.');
    expect(standing(setupOf([ann, seatFor(BEN, 1)]), 'a')).toBe('Still to choose tools: Ben.');
    expect(standing(setupOf([ann, ben, FREE]), 'a')).toBe('Everyone is ready. A computer takes the free seat.');
    expect(standing(setupOf([ann, ben]), 'b')).toBe('Everyone is ready. Waiting for Ann to start.');
    expect(standing(setupOf([ann, ben]), 'c')).toContain('No seat is free now');
  });
});

describe('"Play online" (GDD §11.2)', () => {
  let device = withCount(newLocalSetup(LIMITS, 'digdug'), 3, LIMITS);
  device = withThinking(withComputer(withTool(device, 1, 0, 'clay'), 2, true), 2, '7');
  device = withName(device, 3, 'Somebody');

  it('turned on keeps seat 1 for its creator and the computers, and frees the rest', () => {
    const game = newGameFrom(device, ANN);
    expect(game).toMatchObject({ name: 'Ann’s game', seed: 'digdug', days: 3, gameMaster: { name: 'Ann', tools: ['clay', null] } });
    expect(game.others).toEqual([{ name: 'Player 2', picture: 'blue', thinkingSeconds: 7 }, null]);
    expect(newGameFrom(withName(device, 1, 'Annie'), ANN).gameMaster.name).toBe('Annie');
  });

  it('turned off brings those back, and the others as seats with nobody in them', () => {
    const back = localFrom(setupOf([seatFor(ANN, 3, CHOSEN), seatFor(BEN, 0, CHOSEN), computer(1, 1)]));
    expect(back.seats.map(({ name, computer: plays, tools }) => [name, plays, tools])).toEqual([
      ['Ann', false, CHOSEN],
      ['', false, [null, null]],
      ['Computer 1', true, [null, null]],
    ]);
    expect(new Set(back.seats.map(({ picture }) => picture)).size).toBe(3);
  });

  it('starts New game with the fewest seats', () => {
    expect(freshGame('kodami', ANN)).toMatchObject({ seed: 'kodami', others: [null] });
  });
});

describe('the game list', () => {
  it('says how long is left', () => {
    expect(timeLeft(53 * HOUR, 0)).toBe('2 days and 5 hours left');
    expect(timeLeft(24 * HOUR, 0)).toBe('1 day left');
    expect(timeLeft(5.5 * HOUR, 0)).toBe('5 hours left');
    expect(timeLeft(HOUR / 2, 0)).toBe('30 minutes left');
    expect(timeLeft(0, 5)).toBe('1 minute left');
  });

  it('says whose a game is and how full', () => {
    const game = { id: 'g', name: 'G', gameMaster: 'Ann', started: false, seatsTaken: 1, seatsForPeople: 3, endsAt: HOUR, mine: false, asked: true };
    expect(aboutGame(game, 'Ben', 0)).toBe('Game master: Ann · you have asked to join · 1 of 3 seats filled · 1 hour left');
    expect(aboutGame({ ...game, mine: true, asked: false, started: true }, 'Ann', 0)).toBe('You are the game master · started · 1 hour left');
  });
});
