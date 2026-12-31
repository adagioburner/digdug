import type { AccountFailure, GameId, NewGame, User } from '@digdug/protocol';

import { openChannel } from './socket.ts';

/** The site's account endpoints (apps/server/src/worker.ts). The login is a cookie that no script can read, so nothing is kept here. */

export const UNREACHABLE = 'The server cannot be reached. Check your connection and try again.';

/** Who is logged in on this browser, or null. It throws if the server cannot be asked. */
export async function whoAmI(): Promise<User | null> {
  const answer = await fetch('/api/me');
  if (answer.status === 401) return null;
  if (!answer.ok) throw new Error(UNREACHABLE);
  return (await answer.json()) as User;
}

/** Registers or logs in. What it throws has a sentence for the person. */
export async function enter(way: 'login' | 'register', username: string, password: string): Promise<User> {
  const answer = await post(`/api/${way}`, { username, password });
  if (answer.ok) return (await answer.json()) as User;
  const failure = (await answer.json().catch(() => null)) as AccountFailure | null;
  throw new Error(failure?.message ?? UNREACHABLE);
}

export async function logOut(): Promise<void> {
  const answer = await post('/api/logout', {});
  if (!answer.ok) throw new Error(UNREACHABLE);
}

async function post(path: string, body: unknown): Promise<Response> {
  try {
    return await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  } catch {
    throw new Error(UNREACHABLE);
  }
}

/** Has the server make a game, and gives its id. What it throws has a sentence for the person. */
export function createGame(game: NewGame): Promise<GameId> {
  return new Promise((resolve, reject) => {
    const channel = openChannel('/api/lobby', {
      onOpen: () => channel.send({ type: 'lobby.create', game }),
      onMessage: (message) => {
        if (message.type === 'lobby.created') resolve(message.id);
        else if (message.type === 'error') reject(new Error(message.message));
        else return;
        channel.close();
      },
      // Whether the game was made is not known, so it is not asked for twice.
      onLost: () => {
        channel.close();
        reject(new Error(UNREACHABLE));
      },
    });
  });
}
