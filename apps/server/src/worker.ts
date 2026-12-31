import { DEFAULT_CONFIG } from '@digdug/config';
import type { AccountFailure, Credentials, User } from '@digdug/protocol';

import { loginCookie, noLoginCookie, tokenIn } from './auth/cookie.ts';
import { type Env, lobbyOf, roomOf } from './env.ts';
import { socketRequest } from './sockets.ts';

export { Lobby } from './lobby.ts';
export { GameRoom } from './room.ts';

/**
 * The site's one Worker. What is not under /api/ is the built pages.
 *
 *   POST /api/register, /api/login   {username, password}: the user, and a cookie that keeps them logged in
 *   POST /api/logout
 *   GET  /api/me                     the user
 *   GET  /api/lobby                  a socket with the game list
 *   GET  /api/games/<id>             a socket with one game
 *   GET  /api/health                 whether the site can store anything; the deploy asks it
 */
export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    try {
      return await api(request, url, env);
    } catch (error) {
      console.error(error);
      return failed(500, 'Something went wrong on the server. Try again.');
    }
  },
} satisfies ExportedHandler<Env>;

async function api(request: Request, url: URL, env: Env): Promise<Response> {
  const lobby = lobbyOf(env);
  const secure = url.protocol === 'https:';
  const token = tokenIn(request);
  // A browser says which site a request comes from. Another site's page has no business here.
  const origin = request.headers.get('Origin');
  if (origin !== null && origin !== url.origin) return failed(403, 'That came from another site.');

  switch (`${request.method} ${url.pathname}`) {
    case 'GET /api/health':
      return json({ stored: await lobby.health() });

    case 'POST /api/register':
    case 'POST /api/login': {
      const credentials = await credentialsIn(request);
      if (credentials === null) return failed(400, 'Type a username and a password.');
      const outcome = await (url.pathname === '/api/register' ? lobby.register(credentials) : lobby.logIn(credentials));
      if ('failure' in outcome) return json(outcome.failure, outcome.failure.reason === 'wrong_credentials' ? 401 : 400);
      const { login } = outcome;
      return json(login.user, 200, { 'Set-Cookie': loginCookie(login.token, DEFAULT_CONFIG.play.login_days, secure) });
    }

    case 'POST /api/logout':
      if (token !== null) await lobby.logOut(token);
      return json({}, 200, { 'Set-Cookie': noLoginCookie(secure) });
  }

  const user: User | null = token === null ? null : await lobby.userOf(token);
  const game = /^\/api\/games\/([a-z0-9]+)$/.exec(url.pathname)?.[1];
  if (request.method !== 'GET' || (url.pathname !== '/api/me' && url.pathname !== '/api/lobby' && game === undefined)) {
    return failed(404, 'There is nothing at this address.');
  }
  if (user === null) return failed(401, 'You are not logged in.');
  if (url.pathname === '/api/me') return json(user);
  if (request.headers.get('Upgrade') !== 'websocket') return failed(426, 'This address takes a socket.');
  return (game === undefined ? lobby : roomOf(env, game)).fetch(socketRequest(url.toString(), user));
}

async function credentialsIn(request: Request): Promise<Credentials | null> {
  const body = (await request.json().catch(() => null)) as { username?: unknown; password?: unknown } | null;
  const { username, password } = body ?? {};
  return typeof username === 'string' && typeof password === 'string' ? { method: 'password', username, password } : null;
}

function failed(status: number, message: string): Response {
  return json({ reason: 'bad_request', message } satisfies AccountFailure, status);
}

function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}
