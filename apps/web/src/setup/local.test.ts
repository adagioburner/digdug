import { DEFAULT_CONFIG } from '@digdug/config';
import { describe, expect, it } from 'vitest';

import { PICTURES } from '../art/excavators.tsx';
import { FORBIDDEN, memoryStore } from '../game/testing.ts';
import {
  keepSeats,
  limitsOf,
  type LocalSeat,
  type LocalSetup,
  nameInSetup,
  newLocalSetup,
  readSeats,
  startingOrder,
  stillChoosing,
  thinkingSeconds,
  withComputer,
  withCount,
  withName,
  withoutThinkingTime,
  withPicture,
  withThinking,
  withTool,
} from './local.ts';

const LIMITS = limitsOf(DEFAULT_CONFIG);
const setupFor = (count: number): LocalSetup => withCount(newLocalSetup(LIMITS, 'digdug'), count, LIMITS);
const pictures = ({ seats }: LocalSetup) => seats.map(({ picture }) => picture);

describe('a new setup', () => {
  it('has the fewest seats, each a person with a picture of their own and no tool chosen', () => {
    const setup = setupFor(2);
    const person = { name: '', tools: [null, null], computer: false, thinking: '10' };
    expect(setup.seats).toEqual([
      { ...person, id: 1, picture: PICTURES[0] },
      { ...person, id: 2, picture: PICTURES[1] },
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

describe('a computer seat (GDD §11.7)', () => {
  const setup = withTool(withPicture(withName(setupFor(3), 2, 'Ben'), 2, 'grey'), 2, 0, 'ice');

  it('is the same seat when it is switched to a computer and back, its thinking time included', () => {
    const computer = withThinking(withComputer(setup, 2, true), 2, '25');
    expect(computer.seats[1]).toEqual({ ...setup.seats[1], computer: true, thinking: '25' });
    const person = withComputer(computer, 2, false);
    expect(person.seats[1]).toEqual({ ...setup.seats[1], thinking: '25' });
    expect(withComputer(person, 2, true)).toEqual(computer);
  });

  it('is not waited for while people choose their tools', () => {
    expect(stillChoosing(withComputer(setup, 2, true)).map(({ id }) => id)).toEqual([1, 3]);
  });

  it('thinks for a whole number of seconds from 1 to 60, and holds the game back with anything else', () => {
    const typed = (thinking: string) => withThinking(withComputer(setup, 2, true), 2, thinking);
    const seconds = (thinking: string) => thinkingSeconds(typed(thinking).seats[1] as LocalSeat, LIMITS);
    expect(['1', '10', '60'].map(seconds)).toEqual([1, 10, 60]);
    for (const wrong of ['', '0', '61', '2.5', '-3', '1e1', ' ']) {
      expect(seconds(wrong), wrong).toBeNull();
      expect(withoutThinkingTime(typed(wrong), LIMITS).map(({ id }) => id)).toEqual([2]);
      expect(withoutThinkingTime(withComputer(typed(wrong), 2, false), LIMITS)).toEqual([]);
    }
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
  it('come back with their names, pictures, computers and the switch, and with no tool chosen', () => {
    const store = memoryStore();
    let setup = withPicture(withName({ ...setupFor(4), shuffleSeats: true }, 2, 'Ben'), 2, 'grey');
    setup = withThinking(withComputer(withTool(setup, 2, 1, 'slate'), 3, true), 3, '4');
    keepSeats(store, setup);
    const next = newLocalSetup(LIMITS, 'other', readSeats(store));
    expect(next).toMatchObject({ seed: 'other', shuffleSeats: true });
    expect(next.seats).toEqual(setup.seats.map((seat) => ({ ...seat, tools: [null, null] })));
    expect(stillChoosing(next)).toHaveLength(3);
  });

  it('are people where they were kept before there were computers', () => {
    const store = memoryStore();
    store.setItem('digdug.seats.1', JSON.stringify({ shuffleSeats: false, seats: [{ name: 'Ann', picture: 'grey' }, { name: '', picture: PICTURES[0] }] }));
    const next = newLocalSetup(LIMITS, 'digdug', readSeats(store));
    expect(next.seats.map(({ name, computer, thinking }) => ({ name, computer, thinking }))).toEqual([
      { name: 'Ann', computer: false, thinking: '10' },
      { name: '', computer: false, thinking: '10' },
    ]);
  });

  it('are a new setup where there are none, or the browser forbids it', () => {
    for (const store of [memoryStore(), FORBIDDEN]) {
      keepSeats(FORBIDDEN, setupFor(2));
      expect(newLocalSetup(LIMITS, 'digdug', readSeats(store))).toEqual(setupFor(2));
    }
  });
});
