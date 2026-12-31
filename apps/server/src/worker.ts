import { lobbyOf, type Env } from './env.ts';

export { Lobby } from './lobby.ts';
export { GameRoom } from './room.ts';

/**
 * The site's one Worker. What is not under /api/ is the built pages.
 *
 *   GET /api/health   whether the site can store anything; the deploy asks it
 */
export default {
  async fetch(request, env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (!pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    try {
      return await api(request, pathname, env);
    } catch (error) {
      console.error(error);
      return json({ error: 'Something went wrong on the server.' }, 500);
    }
  },
} satisfies ExportedHandler<Env>;

async function api(request: Request, path: string, env: Env): Promise<Response> {
  if (request.method === 'GET' && path === '/api/health') return json({ stored: await lobbyOf(env).health() }, 200);
  return json({ error: 'There is nothing at this address.' }, 404);
}

function json(body: unknown, status: number): Response {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}
