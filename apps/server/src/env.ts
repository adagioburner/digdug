import type { GameId } from '@digdug/protocol';

import type { Lobby } from './lobby.ts';
import type { GameRoom } from './room.ts';

/** What the Worker is given, as `wrangler.jsonc` names it. */
export interface Env {
  /** One object for the whole site. */
  readonly LOBBY: DurableObjectNamespace<Lobby>;
  /** One object for each game, named by the game's id. */
  readonly GAMES: DurableObjectNamespace<GameRoom>;
  /** The built pages. */
  readonly ASSETS: Fetcher;
}

export function lobbyOf({ LOBBY }: Env): DurableObjectStub<Lobby> {
  return LOBBY.get(LOBBY.idFromName('lobby'));
}

export function roomOf({ GAMES }: Env, id: GameId): DurableObjectStub<GameRoom> {
  return GAMES.get(GAMES.idFromName(id));
}
