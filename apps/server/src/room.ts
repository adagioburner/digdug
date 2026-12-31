import { DurableObject } from 'cloudflare:workers';
import { decodeGameMessage, encodeMessage, type GameId, type NewGame, NotAMessage, type User } from '@digdug/protocol';
import { GameSession, Refusal } from '@digdug/session';

import { secureChance, socketBroadcaster, storedGame, tagOf } from './adapters/room.ts';
import { type Env, lobbyOf } from './env.ts';
import { closeToo, LONGEST_MESSAGE, userOfSocket } from './sockets.ts';

/**
 * One game (GDD §11.8). `GameSession` does the work. This gives it storage,
 * sockets, the game list and an alarm, and one message at a time: an object
 * takes the next message while it waits for the lobby, so they stand in a queue.
 * Its sockets outlast its sleep, so a game nobody touches costs nothing.
 */
export class GameRoom extends DurableObject<Env> {
  #last: Promise<unknown> = Promise.resolve();

  /** Makes the game, or says why not. */
  create(id: GameId, creator: User, asked: NewGame): Promise<string | null> {
    return this.#inTurn(async () => {
      try {
        await this.#session(id).create(creator, asked);
      } catch (error) {
        if (error instanceof Refusal) return error.message;
        throw error;
      }
      await this.ctx.storage.put('id', id);
      await this.#setAlarm(id);
      return null;
    });
  }

  /** A socket of a page with this game, from the Worker, which knows whose it is. */
  override async fetch(request: Request): Promise<Response> {
    const user = userOfSocket(request);
    if (user === null) return new Response(null, { status: 400 });
    const { 0: page, 1: socket } = new WebSocketPair();
    this.ctx.acceptWebSocket(socket, [tagOf(user.id)]);
    socket.serializeAttachment(user);
    this.ctx.waitUntil(this.#inTurn(async () => this.#session(await this.#id()).connected(user.id)));
    return new Response(null, { status: 101, webSocket: page });
  }

  override async webSocketMessage(socket: WebSocket, data: string | ArrayBuffer): Promise<void> {
    if (typeof data !== 'string' || data.length > LONGEST_MESSAGE) return;
    await this.#inTurn(async () => {
      try {
        const message = decodeGameMessage(data);
        const id = await this.#id();
        await this.#session(id).handle((socket.deserializeAttachment() as User).id, message);
        await this.#setAlarm(id);
      } catch (error) {
        if (!(error instanceof NotAMessage)) console.error(error);
        socket.send(encodeMessage({ type: 'error', code: 'invalid', message: 'Something went wrong on the server. Try again.' }));
      }
    });
  }

  override async webSocketClose(socket: WebSocket, code: number): Promise<void> {
    closeToo(socket, code);
  }

  override async alarm(): Promise<void> {
    await this.#inTurn(async () => {
      const id = await this.#id();
      await this.#session(id).wake();
      await this.#setAlarm(id);
    });
  }

  async #setAlarm(id: GameId): Promise<void> {
    const due = await this.#session(id).nextDeadline();
    if (due === null) await this.ctx.storage.deleteAlarm();
    else await this.ctx.storage.setAlarm(due);
  }

  /** Empty for an address nobody ever made a game at, or whose game was removed. */
  async #id(): Promise<GameId> {
    return (await this.ctx.storage.get<GameId>('id')) ?? '';
  }

  #session(id: GameId): GameSession {
    return new GameSession(id, {
      store: storedGame(this.ctx.storage),
      broadcaster: socketBroadcaster((tag) => this.ctx.getWebSockets(tag)),
      directory: { report: async (game, listing) => lobbyOf(this.env).report(game, listing) },
      now: Date.now,
      chance: secureChance(),
    });
  }

  /** Does `work` once everything before it is done, whatever came of that. */
  #inTurn<T>(work: () => Promise<T>): Promise<T> {
    const next = this.#last.then(work, work);
    this.#last = next;
    return next;
  }
}
