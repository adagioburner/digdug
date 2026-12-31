import { DEFAULT_CONFIG, PICTURES, ROCK_TYPES } from '@digdug/config';
import { type SetupSeat, type SetupState, stampOf, type User } from '@digdug/protocol';

/** For the tests of the online pages: a game being set up, as the server sends it. */

export const ANN: User = { id: 'a', username: 'Ann' };
export const BEN: User = { id: 'b', username: 'Ben' };
export const CAT: User = { id: 'c', username: 'Cat' };

export const FREE: SetupSeat = { id: 'free:1', user: null, computer: false, name: '', picture: null, thinkingSeconds: 10, tools: [null, null] };

export function seatFor(user: User, picture: number, tools: SetupSeat['tools'] = [null, null]): SetupSeat {
  return { ...FREE, id: `person:${user.id}`, user: user.id, name: user.username, picture: PICTURES[picture] ?? null, tools };
}

export function computer(n: number, picture: number, tools: SetupSeat['tools'] = [null, null]): SetupSeat {
  return { ...FREE, id: `computer:${n}`, computer: true, name: `Computer ${n}`, picture: PICTURES[picture] ?? null, thinkingSeconds: 1, tools };
}

export const CHOSEN = [ROCK_TYPES[0] ?? 'sand', ROCK_TYPES[1] ?? 'clay'] as const;

export function setupOf(seats: readonly SetupSeat[], more: Partial<SetupState> = {}): SetupState {
  return {
    id: 'game',
    name: 'Ann’s game',
    gameMaster: ANN,
    createdAt: 0,
    days: 3,
    endsAt: 3 * 86_400_000,
    closedAt: null,
    phase: 'setup',
    seats,
    nextSeat: 9,
    requests: [],
    shuffleSeats: false,
    seed: 'digdug',
    stamp: stampOf(DEFAULT_CONFIG),
    board: null,
    ...more,
  };
}
