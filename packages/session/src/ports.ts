import type { Rng } from '@digdug/core';
import type { GameId, ServerMessage, SetupState, StartedGame, User, UserId } from '@digdug/protocol';

/** All that is stored of one game. */
export interface StoredGame {
  readonly setup: SetupState;
  /** Null until it has started. */
  readonly game: StartedGame | null;
}

/** Where one game is kept. */
export interface GameStore {
  /** The game, `'removed'` once it was deleted, or null if there never was one. */
  load(): Promise<StoredGame | 'removed' | null>;
  /** Stores the setup and the game together, or neither. */
  save(stored: StoredGame): Promise<void>;
  /** Deletes everything but the fact that there was a game (GDD §11.4). */
  remove(): Promise<void>;
}

/** The pages that have this game open. */
export interface Broadcaster {
  toEveryone(message: ServerMessage): void;
  /** To every page of one user. */
  toUser(user: UserId, message: ServerMessage): void;
}

/** What the game list knows of a game. Each game reports its own. */
export interface GameListing {
  readonly id: GameId;
  readonly name: string;
  readonly gameMaster: User;
  readonly started: boolean;
  readonly seatsTaken: number;
  readonly seatsForPeople: number;
  readonly createdAt: number;
  readonly endsAt: number;
  /** Who holds a seat. */
  readonly members: readonly UserId[];
  /** Who has asked to join. */
  readonly asking: readonly UserId[];
}

export interface GameDirectory {
  /** The game's row as it is now, or null to take it off the list. */
  report(id: GameId, listing: GameListing | null): Promise<void>;
}

/**
 * All that a game reaches the world through. An adapter for each is what another
 * host would need (GDD §11.8); nothing in this package names the one there is.
 */
export interface SessionPorts {
  readonly store: GameStore;
  readonly broadcaster: Broadcaster;
  readonly directory: GameDirectory;
  /** Milliseconds since 1970. */
  readonly now: () => number;
  /** Draws nobody can foresee: the seats, and the market's tools (GDD §11.1, §11.4). */
  readonly chance: Rng;
}
