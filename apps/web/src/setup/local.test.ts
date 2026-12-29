import { DEFAULT_CONFIG } from '@digdug/config';
import { describe, expect, it } from 'vitest';

import { PICTURES } from '../art/excavators.tsx';
import { FORBIDDEN, memoryStore } from '../game/testing.ts';
import {
  keepSeats,
  limitsOf,
  type LocalSetup,
  nameInSetup,
  newLocalSetup,
  readSeats,
  startingOrder,
  stillChoosing,
  withCount,
  withName,
  withPicture,
  withTool,
} from './local.ts';

const LIMITS = limitsOf(DEFAULT_CONFIG);
const setupFor = (count: number): LocalSetup => withCount(newLocalSetup(LIMITS, 'digdug'), count, LIMITS);
const pictures = ({ seats }: LocalSetup) => seats.map(({ picture }) => picture);

describe('a new setup', () => {
  it('has the fewest seats, each with a picture of its own and no tool chosen', () => {
    const setup = setupFor(2);
    expect(setup.seats).toEqual([
      { id: 1, name: '', picture: PICTURES[0], tools: [null, null] },
      { id: 2, name: '', picture: PICTURES[1], tools: [null, null] },
    ]);
    expect(setup.shuffleSeats).toBe(false);
  });
});

describe('withCount', () => {
  it('takes 2 to 6 players (Q13)', () => {
    expect([0, 1, 2, 3, 6, 7, 99].map((count) => setupFor(count).seats.length)).toEqual([2, 2, 2, 3, 6, 6, 6]);
  });

  it('keeps the seats there are, and never gives two the same picture or id', () => {
    let setup = withTool(withName(setupFor(3), 2, 'Ben'), 2, 0, 'ice');
    setup = withPicture(setup, 1, 'grey');
    setup = withCount(withCount(setup, 2, LIMITS), 6, LIMITS);
    expect(setup.seats[1]).toMatchObject({ id: 2, name: 'Ben', tools: ['ice', null] });
    expect(new Set(pictures(setup)).size).toBe(6);
    expect(setup.seats.map(({ id }) => id)).toEqual([1, 2, 4, 5, 6, 7]);
  });
});

describe('withPicture', () => {
  it('changes a picture to a free one, and leaves one that another seat holds (Q30)', () => {
    const setup = setupFor(3);
    expect(pictures(withPicture(setup, 1, 'grey'))).toEqual(['grey', PICTURES[1], PICTURES[2]]);
    expect(withPicture(setup, 1, PICTURES[1])).toBe(setup);
  });

  it('has as many pictures as the GDD says (Q43)', () => {
    expect(PICTURES).toHaveLength(DEFAULT_CONFIG.play.excavator_pictures);
  });

  it('always has a free picture to change to, with every seat taken (Q43)', () => {
    expect(PICTURES.length).toBeGreaterThan(LIMITS.players.max);
  });
});

describe('the names', () => {
  it('are "Player 1" and so on until they are typed, blanks included', () => {
    const setup = withName(withName(setupFor(3), 1, ' Ann '), 3, '  ');
    expect(setup.seats.map(({ id }) => nameInSetup(setup, id))).toEqual(['Ann', 'Player 2', 'Player 3']);
  });
});

describe('startingOrder', () => {
  it('is the order the seats are set up in (GDD §11.1)', () => {
    const setup = setupFor(4);
    expect(startingOrder(setup, () => 0)).toEqual(setup.seats);
  });

  it('is drawn with "Shuffle seats" on: every order can come up, about as often as any other', () => {
    const setup = { ...setupFor(3), shuffleSeats: true };
    // Every way the draws can fall, once each: 3 x 2 of them for 3 seats.
    const orders = [0, 1, 2].flatMap((a) =>
      [0, 1].map((b) => {
        const draws = [a, b];
        return startingOrder(setup, () => draws.shift() ?? 0).map(({ id }) => id).join('');
      }),
    );
    expect(orders.sort()).toEqual(['123', '132', '213', '231', '312', '321']);
  });
});

describe('the seats of the last game', () => {
  it('come back with their names, pictures and the switch, and with no tool chosen', () => {
    const store = memoryStore();
    let setup = withPicture(withName({ ...setupFor(4), shuffleSeats: true }, 2, 'Ben'), 2, 'grey');
    setup = withTool(setup, 2, 1, 'slate');
    keepSeats(store, setup);
    const next = newLocalSetup(LIMITS, 'other', readSeats(store));
    expect(next).toMatchObject({ seed: 'other', shuffleSeats: true });
    expect(next.seats).toEqual(setup.seats.map((seat) => ({ ...seat, tools: [null, null] })));
    expect(stillChoosing(next)).toHaveLength(4);
  });

  it('are a new setup where there are none, or the browser forbids it', () => {
    for (const store of [memoryStore(), FORBIDDEN]) {
      keepSeats(FORBIDDEN, setupFor(2));
      expect(newLocalSetup(LIMITS, 'digdug', readSeats(store))).toEqual(setupFor(2));
    }
  });
});
