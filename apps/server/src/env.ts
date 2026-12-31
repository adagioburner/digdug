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

export function lobbyOf(env: Env): DurableObjectStub<Lobby> {
  return env.LOBBY.get(env.LOBBY.idFromName('lobby'));
}
