import { DurableObject } from 'cloudflare:workers';
import { DEFAULT_CONFIG } from '@digdug/config';
import {
  type AccountFailure,
  type Credentials,
  decodeLobbyMessage,
  encodeMessage,
  type GameId,
  type NewGame,
  NotAMessage,
  type ServerMessage,
  type User,
} from '@digdug/protocol';
import { type GameListing, gameListFor } from '@digdug/session';

import { secureChance } from './adapters/room.ts';
import { type ListingStore, sqlAccounts, sqlListings } from './adapters/sql.ts';
import { AccountError, type AuthProvider, type Login, passwordAccounts } from './auth/accounts.ts';
import { type Env, roomOf } from './env.ts';
import { closeToo, LONGEST_MESSAGE, userOfSocket } from './sockets.ts';

export type AccountOutcome = { readonly login: Login } | { readonly failure: AccountFailure };

/** The one object for the whole site: the accounts and the game list (GDD §11.3). */
export class Lobby extends DurableObject<Env> {
  readonly #accounts: AuthProvider;
  readonly #listings: ListingStore;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    const { sql } = ctx.storage;
    sql.exec('CREATE TABLE IF NOT EXISTS health (id INTEGER PRIMARY KEY, checks INTEGER NOT NULL)');
    this.#accounts = passwordAccounts(sqlAccounts(sql), DEFAULT_CONFIG, Date.now, () => crypto.randomUUID());
    this.#listings = sqlListings(sql);
  }

  /** Writes to the object's storage and reads it back: how often this was asked. */
  health(): number {
    const { sql } = this.ctx.storage;
    sql.exec('INSERT INTO health (id, checks) VALUES (1, 1) ON CONFLICT (id) DO UPDATE SET checks = checks + 1');
    return Number(sql.exec('SELECT checks FROM health').one()['checks']);
  }

  register(credentials: Credentials): Promise<AccountOutcome> {
    return outcomeOf(this.#accounts.register(credentials));
  }

  logIn(credentials: Credentials): Promise<AccountOutcome> {
    return outcomeOf(this.#accounts.logIn(credentials));
  }

  logOut(token: string): Promise<void> {
    return this.#accounts.logOut(token);
  }

  userOf(token: string): Promise<User | null> {
    return this.#accounts.userOf(token);
  }

  /** A game says what its row is now. Every page with the list open is sent its own again. */
  report(id: GameId, listing: GameListing | null): void {
    this.#listings.put(id, listing);
    const all = this.#listings.all();
    for (const socket of this.ctx.getWebSockets()) sendTo(socket, listFor(userAt(socket), all));
  }

  /** A socket of a page with the game list, from the Worker, which knows whose it is. */
  override async fetch(request: Request): Promise<Response> {
    const user = userOfSocket(request);
    if (user === null) return new Response(null, { status: 400 });
    const { 0: page, 1: socket } = new WebSocketPair();
    this.ctx.acceptWebSocket(socket);
    socket.serializeAttachment(user);
    sendTo(socket, listFor(user, this.#listings.all()));
    return new Response(null, { status: 101, webSocket: page });
  }

  override async webSocketMessage(socket: WebSocket, data: string | ArrayBuffer): Promise<void> {
    if (typeof data !== 'string' || data.length > LONGEST_MESSAGE) return;
    try {
      sendTo(socket, await this.#create(userAt(socket), decodeLobbyMessage(data).game));
    } catch (error) {
      if (!(error instanceof NotAMessage)) console.error(error);
      sendTo(socket, { type: 'error', code: 'invalid', message: 'Something went wrong on the server. Try again.' });
    }
  }

  override async webSocketClose(socket: WebSocket, code: number): Promise<void> {
    closeToo(socket, code);
  }

  async #create(creator: User, asked: NewGame): Promise<ServerMessage> {
    const id = newGameId();
    const refused = await roomOf(this.env, id).create(id, creator, asked);
    return refused === null ? { type: 'lobby.created', id } : { type: 'error', code: 'invalid', message: refused };
  }
}

/** Letters and digits that are not taken for one another when read aloud or copied. */
const ID_CHARACTERS = [...'abcdefghijkmnpqrstuvwxyz23456789'];

function newGameId(): GameId {
  const chance = secureChance();
  return Array.from({ length: DEFAULT_CONFIG.engineering.online.game_id_characters }, () => chance.pick(ID_CHARACTERS)).join('');
}

function userAt(socket: WebSocket): User {
  return socket.deserializeAttachment() as User;
}

function listFor({ id }: User, all: readonly GameListing[]): ServerMessage {
  return { type: 'lobby.games', games: gameListFor(id, all) };
}

function sendTo(socket: WebSocket, message: ServerMessage): void {
  try {
    socket.send(encodeMessage(message));
  } catch {
    // It is closing. Its page is sent the list again when it comes back.
  }
}

/** An error does not cross from an object to the Worker as what it was, so a refusal goes as an answer. */
async function outcomeOf(login: Promise<Login>): Promise<AccountOutcome> {
  try {
    return { login: await login };
  } catch (error) {
    if (!(error instanceof AccountError)) throw error;
    return { failure: { reason: error.reason, message: error.message } };
  }
}
