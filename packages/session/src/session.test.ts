import { generateBoard } from '@digdug/boardgen';
import { DEFAULT_CONFIG } from '@digdug/config';
import type { GameMessage, SetupState } from '@digdug/protocol';
import { describe, expect, it } from 'vitest';

import { gameListFor, GameSession, listingOf } from './index.ts';
import { DAY_MS } from './setup.ts';
import { after, ANN, BEA, CAL, joining, memoryPorts, newGame, NOON, setupOf } from './testing.ts';

async function opened() {
  const ports = memoryPorts();
  const session = new GameSession('g1', ports);
  await session.create(ANN, newGame());
  const send = (from: { id: string }, message: GameMessage) => session.handle(from.id, message);
  const setup = (): SetupState => {
    if (ports.stored === null || ports.stored === 'removed') throw new Error('nothing is stored');
    return ports.stored.setup;
  };
  /** Who was sent what since the last look. */
  const told = () => ports.sent.splice(0).map(({ to, message }) => [to, message.type]);
  return { ports, session, send, setup, told };
}

describe('a game on the server', () => {
  it('is on the list from its creation, and leaves it when it is cancelled', async () => {
    const { ports, send } = await opened();
    expect(ports.listing).toMatchObject({ id: 'g1', seatsTaken: 1, seatsForPeople: 2, members: [ANN.id] });
    await send(ANN, { type: 'setup.cancel' });
    expect(ports.listing).toBeNull();
  });

  it('sends every change to everyone, and a refusal to the one who asked', async () => {
    const { send, told, setup } = await opened();
    await send(BEA, { type: 'setup.requestJoin', name: 'Bea', picture: 'blue' });
    expect(told()).toEqual([[null, 'setup.state']]);
    await send(BEA, { type: 'setup.start' });
    expect(told()).toEqual([[BEA.id, 'error']]);
    await send(ANN, { type: 'setup.respondToJoin', user: BEA.id, accept: false });
    expect(told()).toEqual([[null, 'setup.state'], [BEA.id, 'setup.declined']]);
    expect(setup().requests).toEqual([]);
  });

  it('starts, and a page that opens it later is sent the game if its person plays in it', async () => {
    const { session, send, told, setup } = await opened();
    await send(ANN, { type: 'setup.start' });
    // The game master's page was reloaded here: what it is sent says what is still to do.
    told();
    await session.connected(ANN.id);
    expect(told()).toEqual([[ANN.id, 'setup.state']]);
    const { stamp, seed, seats } = setup();
    await send(ANN, { type: 'gm.board', stamp, seed, board: generateBoard(seed, 2, DEFAULT_CONFIG) });
    await send(ANN, { type: 'gm.computerTools', seat: seats[1]!.id, tools: ['ice', 'slate'] });
    expect(told()).toEqual([[null, 'setup.state'], [null, 'setup.state'], [ANN.id, 'game.state']]);
    await session.connected(ANN.id);
    await session.connected(CAL.id);
    expect(told()).toEqual([[ANN.id, 'setup.state'], [ANN.id, 'game.state'], [CAL.id, 'setup.state']]);
    expect(await session.nextDeadline()).toBeNull();
  });

  it('is cancelled when its time runs out before it starts, and deleted 7 days later (§11.4)', async () => {
    const { ports, session, setup, told } = await opened();
    expect(await session.nextDeadline()).toBe(NOON + 3 * DAY_MS);
    ports.time = NOON + 3 * DAY_MS - 1;
    await session.wake();
    expect(setup().phase).toBe('setup');
    ports.time += 1;
    await session.wake();
    expect(setup()).toMatchObject({ phase: 'expired', closedAt: ports.time });
    expect(ports.listing).toBeNull();
    expect(await session.nextDeadline()).toBe(NOON + 10 * DAY_MS);
    ports.time = NOON + 10 * DAY_MS;
    await session.wake();
    expect(ports.stored).toBe('removed');
    expect(await session.nextDeadline()).toBeNull();
    told();
    await session.connected(BEA.id);
    expect(ports.sent).toEqual([{ to: BEA.id, message: { type: 'error', code: 'game_removed', message: 'This game has ended and been removed.' } }]);
  });

  it('says so where there is none', async () => {
    const ports = memoryPorts();
    await new GameSession('g1', ports).connected(ANN.id);
    expect(ports.sent[0]?.message).toMatchObject({ code: 'game_not_found' });
  });
});

describe('the game list (§11.3)', () => {
  const row = (setup: SetupState, id: string, createdAt: number) => ({ ...listingOf({ ...setup, id })!, createdAt });
  const free = setupOf();
  const full = after(free, ...joining(BEA));
  const asked = after(setupOf({ others: [null] }), [CAL, { type: 'setup.requestJoin', name: 'Cal', picture: 'green' }], ...joining(BEA));
  const started = after(free, [ANN, { type: 'setup.start' }]);
  const all = [row(free, 'free', 1), row(full, 'full', 2), row(asked, 'asked', 3), row(started, 'started', 4)];

  it('has your games first, whatever they wait for, the newest on top', () => {
    expect(gameListFor(ANN.id, all).map(({ id, mine }) => [id, mine])).toEqual([['started', true], ['asked', true], ['full', true], ['free', true]]);
    expect(gameListFor(BEA.id, all).map(({ id, mine }) => [id, mine])).toEqual([['asked', true], ['full', true], ['free', false]]);
  });

  it('has the open games: those with a free seat, and those you have asked to join', () => {
    expect(gameListFor(CAL.id, all).map(({ id, asked: waits }) => [id, waits])).toEqual([['asked', true], ['free', false]]);
  });
});
