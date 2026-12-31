import { type Config, DEFAULT_CONFIG } from '@digdug/config';
import type { GameId, GameMessage, NewGame, ServerMessage, SetupState, User, UserId } from '@digdug/protocol';
import { seatOf } from '@digdug/protocol';

import { listingOf } from './listing.ts';
import type { SessionPorts, StoredGame } from './ports.ts';
import { Refusal } from './refusal.ts';
import { applyMessage, createSetup, DAY_MS, expire, upToDate } from './setup.ts';

/**
 * One online game. It takes one message at a time, in order, so that what it
 * stores never needs a lock; giving it that is the host's part. It checks who may
 * do what, stores what came of it, and tells everyone. The rules of the game are
 * in `core` and those of setting one up in `setup.ts`.
 */
export class GameSession {
  readonly #id: GameId;
  readonly #ports: SessionPorts;
  readonly #config: Config;

  constructor(id: GameId, ports: SessionPorts, config: Config = DEFAULT_CONFIG) {
    this.#id = id;
    this.#ports = ports;
    this.#config = config;
  }

  /** Makes the game. It throws a `Refusal` if what was asked for is no game. */
  async create(creator: User, asked: NewGame): Promise<void> {
    if ((await this.#ports.store.load()) !== null) throw new RangeError(`there is a game ${this.#id} already`);
    const setup = createSetup(this.#id, creator, asked, { config: this.#config, now: this.#ports.now() });
    await this.#ports.store.save({ setup, game: null });
    await this.#ports.directory.report(this.#id, listingOf(setup));
  }

  /** Someone has opened the game: they are sent where it stands. */
  async connected(user: UserId): Promise<void> {
    try {
      const { setup, game } = await this.#load();
      this.#ports.broadcaster.toUser(user, { type: 'setup.state', setup });
      if (game !== null && seatOf(setup, user) !== undefined) this.#ports.broadcaster.toUser(user, { type: 'game.state', game });
    } catch (error) {
      this.#tell(user, error);
    }
  }

  /** Does what someone at the game asked, or tells them alone why not. */
  async handle(from: UserId, message: GameMessage): Promise<void> {
    try {
      const { setup, game: before } = await this.#load();
      const around = { config: this.#config, now: this.#ports.now(), chance: this.#ports.chance };
      const outcome = applyMessage(setup, from, message, around);
      const game = outcome.game ?? before;
      await this.#save({ setup: outcome.setup, game });
      if (outcome.tell !== undefined) this.#ports.broadcaster.toUser(outcome.tell.user, outcome.tell.message);
      if (outcome.game !== undefined) this.#tellMembers(outcome.setup, { type: 'game.state', game: outcome.game });
    } catch (error) {
      this.#tell(from, error);
    }
  }

  /** When the game has something to do by itself next, or null. The host wakes it then. */
  async nextDeadline(): Promise<number | null> {
    const stored = await this.#ports.store.load();
    if (stored === null || stored === 'removed') return null;
    const { phase, closedAt, endsAt } = stored.setup;
    if (closedAt !== null) return closedAt + this.#config.play.closed_game_kept_days * DAY_MS;
    // How a game that is being played ends by time is phase 6's.
    return phase === 'started' ? null : endsAt;
  }

  /** Its time ran out before it started, or it has been closed for as long as closed games are kept (GDD §11.4). */
  async wake(): Promise<void> {
    const due = await this.nextDeadline();
    const now = this.#ports.now();
    if (due === null || now < due) return;
    const { setup, game } = await this.#load();
    if (setup.closedAt === null) {
      await this.#save({ setup: expire(setup, now), game });
      return;
    }
    await this.#ports.store.remove();
    await this.#ports.directory.report(this.#id, null);
    this.#ports.broadcaster.toEveryone(asMessage(REMOVED));
  }

  async #load(): Promise<StoredGame> {
    const stored = await this.#ports.store.load();
    if (stored === null) throw new Refusal('game_not_found', 'There is no such game.');
    if (stored === 'removed') throw REMOVED;
    return { ...stored, setup: upToDate(stored.setup, this.#config) };
  }

  async #save(stored: StoredGame): Promise<void> {
    await this.#ports.store.save(stored);
    this.#ports.broadcaster.toEveryone({ type: 'setup.state', setup: stored.setup });
    await this.#ports.directory.report(this.#id, listingOf(stored.setup));
  }

  #tellMembers({ seats }: SetupState, message: ServerMessage): void {
    for (const { user } of seats) if (user !== null) this.#ports.broadcaster.toUser(user, message);
  }

  /** A refusal is for the one who asked. Anything else is a fault of ours, and the host's to report. */
  #tell(user: UserId, error: unknown): void {
    if (!(error instanceof Refusal)) throw error;
    this.#ports.broadcaster.toUser(user, asMessage(error));
  }
}

const REMOVED = new Refusal('game_removed', 'This game has ended and been removed.');

function asMessage({ code, message }: Refusal): ServerMessage {
  return { type: 'error', code, message };
}
