import { type Rng, rngOver } from '@digdug/core';
import { encodeMessage, type UserId } from '@digdug/protocol';
import type { Broadcaster, GameStore, StoredGame } from '@digdug/session';

/** The part of a Durable Object's storage that is used here. */
export interface Storage {
  get<T>(key: string): Promise<T | undefined>;
  put(key: string, value: unknown): Promise<void>;
  deleteAll(): Promise<void>;
}

/** An object holds one game, under one key, so that its setup and its game are stored together or not at all. */
export function storedGame(storage: Storage): GameStore {
  return {
    load: async () => (await storage.get<StoredGame | 'removed'>('stored')) ?? null,
    save: (stored) => storage.put('stored', stored),
    async remove() {
      await storage.deleteAll();
      await storage.put('stored', 'removed');
    },
  };
}

interface Socket {
  send(text: string): void;
}

/** Every socket of an object is at its one game, and is tagged with whose it is. */
export function socketBroadcaster(socketsOf: (tag?: string) => readonly Socket[]): Broadcaster {
  const send = (sockets: readonly Socket[], text: string): void => {
    for (const socket of sockets) {
      try {
        socket.send(text);
      } catch {
        // It is closing. Its page is sent everything again when it comes back.
      }
    }
  };
  return {
    toEveryone: (message) => send(socketsOf(), encodeMessage(message)),
    toUser: (user, message) => send(socketsOf(tagOf(user)), encodeMessage(message)),
  };
}

export function tagOf(user: UserId): string {
  return `user:${user}`;
}

/** Draws from the runtime's secure source. There is no seed, so nobody can work out what comes next (GDD §11.4). */
export function secureChance(): Rng {
  return rngOver(() => crypto.getRandomValues(new Uint32Array(1))[0] as number, secureChance);
}
