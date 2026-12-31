import { type Config, DEFAULT_CONFIG } from '@digdug/config';
import { createRng } from '@digdug/core';
import type { GameMessage, NewGame, ServerMessage, SetupState, User, UserId } from '@digdug/protocol';

import type { GameListing, SessionPorts, StoredGame } from './ports.ts';
import { applyMessage, type Around, createSetup } from './setup.ts';

/** For tests. The people of a game, and a session's ports in memory. */

export const ANN: User = { id: 'u-ann', username: 'Ann' };
export const BEA: User = { id: 'u-bea', username: 'Bea' };
export const CAL: User = { id: 'u-cal', username: 'Cal' };

export const NOON = 1_800_000_000_000;

export function around(changes: Partial<Around> = {}): Around {
  return { config: DEFAULT_CONFIG, now: NOON, chance: createRng('chance'), ...changes };
}

/** Ann's new game: 2 seats, hers with its tools chosen, and one for a person. */
export function newGame(changes: Partial<NewGame> = {}): NewGame {
  return {
    name: 'Ann’s game',
    seed: 'kodami',
    days: 3,
    shuffleSeats: false,
    gameMaster: { name: 'Ann', picture: 'orange', tools: ['sand', 'clay'] },
    others: [null],
    ...changes,
  };
}

export function setupOf(changes: Partial<NewGame> = {}): SetupState {
  return createSetup('g1', ANN, newGame(changes), around());
}

/** The setup after each message in turn, none of them refused. */
export function after(setup: SetupState, ...sent: readonly (readonly [User, GameMessage])[]): SetupState {
  return sent.reduce((state, [by, message]) => applyMessage(state, by.id, message, around()).setup, setup);
}

/** Bea or Cal asks to join, and is accepted. */
export function joining(user: User, picture: 'blue' | 'green' = user === BEA ? 'blue' : 'green'): readonly (readonly [User, GameMessage])[] {
  return [
    [user, { type: 'setup.requestJoin', name: user.username, picture }],
    [ANN, { type: 'setup.respondToJoin', user: user.id, accept: true }],
  ];
}

export interface MemoryPorts extends SessionPorts {
  /** Milliseconds since 1970, moved by hand. */
  time: number;
  stored: StoredGame | 'removed' | null;
  /** Null for everyone. Emptied by the test. */
  readonly sent: { readonly to: UserId | null; readonly message: ServerMessage }[];
  listing: GameListing | null;
}

export function memoryPorts(): MemoryPorts {
  const ports: MemoryPorts = {
    time: NOON,
    stored: null,
    sent: [],
    listing: null,
    store: {
      // As a real one would: what comes back is a copy.
      load: async () => JSON.parse(JSON.stringify(ports.stored)) as MemoryPorts['stored'],
      save: async (stored) => void (ports.stored = stored),
      remove: async () => void (ports.stored = 'removed'),
    },
    broadcaster: {
      toEveryone: (message) => void ports.sent.push({ to: null, message }),
      toUser: (to, message) => void ports.sent.push({ to, message }),
    },
    directory: { report: async (_, listing) => void (ports.listing = listing) },
    now: () => ports.time,
    chance: createRng('chance'),
  };
  return ports;
}

/** The numbers of a site that was updated since. */
export function updated(config: Config = DEFAULT_CONFIG): Config {
  const { engineering } = config;
  const boardgen = { ...engineering.boardgen, version: engineering.boardgen.version + 1 };
  return { ...config, engineering: { ...engineering, boardgen } };
}
