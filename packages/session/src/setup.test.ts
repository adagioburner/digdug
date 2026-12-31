import { DEFAULT_CONFIG, PICTURES } from '@digdug/config';
import { createRng } from '@digdug/core';
import { type GameMessage, isFree, isPerson, type NewGame, type SetupState, type User } from '@digdug/protocol';
import { describe, expect, it } from 'vitest';

import { Refusal } from './refusal.ts';
import { applyMessage, DAY_MS, upToDate } from './setup.ts';
import { after, ANN, around, BEA, CAL, joining, NOON, setupOf, updated } from './testing.ts';

/** Why the message is refused: its code and its sentence. */
function refusal(setup: SetupState, by: User, message: GameMessage, now = NOON): string {
  try {
    applyMessage(setup, by.id, message, around({ now }));
  } catch (error) {
    if (error instanceof Refusal) return `${error.code}: ${error.message}`;
    throw error;
  }
  return 'not refused';
}

const names = ({ seats }: SetupState): string[] => seats.map(({ name }) => name);
const threeSeats = setupOf({ others: [null, null] });
const computer = { name: 'Digger', picture: 'red', thinkingSeconds: 5 } as const;
const tools = (by: string[], seed = 'kodami', players = 2): GameMessage =>
  ({ type: 'setup.setTools', seed, players, tools: by }) as GameMessage;

describe('a new game (§11.2)', () => {
  it('has its creator in seat 1, and its other seats as they were set', () => {
    const setup = setupOf({ others: [null, computer] });
    expect(setup).toMatchObject({ phase: 'setup', gameMaster: ANN, seed: 'kodami', endsAt: NOON + 3 * DAY_MS, requests: [] });
    expect(setup.seats.map(({ user, computer }) => [user, computer])).toEqual([[ANN.id, false], [null, false], [null, true]]);
    expect(setup.seats[2]).toMatchObject({ name: 'Digger', picture: 'red', thinkingSeconds: 5, tools: [null, null] });
    expect(setup.seats[0]?.tools).toEqual(['sand', 'clay']);
  });

  it('gives a computer another picture if the game master has the one it had', () => {
    const { seats } = setupOf({ others: [{ ...computer, picture: 'orange' }, { ...computer, picture: 'orange' }] });
    expect(new Set(seats.map(({ picture }) => picture)).size).toBe(3);
    expect(seats[0]?.picture).toBe('orange');
  });

  it.each<[string, object]>([
    ['no name', { name: '  ' }],
    ['a name that is too long', { name: 'x'.repeat(41) }],
    ['one player', { others: [] }],
    ['seven players', { others: [null, null, null, null, null, null] }],
    ['two days', { days: 2 }],
    ['no board', { seed: '' }],
    ['no seats', { others: undefined }],
    ['a strange seat', { others: [7] }],
    ['no game master', { gameMaster: null }],
    ['a computer that thinks too long', { others: [{ ...computer, thinkingSeconds: 61 }] }],
    ['a strange picture', { gameMaster: { name: 'Ann', picture: 'plaid', tools: [null, null] } }],
    ['three tools', { gameMaster: { name: 'Ann', picture: 'red', tools: ['sand', 'sand', 'sand'] } }],
    ['a strange tool', { gameMaster: { name: 'Ann', picture: 'red', tools: ['sand', 'gold'] } }],
  ])('is refused with %s', (_, changes) => {
    expect(() => setupOf(changes as Partial<NewGame>)).toThrow(Refusal);
  });
});

describe('joining (§11.2)', () => {
  it('waits for the game master, and then takes the first free seat', () => {
    const asked = after(threeSeats, [BEA, { type: 'setup.requestJoin', name: 'Bea', picture: 'blue' }]);
    expect(asked.requests).toEqual([{ user: BEA.id, name: 'Bea', picture: 'blue' }]);
    expect(names(asked)).toEqual(['Ann', '', '']);
    const joined = after(asked, [ANN, { type: 'setup.respondToJoin', user: BEA.id, accept: true }]);
    expect(names(joined)).toEqual(['Ann', 'Bea', '']);
    expect(joined.requests).toEqual([]);
    expect(joined.seats[1]).toMatchObject({ user: BEA.id, picture: 'blue', tools: [null, null] });
  });

  it('tells someone who is declined, who may ask again', () => {
    const ask: GameMessage = { type: 'setup.requestJoin', name: 'Bea', picture: 'blue' };
    const { setup, tell } = applyMessage(after(threeSeats, [BEA, ask]), ANN.id, { type: 'setup.respondToJoin', user: BEA.id, accept: false }, around());
    expect(tell).toEqual({ user: BEA.id, message: { type: 'setup.declined' } });
    expect(setup.requests).toEqual([]);
    expect(after(setup, [BEA, ask]).requests).toHaveLength(1);
  });

  it('can be taken back, and asking twice changes the request', () => {
    const twice = after(
      threeSeats,
      [BEA, { type: 'setup.requestJoin', name: 'Bea', picture: 'blue' }],
      [BEA, { type: 'setup.requestJoin', name: 'B', picture: 'green' }],
    );
    expect(twice.requests).toEqual([{ user: BEA.id, name: 'B', picture: 'green' }]);
    expect(after(twice, [BEA, { type: 'setup.withdraw' }]).requests).toEqual([]);
  });

  it('needs a free seat', () => {
    const full = after(setupOf(), ...joining(BEA), [CAL, { type: 'setup.requestJoin', name: 'Cal', picture: 'green' }]);
    expect(refusal(full, ANN, { type: 'setup.respondToJoin', user: CAL.id, accept: true })).toMatch(/^game_full/);
  });

  it('can be undone: a person leaves, or is taken out of their seat, and it is free again (Q65)', () => {
    const joined = after(threeSeats, ...joining(BEA));
    expect(isFree(after(joined, [BEA, { type: 'setup.leave' }]).seats[1]!)).toBe(true);
    const { setup, tell } = applyMessage(joined, ANN.id, { type: 'setup.removePlayer', user: BEA.id }, around());
    expect(isFree(setup.seats[1]!)).toBe(true);
    expect(tell).toEqual({ user: BEA.id, message: { type: 'setup.removed' } });
    expect(after(setup, ...joining(BEA)).seats[1]?.name).toBe('Bea');
    expect(refusal(joined, ANN, { type: 'setup.leave' })).toMatch(/Cancel the game/);
    expect(refusal(joined, ANN, { type: 'setup.removePlayer', user: ANN.id })).toMatch(/your own game/);
  });
});

describe('pictures (§11.2, Q43)', () => {
  it('are one each: one that a person has cannot be taken, and the refusal says who has it', () => {
    expect(refusal(threeSeats, BEA, { type: 'setup.requestJoin', name: 'Bea', picture: 'orange' })).toBe(
      'picture_taken: Ann has that excavator now. Pick another.',
    );
  });

  it('a person gets one that a computer has, and the computer takes a free one', () => {
    const joined = after(setupOf({ others: [null, computer] }), [BEA, { type: 'setup.requestJoin', name: 'Bea', picture: 'red' }], [
      ANN,
      { type: 'setup.respondToJoin', user: BEA.id, accept: true },
    ]);
    expect(joined.seats[1]?.picture).toBe('red');
    expect(joined.seats[2]?.name).toBe('Digger');
    expect(['orange', 'red']).not.toContain(joined.seats[2]?.picture);
  });

  it('of two who ask for the same one, the first accepted gets it, and the other picks again', () => {
    const both = after(
      threeSeats,
      [BEA, { type: 'setup.requestJoin', name: 'Bea', picture: 'blue' }],
      [CAL, { type: 'setup.requestJoin', name: 'Cal', picture: 'blue' }],
      [ANN, { type: 'setup.respondToJoin', user: CAL.id, accept: true }],
    );
    const accept: GameMessage = { type: 'setup.respondToJoin', user: BEA.id, accept: true };
    expect(refusal(both, ANN, accept)).toMatch(/^picture_taken: Cal has the excavator that Bea asked for/);
    const again = after(both, [BEA, { type: 'setup.updateRequest', name: 'Bea', picture: 'green' }], [ANN, accept]);
    expect(names(again)).toEqual(['Ann', 'Cal', 'Bea']);
  });
});

describe('seats', () => {
  it('are for a person or a computer, as the game master sets them', () => {
    const [, second] = threeSeats.seats;
    const one = after(threeSeats, [ANN, { type: 'setup.setSeatControl', seat: second!.id, computer: true }]);
    expect(one.seats[1]).toMatchObject({ computer: true, name: 'Computer 1', thinkingSeconds: 10 });
    expect(PICTURES).toContain(one.seats[1]?.picture);
    expect(isFree(after(one, [ANN, { type: 'setup.setSeatControl', seat: one.seats[1]!.id, computer: false }]).seats[1]!)).toBe(true);
  });

  it('of a computer can be renamed and told how long to think, by the game master alone', () => {
    const setup = setupOf({ others: [computer] });
    const { id } = setup.seats[1]!;
    const changed = after(
      setup,
      [ANN, { type: 'setup.updateSeat', seat: id, name: 'Mole', picture: 'grey' }],
      [ANN, { type: 'setup.setThinkingTime', seat: id, seconds: 60 }],
    );
    expect(changed.seats[1]).toMatchObject({ name: 'Mole', picture: 'grey', thinkingSeconds: 60 });
    expect(refusal(setup, BEA, { type: 'setup.updateSeat', seat: id, name: 'Mole', picture: 'grey' })).toMatch(/^not_game_master/);
    expect(refusal(setup, ANN, { type: 'setup.setThinkingTime', seat: id, seconds: 0 })).toMatch(/1 to 60/);
  });

  it('of a person are theirs alone', () => {
    const joined = after(setupOf(), ...joining(BEA));
    const seat = joined.seats[1]!.id;
    expect(after(joined, [BEA, { type: 'setup.updateSeat', seat, name: 'B', picture: 'pink' }]).seats[1]).toMatchObject({ name: 'B', picture: 'pink' });
    expect(refusal(joined, ANN, { type: 'setup.updateSeat', seat, name: 'B', picture: 'pink' })).toMatch(/^not_your_seat/);
    expect(refusal(joined, ANN, { type: 'setup.setSeatControl', seat, computer: true })).toMatch(/^seat_changed/);
  });

  it('are never fewer than the people in them, and nobody loses theirs', () => {
    const joined = after(setupOf({ others: [computer, null, null] }), ...joining(BEA));
    expect(names(joined)).toEqual(['Ann', 'Digger', 'Bea', '']);
    expect(names(after(joined, [ANN, { type: 'setup.setPlayerCount', count: 2 }]))).toEqual(['Ann', 'Bea']);
    expect(names(after(joined, [ANN, { type: 'setup.setPlayerCount', count: 6 }]))).toHaveLength(6);
    const three = after(joined, ...joining(CAL));
    expect(refusal(three, ANN, { type: 'setup.setPlayerCount', count: 2 })).toMatch(/3 people have a seat/);
  });
});

describe('tools (Q35, Q53)', () => {
  const joined = after(setupOf(), ...joining(BEA));

  it('are chosen by each person for their own seat', () => {
    expect(after(joined, [BEA, tools(['ice', 'ice'])]).seats.map((seat) => seat.tools)).toEqual([['sand', 'clay'], ['ice', 'ice']]);
    expect(refusal(joined, CAL, tools(['ice', 'ice']))).toMatch(/^not_your_seat/);
  });

  it('are chosen again when the board changes, by its seed or by the number of players (Q66)', () => {
    const none = [[null, null], [null, null]];
    const chosen = after(joined, [BEA, tools(['ice', 'ice'])]);
    expect(after(chosen, [ANN, { type: 'setup.setSeed', seed: 'moluba' }]).seats.map((seat) => seat.tools)).toEqual(none);
    expect(after(chosen, [ANN, { type: 'setup.setPlayerCount', count: 3 }]).seats.map((seat) => seat.tools)).toEqual([...none, [null, null]]);
    expect(after(chosen, [ANN, { type: 'setup.setSeed', seed: 'kodami' }])).toEqual(chosen);
  });

  it('hold up the start until everyone has them', () => {
    expect(refusal(joined, ANN, { type: 'setup.start' })).toBe('invalid: Still to choose tools: Bea.');
    expect(after(joined, [BEA, tools(['ice', 'slate'])], [ANN, { type: 'setup.start' }]).phase).toBe('starting');
  });
});

describe('the game itself', () => {
  it('can be renamed, and lasts as long as was chosen from its creation (§11.4)', () => {
    const changed = after(threeSeats, [ANN, { type: 'setup.rename', name: ' Digging ' }], [ANN, { type: 'setup.setLifetime', days: 14 }]);
    expect(changed).toMatchObject({ name: 'Digging', days: 14, endsAt: NOON + 14 * DAY_MS });
    expect(refusal(threeSeats, ANN, { type: 'setup.setLifetime', days: 1 }, NOON + 2 * DAY_MS)).toMatch(/older/);
  });

  it('can be cancelled, and then nothing more can be done to it', () => {
    const cancelled = after(threeSeats, [ANN, { type: 'setup.cancel' }]);
    expect(cancelled).toMatchObject({ phase: 'cancelled', closedAt: NOON });
    expect(refusal(cancelled, BEA, { type: 'setup.requestJoin', name: 'Bea', picture: 'blue' })).toMatch(/cancelled/);
  });

  it.each<GameMessage>([
    { type: 'setup.setPlayerCount', count: 3 },
    { type: 'setup.respondToJoin', user: BEA.id, accept: true },
    { type: 'setup.removePlayer', user: ANN.id },
    { type: 'setup.setSeed', seed: 'x' },
    { type: 'setup.rename', name: 'x' },
    { type: 'setup.setLifetime', days: 1 },
    { type: 'setup.setShuffleSeats', on: true },
    { type: 'setup.cancel' },
    { type: 'setup.start' },
  ])('is the game master’s: $type', (message) => {
    expect(refusal(threeSeats, BEA, message)).toMatch(/^not_game_master/);
  });

  it('chooses its tools again after the site was updated, since its board may be another', () => {
    const setup = upToDate(after(threeSeats, [ANN, { type: 'setup.start' }]), updated());
    expect(setup.phase).toBe('setup');
    expect(setup.stamp).not.toBe(threeSeats.stamp);
    expect(setup.seats.every((seat) => seat.tools.every((tool) => tool === null))).toBe(true);
    expect(upToDate(threeSeats, DEFAULT_CONFIG)).toBe(threeSeats);
  });
});

describe('two people at once: the first counts and the other is told (§11.2)', () => {
  const asked = after(threeSeats, [BEA, { type: 'setup.requestJoin', name: 'Bea', picture: 'blue' }]);
  const accept: GameMessage = { type: 'setup.respondToJoin', user: BEA.id, accept: true };
  const decline: GameMessage = { type: 'setup.respondToJoin', user: BEA.id, accept: false };
  const edit: GameMessage = { type: 'setup.updateRequest', name: 'B', picture: 'green' };

  it('a request is changed as it is answered', () => {
    expect(refusal(after(asked, [ANN, accept]), BEA, edit)).toMatch(/^request_answered: You have a seat/);
    expect(refusal(after(asked, [ANN, decline]), BEA, edit)).toMatch(/^request_answered: The game master has already/);
    expect(after(asked, [BEA, edit], [ANN, accept]).seats[1]).toMatchObject({ name: 'B', picture: 'green' });
  });

  it('a request is withdrawn as it is accepted', () => {
    expect(refusal(after(asked, [ANN, accept]), BEA, { type: 'setup.withdraw' })).toMatch(/^request_answered/);
    expect(refusal(after(asked, [BEA, { type: 'setup.withdraw' }]), ANN, accept)).toMatch(/^request_answered/);
  });

  it('two take one picture', () => {
    const joined = after(threeSeats, ...joining(BEA), ...joining(CAL));
    const take = (user: User): readonly [User, GameMessage] => [
      user,
      { type: 'setup.updateSeat', seat: `person:${user.id}`, name: user.username, picture: 'pink' },
    ];
    expect(refusal(after(joined, take(BEA)), ...take(CAL))).toMatch(/^picture_taken: Bea/);
    expect(refusal(after(joined, take(CAL)), ...take(BEA))).toMatch(/^picture_taken: Cal/);
  });

  it('a seat becomes a computer’s as someone is accepted into it', () => {
    const two = after(setupOf(), [BEA, { type: 'setup.requestJoin', name: 'Bea', picture: 'blue' }]);
    const toComputer: GameMessage = { type: 'setup.setSeatControl', seat: two.seats[1]!.id, computer: true };
    expect(refusal(after(two, [ANN, accept]), ANN, toComputer)).toMatch(/^seat_changed/);
    expect(refusal(after(two, [ANN, toComputer]), ANN, accept)).toMatch(/^game_full/);
  });

  it('tools are chosen as the board changes', () => {
    const joined = after(setupOf(), ...joining(BEA));
    expect(refusal(after(joined, [ANN, { type: 'setup.setSeed', seed: 'moluba' }]), BEA, tools(['ice', 'ice']))).toMatch(/^board_changed/);
    expect(refusal(after(joined, [ANN, { type: 'setup.setPlayerCount', count: 3 }]), BEA, tools(['ice', 'ice']))).toMatch(/^board_changed/);
  });

  it('a person leaves as they are taken out', () => {
    const left = after(setupOf(), ...joining(BEA), [BEA, { type: 'setup.leave' }]);
    expect(refusal(left, ANN, { type: 'setup.removePlayer', user: BEA.id })).toMatch(/^seat_changed/);
  });

  it('tools are changed as the game starts', () => {
    const started = after(setupOf(), [ANN, { type: 'setup.start' }]);
    expect(refusal(started, ANN, tools(['ice', 'ice']))).toBe('invalid: The game is starting.');
  });
});

describe('whatever is sent, in whatever order', () => {
  const people = [ANN, BEA, CAL, { id: 'u-dan', username: 'Dan' }];

  it('leaves a setup that holds together, and a refusal that changes nothing', () => {
    const rng = createRng('any order');
    let applied = 0;
    for (let game = 0; game < 60; game++) {
      let setup = setupOf({ others: rng.pick([[null], [null, computer], [computer, null, null]]) });
      for (let step = 0; step < 60; step++) {
        const by = rng.pick(people);
        const other = rng.pick(people);
        const picture = rng.pick(PICTURES);
        const seat = rng.pick(setup.seats).id;
        const rocks = [rng.pick([null, 'sand', 'ice'] as const), rng.pick([null, 'slate'] as const)];
        const message = rng.pick<GameMessage>([
          { type: 'setup.requestJoin', name: by.username, picture },
          { type: 'setup.updateRequest', name: by.username, picture },
          { type: 'setup.withdraw' },
          { type: 'setup.leave' },
          { type: 'setup.setTools', seed: setup.seed, players: setup.seats.length, tools: rocks },
          { type: 'setup.updateSeat', seat, name: by.username, picture },
          { type: 'setup.setPlayerCount', count: rng.nextIntInclusive(1, 7) },
          { type: 'setup.setSeatControl', seat, computer: rng.nextInt(2) === 0 },
          { type: 'setup.respondToJoin', user: other.id, accept: rng.nextInt(4) > 0 },
          { type: 'setup.removePlayer', user: other.id },
          { type: 'setup.setSeed', seed: rng.pick(['kodami', 'moluba']) },
        ]);
        const before = JSON.stringify(setup);
        const was = setup;
        try {
          setup = applyMessage(setup, rng.nextInt(2) === 0 ? ANN.id : by.id, message, around()).setup;
          applied++;
        } catch (error) {
          if (!(error instanceof Refusal)) throw error;
        }
        expect(JSON.stringify(was)).toBe(before);

        const pictures = setup.seats.flatMap((each) => each.picture ?? []);
        const seated = setup.seats.flatMap(({ user }) => user ?? []);
        const asking = setup.requests.map(({ user }) => user);
        expect(new Set(pictures).size).toBe(pictures.length);
        expect(new Set([...seated, ...asking]).size).toBe(seated.length + asking.length);
        expect(new Set(setup.seats.map(({ id }) => id)).size).toBe(setup.seats.length);
        expect(seated).toContain(ANN.id);
        expect(setup.seats.length).toBeGreaterThanOrEqual(2);
        expect(setup.seats.length).toBeLessThanOrEqual(6);
        for (const each of setup.seats) expect(isFree(each)).toBe(each.picture === null && !isPerson(each));
      }
    }
    expect(applied).toBeGreaterThan(1000);
  });
});
